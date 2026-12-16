import { invokeWithFriendlyError } from './helpers'

export interface SessionMeta {
  session_id: string
  role_id: string
  scene_id: string
  created_at: string
  updated_at: string
  message_count: number
  last_message_snippet: string
}

/** Optional background reads share connection status; explicit user actions keep diagnostics. */
export interface ChatStorageReadOptions {
  /** Disable only when the caller provides an inline retry notice. */
  reportToGlobal?: boolean
  startupProbe?: boolean
  signal?: AbortSignal
}

export interface StoredMessage {
  id: string
  session_id: string
  turn_index: number
  sender: string
  content: string
  metadata?: string | null
  created_at: string
}

export interface ChatSearchResult {
  session_id: string
  role_id: string
  scene_id: string
  message: StoredMessage
  highlight_snippet: string
  context_before?: StoredMessage[]
  context_after?: StoredMessage[]
}

export interface ChatExportResponse {
  content: string
  suggested_filename: string
  mime_type: string
  content_encoding?: string | null
}

export interface RoleChatStorageConfig {
  /** Role pack `config.json` → `chat_storage.backend` (`hybrid`|`file`|`sqlite`; file/sqlite deprecated). */
  backend?: 'hybrid' | 'file' | 'sqlite' | null
  /** JSON mirror files; default follows backend. Explicit value wins. */
  mirror?: boolean | null
  max_messages_per_session?: number | null
  auto_cleanup_days?: number | null
  auto_cleanup_max_sessions?: number | null
  replay_similarity_threshold?: number | null
  /** `role_pack` | `global` — chat JSON mirror location */
  location?: string | null
}

export interface AutoCleanupResult {
  sessions_deleted: number
  bytes_freed: number
}

export interface ImportChatMessage {
  role: string
  content: string
  timestamp: number
  id?: string | null
}

export interface ImportChatBucket {
  role_id: string
  scene_id: string
  session_id?: string | null
  messages: ImportChatMessage[]
}

export interface ImportChatBucketsResult {
  buckets_imported: number
  turns_imported: number
}

export interface SceneStorageStat {
  scene_id: string
  session_count: number
  total_size_bytes: number
  last_active?: string | null
}

export interface RoleStorageStat {
  role_id: string
  total_size_bytes: number
  scene_count: number
  last_active?: string | null
  scenes: SceneStorageStat[]
}

export interface DeleteChatsResult {
  sessions_deleted: number
  bytes_freed: number
}

export async function listChatSessions(
  roleId: string,
  sceneId: string,
  limit = 50,
  offset = 0,
  options: ChatStorageReadOptions = {},
): Promise<SessionMeta[]> {
  return invokeWithFriendlyError<SessionMeta[]>('list_chat_sessions', {
    roleId,
    sceneId,
    limit,
    offset,
  }, options.signal, { ignoreOffline: options.startupProbe, reportToGlobal: options.reportToGlobal })
}

export async function fetchChatMessages(
  sessionId: string,
  limit = 500,
  offset = 0,
): Promise<StoredMessage[]> {
  return invokeWithFriendlyError<StoredMessage[]>('fetch_chat_messages', {
    sessionId,
    limit,
    offset,
  })
}

export async function migrateIndexeddbToBackend(
  buckets: ImportChatBucket[],
): Promise<ImportChatBucketsResult> {
  return invokeWithFriendlyError<ImportChatBucketsResult>(
    'migrate_indexeddb_to_backend',
    { buckets },
  )
}

export async function getChatStorageStats(options: ChatStorageReadOptions = {}): Promise<RoleStorageStat[]> {
  return invokeWithFriendlyError<RoleStorageStat[]>('get_chat_storage_stats', {}, options.signal, { ignoreOffline: options.startupProbe, reportToGlobal: options.reportToGlobal })
}

export async function deleteRoleChats(roleId: string): Promise<DeleteChatsResult> {
  return invokeWithFriendlyError<DeleteChatsResult>('delete_role_chats', { roleId })
}

