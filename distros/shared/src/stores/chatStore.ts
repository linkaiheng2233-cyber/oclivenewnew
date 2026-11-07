import type { PresenceMode, SendMessageResponse } from '@oclive/shared/api'
import type { SessionMeta } from '@oclive/shared/api/chatStorage'
import type { RoleSceneMessageMap } from '@oclive/shared/utils/chatMessageDb'
import type { RoleplaySplit } from '@oclive/shared/utils/roleplayReplySplit'
import {
  fetchChatMessages,
  getChatStorageCapabilities,
} from '@oclive/shared/api/chatStorage'
import { rt } from '@oclive/shared/i18n/runtimeT'
import { cancelAdultBeatQueue } from '@oclive/shared/lib/adultBeatQueue'
import {
  bucketMapKey,
  migrateMessageMapShape,

  saveDirtyBucketsToIdb,
} from '@oclive/shared/utils/chatMessageDb'
import { isChatStorageMigrated, runChatStorageMigrationIfNeeded } from '@oclive/shared/utils/chatStorageMigration'
import { chatThreadForSession, chatThreadStorageId } from '@oclive/shared/utils/chatThread'
import { effectiveChatSceneId } from '@oclive/shared/utils/pureChatScene'

import {
  assistantDialogueFromSplit,

  splitRoleplayReply,
} from '@oclive/shared/utils/roleplayReplySplit'
import { defineStore } from 'pinia'
import { resolveUserNarrativeSceneId } from '../composables/narrativeScene'
import { PURE_CHAT_DEFAULT_SCENE_ID } from '../utils/pureChatScene'
import { useAdultInteractionStore } from './adultInteractionStore'
import { loadRoleSceneMessages, loadRoleSceneMessagesWithSceneFallback, storedMessageIsHidden, storedMessagesToChatMessages } from './chatStoreLoad'
import {
  cancelActiveChatSend,
  resumeAdultBeatQueueForChat,
  sendChatStoreMessage,
  stopActiveChatSend,
} from './chatStoreSend'
import { useRoleStore } from './roleStore'
import { useUiStore } from './uiStore'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: number
  /** assistant: bot emotion this turn (lowercase); usually omitted for user */
  emotion?: string
  /** assistant: remote presence mode (for styling) */
  presenceVariant?: PresenceMode
  /** Fallback short reply when primary LLM fails (matches backend `reply_is_fallback`) */
  replyIsFallback?: boolean
  replyStopped?: boolean
  /** Narration/inner thought/action split from main reply (assistant only; main content is dialogue) */
  aside?: string
  /** True while SSE tokens are still arriving */
  streaming?: boolean
}

/** Populated from `get_chat_storage_capabilities` on hydrate; backend SSOT is `DEFAULT_MAX_MESSAGES`. */
const FALLBACK_MAX_MESSAGES_PER_CONVERSATION = 500

/** Message count already in bucket when entering a scene; indices below this are folded "history" (per role × scene) */
export type SceneHistorySplitIndex = Record<string, Record<string, number>>

function isLegacyRoleBucket(
  bucket: unknown,
): bucket is ChatMessage[] {
  return Array.isArray(bucket)
}

function roleSceneBucket(
  map: RoleSceneMessageMap,
  roleId: string,
  sceneId: string,
): ChatMessage[] {
  const sid = sceneId || 'default'
  const roleBucket = map[roleId]
  if (isLegacyRoleBucket(roleBucket)) {
    map[roleId] = { default: roleBucket }
  }
  if (!map[roleId])
    map[roleId] = {}
  const scenes = map[roleId]!
  if (!scenes[sid])
    scenes[sid] = []
  return scenes[sid]!
}

function roleSceneAsideKey(roleId: string, sceneId: string): string {
  return `${roleId}:${sceneId || 'default'}`
}

function lastAssistantAsideFromMessages(messages: ChatMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i]
    if (m.role === 'assistant') {
      const aside = m.aside?.trim()
        ?? splitRoleplayReply(m.content).aside.trim()
      if (aside)
        return aside
    }
  }
  return ''
}

