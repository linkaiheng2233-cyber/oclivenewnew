import type { useMainShell } from '../composables/useMainShell'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, reactive, ref } from 'vue'
import { useRoleWorkspace } from '../composables/useRoleWorkspace'

const mocks = vi.hoisted(() => ({ stats: vi.fn(), sessions: vi.fn(), caps: vi.fn() }))
vi.mock('@oclive/shared/api/chatStorage', () => ({
  getChatStorageStats: mocks.stats,
  listChatSessions: mocks.sessions,
  getChatStorageCapabilities: mocks.caps,
}))

describe('role library scene ownership', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
    mocks.stats.mockResolvedValue([{ role_id: 'doro', scenes: [{ scene_id: 'attic', last_active: '2026-10-25' }] }])
    mocks.sessions.mockResolvedValue([{ role_id: 'doro', scene_id: 'attic', session_id: 'doro', message_count: 2 }])
    mocks.caps.mockResolvedValue({ supports_chat_threads: true })
  })

  it('shows a role’s actual latest scene instead of assuming every role uses home', async () => {
    const scope = effectScope()
    const shell = {
      roleStore: { currentRoleId: '', roles: [{ id: 'doro', name: 'Doro' }], roleInfo: { interactionMode: 'immersive' } },
      uiStore: { sceneId: 'home' },
      chatStore: { isLoading: false, chatSessionKey: () => 'doro' },
      startupState: ref('loading'),
    } as unknown as ReturnType<typeof useMainShell>
    const workspace = scope.run(() => useRoleWorkspace(shell))!
    await workspace.refreshLibrary()
    expect(mocks.sessions).toHaveBeenCalledWith('doro', 'attic', 50, 0, { reportToGlobal: false })
    expect(workspace.recent.doro).toHaveLength(1)
    workspace.openLibrary()
    await vi.waitFor(() => expect(mocks.sessions).toHaveBeenCalledTimes(2))
    expect(mocks.sessions.mock.calls.every(call => call[1] === 'attic')).toBe(true)
    scope.stop()
  })

  it('allows a first conversation when the empty library queried a scene outside the role manifest', async () => {
    mocks.stats.mockResolvedValue([])
    mocks.sessions.mockResolvedValue([])
    const scope = effectScope()
    const select = vi.fn().mockResolvedValue(undefined)
    const shell = {
      roleStore: { currentRoleId: 'doro', roles: [{ id: 'doro' }], roleInfo: { interactionMode: 'immersive', scenes: ['default'] } },
      uiStore: { sceneId: 'default', setScene: vi.fn() },
      chatStore: { isLoading: false, cancelPendingSend: vi.fn(), chatSessionKey: () => 'doro', chatThreadId: () => 'b1a27229-4f57-4456-b37f-fbc41b026871', selectChatSession: select },
      roleSwitching: ref(false),
      startupState: ref('loading'),
      onSwitchRole: vi.fn().mockResolvedValue(true),
      t: (key: string) => key,
    } as unknown as ReturnType<typeof useMainShell>
    try {
      const workspace = scope.run(() => useRoleWorkspace(shell))!
      await workspace.refreshLibrary()
      expect(mocks.sessions).toHaveBeenCalledWith('doro', 'home', 50, 0, { reportToGlobal: false })
      expect(await workspace.enterRole('doro')).toBe(true)
      expect(select).toHaveBeenCalledWith('doro', 'default', null)
    }
    finally {
      scope.stop()
    }
  })

  it.each([
    { explicit: true, preload: 'complete' },
    { explicit: false, preload: 'complete' },
    { explicit: false, preload: 'none' },
    { explicit: false, preload: 'pending' },
  ])('resumes the restored home transcript after activation changes the scene ($explicit, preload=$preload)', async ({ explicit, preload }) => {
    const history = {
      role_id: 'mumu',
      scene_id: 'home',
      session_id: 'c615347a-5a7c-44b5-8c49-77820ac77d2d:chat:mumu',
      message_count: 12,
      last_message_snippet: 'fixture reply 5',
      created_at: '',
      updated_at: '',
    }
    mocks.stats.mockResolvedValue([{ role_id: 'mumu', scenes: [{ scene_id: 'home', last_active: '2026-11-05' }] }])
    mocks.sessions.mockImplementation(async (_role, scene) => scene === 'home' ? [history] : [])
    const state = reactive({ role: '', scene: 'default' })
    const select = vi.fn().mockResolvedValue(undefined)
    const scope = effectScope()
    const shell = {
      roleStore: {
        get currentRoleId() { return state.role },
        roles: [{ id: 'mumu', name: 'Mumu' }],
        roleInfo: { interactionMode: 'immersive', scenes: ['company', 'home', 'school'] },
      },
      uiStore: {
        get sceneId() { return state.scene },
        setScene: (scene: string) => { state.scene = scene },
      },
      chatStore: {
        isLoading: false,
        cancelPendingSend: vi.fn(),
        chatSessionKey: () => 'mumu',
        chatThreadId: () => 'b1a27229-4f57-4456-b37f-fbc41b026871',
        selectChatSession: select,
      },
      roleSwitching: ref(false),
      roleActivationError: ref(null),
      startupState: ref('loading'),
      onSwitchRole: vi.fn(async () => {
        state.role = 'mumu'
        // The rc.12 native role snapshot has no presence/current scene, and
        // legacy bootstrap cannot read its UUID transcript as a legacy bucket.
        state.scene = 'company'
        return true
      }),
      t: (key: string) => key,
    } as unknown as ReturnType<typeof useMainShell>
    try {
      const workspace = scope.run(() => useRoleWorkspace(shell))!
      let finishPreload: (() => void) | undefined
      let preloading: Promise<void> | undefined
      if (preload === 'complete') {
        await workspace.refreshLibrary()
        expect(workspace.recent.mumu?.[0]).toEqual(history)
      }
      else if (preload === 'pending') {
        mocks.stats.mockImplementationOnce(() => new Promise((resolve) => {
          finishPreload = () => resolve([{ role_id: 'mumu', scenes: [{ scene_id: 'company' }] }])
        }))
        preloading = workspace.refreshLibrary()
        expect(finishPreload).toBeDefined()
        expect(workspace.recent.mumu).toBeUndefined()
      }
      expect(await workspace.enterRole('mumu', explicit ? history : undefined)).toBe(true)
      finishPreload?.()
      await preloading
      expect(select).toHaveBeenCalledWith('mumu', 'home', history)
      expect(state.scene).toBe('home')
      expect(workspace.recent.mumu?.[0]).toEqual(history)
      expect(workspace.activeSession.value?.session_id).toBe(history.session_id)
      expect(workspace.page.value).toBe('chat')

      const outside = { ...history, scene_id: 'not-in-this-role' }
      expect(await workspace.enterRole('mumu', outside)).toBe(false)
      expect(state.scene).toBe('home')
      expect(select).toHaveBeenCalledTimes(1)
      expect(workspace.recent.mumu?.[0]).toEqual(history)

      const otherRole = { ...history, role_id: 'other' }
      expect(await workspace.enterRole('mumu', otherRole)).toBe(false)
      expect(select).toHaveBeenCalledTimes(1)
      expect(workspace.activeSession.value?.session_id).toBe(history.session_id)
    }
    finally {
      scope.stop()
    }
  })
})
