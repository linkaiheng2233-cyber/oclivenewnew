// @vitest-environment jsdom
import type { useMainShell } from '../composables/useMainShell'
import { useDiagnosticHistory } from '@oclive/shared/composables/useDiagnosticHistory'
import { useKernelConnectionStore } from '@oclive/shared/stores/kernelConnectionStore'
import { invoke } from '@tauri-apps/api/core'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, ref } from 'vue'
import { useRoleWorkspace } from '../composables/useRoleWorkspace'

vi.mock('@tauri-apps/api/core', async original => ({
  ...await original<typeof import('@tauri-apps/api/core')>(),
  invoke: vi.fn(),
}))

const healthy = { mode: 'spawned', healthy: true, baseUrl: '', port: 0, binaryPath: null, kernelTier: null } as const
const scopes: ReturnType<typeof effectScope>[] = []
const commands = ['get_chat_storage_stats', 'list_chat_sessions', 'get_chat_storage_capabilities']
const diagnostics = () => useDiagnosticHistory().entries.value.filter(entry => commands.includes(entry.source))

function result(command: string, scene = 'home'): unknown {
  if (command === 'get_chat_storage_stats')
    return [{ role_id: 'mumu', scenes: [{ scene_id: scene, last_active: '2026-11-07' }] }]
  if (command === 'list_chat_sessions')
    return [{ role_id: 'mumu', scene_id: scene, session_id: 'mumu', message_count: 12, last_message_snippet: 'fixture reply 5' }]
  return { supports_chat_threads: true }
}

function start() {
  const kernel = useKernelConnectionStore()
  const shell = {
    startupState: ref('ready'),
    roleStore: { currentRoleId: '', roles: [{ id: 'mumu' }], roleInfo: { interactionMode: 'immersive' } },
    uiStore: { sceneId: 'default' },
    chatStore: { isLoading: false, chatSessionKey: () => 'mumu' },
    t: (key: string) => key,
  } as unknown as ReturnType<typeof useMainShell>
  const scope = effectScope()
  scopes.push(scope)
  const workspace = scope.run(() => useRoleWorkspace(shell))!
  const connect = () => {
    kernel.applyStatus(healthy)
    kernel.phase = 'ready'
  }
  return { kernel, workspace, connect }
}

describe('role-library storage reads during startup and recovery', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
    vi.mocked(invoke).mockImplementation(async command => result(command) as never)
  })
  afterEach(() => scopes.splice(0).forEach(scope => scope.stop()))

  it('waits for the kernel as well as the role list before reading storage', async () => {
    const app = start()
    await flushPromises()
    expect(invoke).not.toHaveBeenCalled()
    app.kernel.applyStatus(healthy)
    await flushPromises()
    expect(invoke).not.toHaveBeenCalled()
    app.connect()
    await flushPromises()
    expect(vi.mocked(invoke).mock.calls.map(([command]) => command)).toEqual(commands)
    expect(app.workspace.recent.mumu?.[0]?.last_message_snippet).toBe('fixture reply 5')
  })

  it.each(commands)('recovers an optional %s read without a duplicate offline diagnostic', async (failedCommand) => {
    const before = diagnostics().length
    let fail = true
    vi.mocked(invoke).mockImplementation(async (command) => {
      if (command === failedCommand && fail) {
        fail = false
        throw new Error('[KERNEL_OFFLINE] startup race')
      }
      return result(command) as never
    })
    const app = start()
    app.connect()
    await flushPromises()
    expect(diagnostics()).toHaveLength(before)
    app.kernel.applyStatus({ ...healthy, mode: 'reconnecting', healthy: false })
    await flushPromises()
    app.connect()
    await flushPromises()
    expect(app.workspace.recent.mumu?.[0]?.message_count).toBe(12)
    expect(app.workspace.recentErrors.mumu).toBeUndefined()
    expect(app.workspace.capabilityError.value).toBeNull()
    expect(app.workspace.threadsSupported.value).toBe(true)
    expect(diagnostics()).toHaveLength(before)
  })

  it.each(commands)('keeps %s failures diagnosable when the user requests a refresh', async (failedCommand) => {
    const before = diagnostics().length
    vi.mocked(invoke).mockImplementation(async (command) => {
      if (command === failedCommand)
        throw new Error(`[KERNEL_OFFLINE] explicit storage refresh failed: ${command}`)
      return result(command) as never
    })
    const app = start()
    await app.workspace.refreshLibrary()
    expect(diagnostics()).toHaveLength(before + 1)
    expect(diagnostics()[0]?.source).toBe(failedCommand)
    expect(diagnostics()[0]?.details).toContain('explicit storage refresh failed')
  })

  it.each(['get_chat_storage_stats', 'list_chat_sessions'])('ignores an older %s result after a new refresh', async (delayedCommand) => {
    let finish!: (value: unknown) => void
    let delayed = false
    vi.mocked(invoke).mockImplementation(async (command) => {
      if (command === delayedCommand && !delayed) {
        delayed = true
        return new Promise((resolve) => {
          finish = resolve
        }) as never
      }
      return result(command, 'school') as never
    })
    const app = start()
    app.connect()
    await flushPromises()
    expect(finish).toBeDefined()
    await app.workspace.refreshLibrary()
    expect(app.workspace.recent.mumu?.[0]?.scene_id).toBe('school')
    finish(result(delayedCommand))
    await flushPromises()
    expect(app.workspace.recent.mumu?.[0]?.scene_id).toBe('school')
    expect(app.workspace.threadsSupported.value).toBe(true)
  })
})