function syncLastAssistantAside(
  map: Record<string, string>,
  roleId: string,
  sceneId: string,
  messages: ChatMessage[],
): void {
  map[roleSceneAsideKey(roleId, sceneId)] = lastAssistantAsideFromMessages(messages)
}

let persistMessagesTimer: ReturnType<typeof setTimeout> | null = null
const dirtyBuckets = new Set<string>()

/** Prevent split ≥ count from blanking main chat (all new messages folded into history) */
function clampSceneHistorySplitForBucket(
  splitIndex: SceneHistorySplitIndex,
  roleId: string,
  sceneId: string,
  messageCount: number,
  /** Count before this turn's send; fallback if split hides just-sent messages */
  sessionFloor?: number,
): void {
  const sid = sceneId || 'default'
  const roleSplits = splitIndex[roleId]
  if (!roleSplits || roleSplits[sid] === undefined)
    return
  let next = Math.min(roleSplits[sid], messageCount)
  if (
    sessionFloor !== undefined
    && messageCount > 0
    && next >= messageCount
  ) {
    next = Math.min(sessionFloor, messageCount)
  }
  if (next !== roleSplits[sid])
    roleSplits[sid] = next
}

function adjustSplitAfterTrim(
  splitIndex: SceneHistorySplitIndex,
  roleId: string,
  sceneId: string,
  removedFromHead: number,
): void {
  if (removedFromHead <= 0)
    return
  const sid = sceneId || 'default'
  if (!splitIndex[roleId] || splitIndex[roleId][sid] === undefined)
    return
  splitIndex[roleId][sid] = Math.max(0, splitIndex[roleId][sid] - removedFromHead)
}

/** After restart, fold all loaded messages into history so the main chat starts blank. */
function beginNewChatSessionOnRestart(
  splitIndex: SceneHistorySplitIndex,
  roleId: string,
  sceneId: string,
  messageCount: number,
): void {
  if (messageCount <= 0)
    return
  if (!splitIndex[roleId])
    splitIndex[roleId] = {}
  splitIndex[roleId][sceneId || 'default'] = messageCount
}

function sanitizeAllSceneHistorySplits(
  splitIndex: SceneHistorySplitIndex,
  messageMap: RoleSceneMessageMap,
): void {
  for (const [roleId, roleBucket] of Object.entries(messageMap)) {
    if (isLegacyRoleBucket(roleBucket)) {
      clampSceneHistorySplitForBucket(
        splitIndex,
        roleId,
        'default',
        roleBucket.length,
      )
      continue
    }
    for (const [sceneId, messages] of Object.entries(roleBucket)) {
      clampSceneHistorySplitForBucket(
        splitIndex,
        roleId,
        sceneId,
        messages.length,
      )
    }
  }
}

function schedulePersistMessages(
  map: RoleSceneMessageMap,
  roleId: string,
  sceneId: string,
) {
  if (isChatStorageMigrated())
    return
  dirtyBuckets.add(bucketMapKey(roleId, sceneId || 'default'))
  if (persistMessagesTimer)
    clearTimeout(persistMessagesTimer)
  persistMessagesTimer = setTimeout(() => {
    persistMessagesTimer = null
    const pending = new Set(dirtyBuckets)
    dirtyBuckets.clear()
    void saveDirtyBucketsToIdb(map, pending)
  }, 300)
}