export async function deleteSceneChats(
  roleId: string,
  sceneId: string,
): Promise<DeleteChatsResult> {
  return invokeWithFriendlyError<DeleteChatsResult>('delete_scene_chats', {
    roleId,
    sceneId,
  })
}

export async function exportChatSession(
  sessionId: string,
  format: 'markdown' | 'json',
): Promise<ChatExportResponse> {
  return invokeWithFriendlyError<ChatExportResponse>('export_chat_session', {
    sessionId,
    format,
  })
}

export async function exportRoleChats(
  roleId: string,
  format: 'markdown' | 'json',
): Promise<ChatExportResponse> {
  return invokeWithFriendlyError<ChatExportResponse>('export_role_chats', {
    roleId,
    format,
  })
}

export async function searchChatMessages(
  query: string,
  roleId?: string | null,
  limit = 100,
  offset = 0,
): Promise<ChatSearchResult[]> {
  return invokeWithFriendlyError<ChatSearchResult[]>('search_chat_messages', {
    query,
    roleId: roleId ?? null,
    limit,
    offset,
  })
}

export async function deleteChatMessage(messageId: string): Promise<void> {
  return invokeWithFriendlyError<void>('delete_chat_message', { messageId })
}

export async function editChatMessage(
  messageId: string,
  newContent: string,
): Promise<void> {
  return invokeWithFriendlyError<void>('edit_chat_message', {
    messageId,
    newContent,
  })
}

export async function getRoleChatStorageConfig(
  roleId: string,
): Promise<RoleChatStorageConfig> {
  return invokeWithFriendlyError<RoleChatStorageConfig>(
    'get_role_chat_storage_config',
    { roleId },
  )
}

export async function saveRoleChatStorageConfig(
  roleId: string,
  config: RoleChatStorageConfig,
): Promise<void> {
  return invokeWithFriendlyError<void>('save_role_chat_storage_config_cmd', {
    roleId,
    config,
  })
}

export async function runChatAutoCleanup(roleId: string): Promise<AutoCleanupResult> {
  return invokeWithFriendlyError<AutoCleanupResult>('run_chat_auto_cleanup', { roleId })
}

export interface ReplayTarget {
  role_id: string
  scene_id?: string | null
  session_id?: string | null
  similarity_threshold?: number | null
}

export interface ReplayProgress {
  task_id: string
  percent: number
  processed_turns: number
  total_turns: number
  new_memories: number
  updated_memories: number
  skipped_memories: number
  done: boolean
  errors: string[]
}

export interface ReplayResult {
  total_turns: number
  new_memories: number
  updated_memories: number
  skipped_memories: number
  errors: string[]
}

export async function replayMemoryExtraction(
  source: 'session' | 'scene' | 'role',
  target: ReplayTarget,
): Promise<string> {
  return invokeWithFriendlyError<string>('replay_memory_extraction', { source, target })
}

export async function getReplayProgress(taskId: string): Promise<ReplayProgress> {
  return invokeWithFriendlyError<ReplayProgress>('get_replay_progress', { taskId })
}

export interface ChatStorageCapabilities {
  /** Missing on older hosts: do not send transcript-only thread requests. */
  supports_chat_threads?: boolean
  backend_kind: string
  /** JSON mirror alongside SQLite (`hybrid` when true). */
  mirror_enabled: boolean
  /** Host default per-session cap; role pack may override via config. */
  default_max_messages_per_session: number
  supports_search: boolean
  supports_replay: boolean
  supports_cleanup: boolean
}

export async function getChatStorageCapabilities(
  options: ChatStorageReadOptions = {},
): Promise<ChatStorageCapabilities> {
  return invokeWithFriendlyError<ChatStorageCapabilities>(
    'get_chat_storage_capabilities',
    {},
    options.signal,
    { ignoreOffline: options.startupProbe, reportToGlobal: options.reportToGlobal },
  )
}

export async function getChatStorageRoot(): Promise<string> {
  return invokeWithFriendlyError<string>('get_chat_storage_root', {})
}

export async function setChatStorageRoot(
  path: string,
  migrate = true,
): Promise<string> {
  return invokeWithFriendlyError<string>('set_chat_storage_root', { path, migrate })
}