export const useChatStore = defineStore(
  'chat',
  {
    state: () => ({
      messageMap: {} as RoleSceneMessageMap,
      isLoading: false,
      stopRequested: false,
      sceneHistorySplitIndex: {} as SceneHistorySplitIndex,
      lastAssistantAside: {} as Record<string, string>,
      messagesHydrated: false,
      /** Bumped on each scene load; stale async results are ignored. */
      messageLoadGeneration: 0,
      /** Role×scene bucket currently loading (avoids showing another scene's messages). */
      messagesLoadingKey: null as string | null,
      /** Per-session UI cap; synced from backend capabilities on hydrate. */
      messageCapPerSession: FALLBACK_MAX_MESSAGES_PER_CONVERSATION,
      /** Role×scene buckets successfully fetched at least once this session. */
      loadedBucketKeys: {} as Record<string, true>,
      /** Transcript-only selection. Memory continues under the manifest role ID. */
      selectedChatThreads: {} as Record<string, Record<string, string | null>>,
    }),
    getters: {
      messagesForRoleScene: (state) => {
        return (roleId: string, sceneId: string): ChatMessage[] => {
          const sid = sceneId || 'default'
          const roleBucket = state.messageMap[roleId]
          if (isLegacyRoleBucket(roleBucket))
            return roleBucket
          return roleBucket?.[sid] ?? []
        }
      },
      sceneHistorySplitForRoleScene: (state) => {
        return (roleId: string, sceneId: string): number => {
          const sid = sceneId || 'default'
          return state.sceneHistorySplitIndex[roleId]?.[sid] ?? 0
        }
      },
      lastAssistantAsideFor: (state) => {
        return (roleId: string, sceneId: string): string =>
          state.lastAssistantAside[roleSceneAsideKey(roleId, sceneId)] ?? ''
      },
      isMessagesLoadingFor: (state) => {
        return (roleId: string, sceneId: string): boolean =>
          state.messagesLoadingKey === bucketMapKey(roleId, sceneId || 'default')
      },
    },
    actions: {
      chatThreadId(roleId: string, sceneId: string): string | null | undefined {
        return this.selectedChatThreads[roleId]?.[sceneId || 'default']
      },

      chatSessionKey(roleId: string, sceneId: string): string {
        return chatThreadStorageId(roleId, this.chatThreadId(roleId, sceneId) ?? null)
      },

      /** Legacy IDB keys have no thread dimension; never put explicit transcripts into them. */
      persistLegacyBucket(roleId: string, sceneId: string): void {
        if (this.chatThreadId(roleId, sceneId) === undefined)
          schedulePersistMessages(this.messageMap, roleId, sceneId)
      },

      /** Explicit transcript loading never merges the previous conversation into the selected one. */
      async selectChatSession(roleId: string, sceneId: string, session: SessionMeta | null): Promise<void> {
        const sid = sceneId || 'default'
        if (session && session.scene_id !== sid)
          throw new Error('Conversation scene does not match')
        const thread = session ? chatThreadForSession(roleId, session) : crypto.randomUUID()
        if (thread && useAdultInteractionStore().sessionFor(roleId, sid).active)
          throw new Error(rt('workspace.exitAdvancedInteractionFirst'))
        this.cancelPendingSend()
        const generation = ++this.messageLoadGeneration
        this.messagesLoadingKey = bucketMapKey(roleId, sid)
        try {
          await this.flushPendingPersist()
          const caps = await getChatStorageCapabilities()
          if (generation !== this.messageLoadGeneration || useRoleStore().currentRoleId !== roleId)
            return
          if (thread && caps.supports_chat_threads !== true)
            throw new Error(rt('workspace.hostUpgradeRequired'))
          const stored = session ? await fetchChatMessages(session.session_id, 500, 0) : []
          if (generation !== this.messageLoadGeneration || useRoleStore().currentRoleId !== roleId)
            return
          const messages = storedMessagesToChatMessages(stored.filter(m =>
            (m.sender === 'user' || m.sender === 'assistant') && !storedMessageIsHidden(m),
          ))
          this.selectedChatThreads[roleId] ??= {}
          this.selectedChatThreads[roleId]![sid] = thread
          this.messageMap[roleId] ??= {}
          this.messageMap[roleId]![sid] = messages
          this.sceneHistorySplitIndex[roleId] ??= {}
          this.sceneHistorySplitIndex[roleId]![sid] = 0
          syncLastAssistantAside(this.lastAssistantAside, roleId, sid, messages)
        }
        finally {
          if (generation === this.messageLoadGeneration)
            this.messagesLoadingKey = null
        }
      },
      /** Startup: migrate IndexedDB → backend; defer bucket load until role info is ready (see useAppBootstrap). */
      async hydrateFromStorage() {
        if (this.messagesHydrated)
          return
        await this.runIdbMigrationIfNeeded()
        this.messagesHydrated = true
      },

      async refreshStorageCapabilities(signal: AbortSignal) {
        try {
          const caps = await getChatStorageCapabilities({ startupProbe: true, signal })
          if (!signal.aborted && caps.default_max_messages_per_session > 0)
            this.messageCapPerSession = caps.default_max_messages_per_session
        }
        catch {
          // keep fallback cap
        }
      },

      async runIdbMigrationIfNeeded() {
        await runChatStorageMigrationIfNeeded()
      },

      async loadMessagesForRoleScene(roleId: string, sceneId: string) {
        if (this.chatThreadId(roleId, sceneId) !== undefined)
          return
        const sid = sceneId || 'default'
        const loadKey = bucketMapKey(roleId, sid)
        delete this.loadedBucketKeys[loadKey]
        const gen = ++this.messageLoadGeneration
        this.messagesLoadingKey = loadKey
        this.ensureLegacyMigrated(roleId)
        try {
          await loadRoleSceneMessages(this.messageMap, roleId, sid)
        }
        finally {
          if (this.messagesLoadingKey === loadKey)
            this.messagesLoadingKey = null
        }
        if (gen !== this.messageLoadGeneration)
          return
        this.loadedBucketKeys[loadKey] = true
        const bucket = roleSceneBucket(this.messageMap, roleId, sid)
        syncLastAssistantAside(this.lastAssistantAside, roleId, sid, bucket)
        sanitizeAllSceneHistorySplits(this.sceneHistorySplitIndex, this.messageMap)
        resumeAdultBeatQueueForChat(
          {
            sceneHistorySplitIndex: this.sceneHistorySplitIndex,
            setLoading: (loading) => {
              this.isLoading = loading
              if (!loading)
                this.stopRequested = false
            },
            getMessageCountForRoleScene: (rid, scene) =>
              this.getMessageCountForRoleScene(rid, scene),
            addMessage: (rid, scene, msg, options) =>
              this.addMessage(rid, scene, msg, options),
            patchMessageById: (rid, scene, localId, patch) =>
              this.patchMessageById(rid, scene, localId, patch),
            deleteMessage: (rid, scene, messageId) =>
              this.deleteMessage(rid, scene, messageId),
            addSystemMessage: (message, scene) =>
              this.addSystemMessage(message, scene),
            clampSceneHistorySplitForBucket,
          },
          roleId,
          sid,
        )
      },

      /** Daily chat: load `home` bucket and fold existing turns into collapsible history. */
      async enterPureChatScene(roleId: string): Promise<void> {
        await this.bootstrapChatForRole(roleId)
      },

      /**
       * Cold start / role switch: load the mode-correct scene bucket and fold prior
       * turns into collapsible history (restart session UX).
       */
      async bootstrapChatForRole(roleId: string): Promise<void> {
        const roleStore = useRoleStore()
        const uiStore = useUiStore()
        const rid = roleId.trim()
        if (!rid)
          return

        // The role workspace owns explicit transcript selection. Legacy shells keep their old path.
        const selectedScene = effectiveChatSceneId(roleStore.roleInfo.interactionMode, uiStore.sceneId)
        if (this.chatThreadId(rid, selectedScene) !== undefined)
          return

        const primarySceneId = roleStore.interactionImmersive
          ? resolveUserNarrativeSceneId(
              roleStore.roleInfo.userPresenceScene,
              roleStore.roleInfo.currentScene,
              roleStore.roleInfo.scenes,
              uiStore.sceneId,
            )
          : PURE_CHAT_DEFAULT_SCENE_ID

        const loadedSceneId = await loadRoleSceneMessagesWithSceneFallback(
          this.messageMap,
          rid,
          primarySceneId,
          roleStore.roleInfo.scenes,
        )
        this.loadedBucketKeys[bucketMapKey(rid, loadedSceneId)] = true
        const bucket = roleSceneBucket(this.messageMap, rid, loadedSceneId)
        syncLastAssistantAside(this.lastAssistantAside, rid, loadedSceneId, bucket)
        sanitizeAllSceneHistorySplits(this.sceneHistorySplitIndex, this.messageMap)

        if (roleStore.interactionImmersive)
          uiStore.setScene(loadedSceneId)
        else if (uiStore.sceneId !== PURE_CHAT_DEFAULT_SCENE_ID)
          uiStore.setScene(PURE_CHAT_DEFAULT_SCENE_ID)

        beginNewChatSessionOnRestart(
          this.sceneHistorySplitIndex,
          rid,
          loadedSceneId,
          this.getMessageCountForRoleScene(rid, loadedSceneId),
        )
      },

      /** Flush IndexedDB before exit (avoid 300ms debounce not yet written). */
      async flushPendingPersist() {
        if (persistMessagesTimer) {
          clearTimeout(persistMessagesTimer)
          persistMessagesTimer = null
        }
        if (dirtyBuckets.size === 0)
          return
        const pending = new Set(dirtyBuckets)
        dirtyBuckets.clear()
        await saveDirtyBucketsToIdb(this.messageMap, pending)
      },

      /** Migrate legacy messageMap[roleId] array shape into buckets (full scan; init / single-role path only). */
      ensureLegacyMigrated(roleId: string) {
        const roleBucket = this.messageMap[roleId]
        if (isLegacyRoleBucket(roleBucket)) {
          const uiStore = useUiStore()
          const legacy = roleBucket
          this.messageMap[roleId] = { [uiStore.sceneId || 'default']: legacy }
        }
      },

      migrateAllLegacyMessageBuckets() {
        this.messageMap = migrateMessageMapShape(this.messageMap)
      },

      getMessageCountForRoleScene(roleId: string, sceneId: string): number {
        return roleSceneBucket(this.messageMap, roleId, sceneId).length
      },

      async applySceneChange(
        nextSceneId: string,
        options?: { skipHistorySplit?: boolean },
      ): Promise<void> {
        const uiStore = useUiStore()
        const roleStore = useRoleStore()
        const roleId = roleStore.currentRoleId
        const prev = uiStore.sceneId
        const next = nextSceneId || 'default'
        if (prev !== next) {
          useAdultInteractionStore().clearSession(roleId, prev || 'default')
        }
        const loadKey = bucketMapKey(roleId, next)
        // `roleSceneBucket` auto-creates empty arrays; only treat a bucket as loaded after
        // `loadMessagesForRoleScene` completes (loadedBucketKeys), not merely when the key exists.
        const bucketLoaded = this.loadedBucketKeys[loadKey] === true
        const shouldReload = prev !== next || !bucketLoaded
        if (shouldReload && !options?.skipHistorySplit) {
          this.ensureLegacyMigrated(roleId)
          if (!this.sceneHistorySplitIndex[roleId])
            this.sceneHistorySplitIndex[roleId] = {}
          const count = this.messageMap[roleId]?.[next]?.length ?? 0
          this.sceneHistorySplitIndex[roleId][next] = count
        }
        if (shouldReload) {
          this.messagesLoadingKey = bucketMapKey(roleId, next)
          uiStore.setScene(next)
          await this.loadMessagesForRoleScene(roleId, next)
        }
        else {
          uiStore.setScene(next)
        }
      },

      addSystemMessage(content: string, sceneId?: string) {
        const roleStore = useRoleStore()
        const uiStore = useUiStore()
        const sid = sceneId ?? uiStore.sceneId ?? 'default'
        const ts = Date.now()
        const message: ChatMessage = {
          id: `sys-${ts}-${Math.random().toString(36).slice(2, 9)}`,
          role: 'system',
          content,
          timestamp: ts,
        }
        this.addMessage(roleStore.currentRoleId, sid, message)
      },

      addAssistantMessage(
        rawContent: string,
        emotion?: string,
        sceneId?: string,
        presenceVariant?: PresenceMode,
        replyIsFallback?: boolean,
        preSplit?: RoleplaySplit,
      ): RoleplaySplit {
        const roleStore = useRoleStore()
        const uiStore = useUiStore()
        const sid = sceneId ?? uiStore.sceneId ?? 'default'
        const ts = Date.now()
        const split = preSplit ?? splitRoleplayReply(rawContent)
        const aside = split.aside.trim()
        const dialogue = assistantDialogueFromSplit(rawContent, split)
        const message: ChatMessage = {
          id: `a-${ts}-${Math.random().toString(36).slice(2, 9)}`,
          role: 'assistant',
          content: dialogue,
          timestamp: ts,
          emotion,
          presenceVariant,
          replyIsFallback,
          ...(aside.length > 0 ? { aside } : {}),
        }
        this.addMessage(roleStore.currentRoleId, sid, message)
        return split
      },

      addUserMessage(content: string, sceneId?: string) {
        const roleStore = useRoleStore()
        const uiStore = useUiStore()
        const sid = sceneId ?? uiStore.sceneId ?? 'default'
        const ts = Date.now()
        const message: ChatMessage = {
          id: `u-${ts}-${Math.random().toString(36).slice(2, 9)}`,
          role: 'user',
          content,
          timestamp: ts,
        }
        this.addMessage(roleStore.currentRoleId, sid, message)
      },

      addMessage(
        roleId: string,
        sceneId: string,
        msg: ChatMessage,
        options?: { persistIdbCache?: boolean },
      ) {
        const sid = sceneId || 'default'
        const bucket = roleSceneBucket(this.messageMap, roleId, sid)
        bucket.push(msg)
        let removedFromHead = 0
        if (bucket.length > this.messageCapPerSession) {
          removedFromHead = bucket.length - this.messageCapPerSession
          bucket.splice(0, removedFromHead)
        }
        if (removedFromHead > 0) {
          adjustSplitAfterTrim(
            this.sceneHistorySplitIndex,
            roleId,
            sid,
            removedFromHead,
          )
        }
        clampSceneHistorySplitForBucket(
          this.sceneHistorySplitIndex,
          roleId,
          sid,
          bucket.length,
        )
        syncLastAssistantAside(this.lastAssistantAside, roleId, sid, bucket)
        if (options?.persistIdbCache !== false)
          this.persistLegacyBucket(roleId, sid)
      },

      patchMessageById(
        roleId: string,
        sceneId: string,
        localId: string,
        patch: Partial<Pick<ChatMessage, 'id' | 'timestamp' | 'content' | 'streaming' | 'emotion' | 'aside'>>,
      ) {
        const sid = sceneId || 'default'
        const bucket = roleSceneBucket(this.messageMap, roleId, sid)
        const idx = bucket.findIndex(m => m.id === localId)
        if (idx === -1)
          return
        Object.assign(bucket[idx]!, patch)
      },

      editMessage(
        roleId: string,
        sceneId: string,
        messageId: string,
        patch: Partial<Pick<ChatMessage, 'content' | 'aside'>>,
      ) {
        const sid = sceneId || 'default'
        const bucket = roleSceneBucket(this.messageMap, roleId, sid)
        const idx = bucket.findIndex(m => m.id === messageId)
        if (idx === -1)
          return
        bucket[idx] = { ...bucket[idx], ...patch }
        syncLastAssistantAside(this.lastAssistantAside, roleId, sid, bucket)
        this.persistLegacyBucket(roleId, sid)
      },

      deleteMessage(roleId: string, sceneId: string, messageId: string) {
        const sid = sceneId || 'default'
        const bucket = roleSceneBucket(this.messageMap, roleId, sid)
        const next = bucket.filter(m => m.id !== messageId)
        this.messageMap[roleId]![sid] = next
        syncLastAssistantAside(this.lastAssistantAside, roleId, sid, next)
        this.persistLegacyBucket(roleId, sid)
      },

      clearMessages(roleId: string, sceneId: string) {
        const sid = sceneId || 'default'
        roleSceneBucket(this.messageMap, roleId, sid)
        this.messageMap[roleId]![sid] = []
        if (!this.sceneHistorySplitIndex[roleId])
          this.sceneHistorySplitIndex[roleId] = {}
        this.sceneHistorySplitIndex[roleId][sid] = 0
        this.lastAssistantAside[roleSceneAsideKey(roleId, sid)] = ''
        this.persistLegacyBucket(roleId, sid)
      },

      async sendMessage(content: string, sceneId: string): Promise<SendMessageResponse | undefined> {
        return sendChatStoreMessage(
          {
            getChatThreadId: (rid, sid) => this.chatThreadId(rid, sid),
            sceneHistorySplitIndex: this.sceneHistorySplitIndex,
            setLoading: (loading) => {
              this.isLoading = loading
              if (!loading)
                this.stopRequested = false
            },
            getMessageCountForRoleScene: (roleId, sid) => this.getMessageCountForRoleScene(roleId, sid),
            addMessage: (roleId, sid, msg, options) => this.addMessage(roleId, sid, msg, options),
            patchMessageById: (roleId, sid, localId, patch) =>
              this.patchMessageById(roleId, sid, localId, patch),
            deleteMessage: (roleId, sid, messageId) => this.deleteMessage(roleId, sid, messageId),
            addSystemMessage: (message, sid) => this.addSystemMessage(message, sid),
            clampSceneHistorySplitForBucket,
          },
          content,
          sceneId,
        )
      },
      /**
       * Stop the old context without generating a reply. Scene/identity
       * transitions use the returned flag to decide whether the new context
       * should produce one ordinary, character-aware transition response.
       */
      async clearAdultInteractionForContextChange(
        roleId: string,
        sceneId: string,
      ): Promise<boolean> {
        const sid = sceneId || 'default'
        const adultStore = useAdultInteractionStore()
        const wasActive = adultStore.sessionFor(roleId, sid).active
        await cancelAdultBeatQueue(roleId, sid)
        adultStore.clearSession(roleId, sid)
        return wasActive
      },
      async sendAdultAction(
        action: 'continue' | 'exit',
        sceneId: string,
        contextHint?: string,
      ): Promise<SendMessageResponse | undefined> {
        const defaultContent = action === 'exit'
          ? '（系统：用户点击了“退出当前 R18 互动”。请自然收束当前互动并回到普通聊天，不要替用户说话。）'
          : '（系统：继续当前互动的下一拍，不要虚构用户的发言、动作、选择或感受。）'
        const content = contextHint?.trim()
          ? `${defaultContent}\n（切换背景：${contextHint.trim()}）`
          : defaultContent
        const response = await sendChatStoreMessage(
          {
            sceneHistorySplitIndex: this.sceneHistorySplitIndex,
            setLoading: (loading) => {
              this.isLoading = loading
              if (!loading)
                this.stopRequested = false
            },
            getMessageCountForRoleScene: (roleId, sid) => this.getMessageCountForRoleScene(roleId, sid),
            addMessage: (roleId, sid, msg, options) => this.addMessage(roleId, sid, msg, options),
            patchMessageById: (roleId, sid, localId, patch) =>
              this.patchMessageById(roleId, sid, localId, patch),
            deleteMessage: (roleId, sid, messageId) => this.deleteMessage(roleId, sid, messageId),
            addSystemMessage: (message, sid) => this.addSystemMessage(message, sid),
            clampSceneHistorySplitForBucket,
          },
          content,
          sceneId,
          {
            adultAction: action,
            hideUserMessage: true,
          },
        )
        if (action === 'exit') {
          useAdultInteractionStore().clearSession(
            useRoleStore().currentRoleId,
            sceneId || 'default',
          )
        }
        return response
      },
      cancelPendingSend() {
        cancelActiveChatSend()
        this.isLoading = false
        this.stopRequested = false
      },
      async stopPendingSend() {
        if (!this.isLoading || this.stopRequested)
          return
        this.stopRequested = true
        try {
          await stopActiveChatSend()
        }
        catch (error) {
          this.stopRequested = false
          throw error
        }
      },
    },
  },
)
