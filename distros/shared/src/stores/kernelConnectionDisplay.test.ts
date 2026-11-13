import type { KernelConnectionStatus } from '@oclive/shared/api/kernel'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useKernelConnectionStore } from './kernelConnectionStore'

const mocks = vi.hoisted(() => ({ getStatus: vi.fn(), listen: vi.fn() }))
vi.mock('@oclive/shared/api/kernel', () => ({ getKernelConnectionStatus: mocks.getStatus, reconnectKernel: vi.fn() }))
vi.mock('@tauri-apps/api/event', () => ({ listen: mocks.listen }))

function status(
  partial: Partial<KernelConnectionStatus> & Pick<KernelConnectionStatus, 'mode' | 'healthy'>,
): KernelConnectionStatus {
  return {
    baseUrl: 'http://127.0.0.1:8420',
    port: 8420,
    binaryPath: null,
    kernelTier: null,
    ...partial,
  }
}

describe('kernelConnectionStore display', () => {
  it('shows checking while phase is checking', () => {
    setActivePinia(createPinia())
    const store = useKernelConnectionStore()
    store.phase = 'checking'
    expect(store.display.labelKey).toBe('kernel.status.checking')
    expect(store.display.clickable).toBe(false)
  })

  it('does not show attached when unhealthy', () => {
    setActivePinia(createPinia())
    const store = useKernelConnectionStore()
    store.phase = 'ready'
    store.applyStatus(status({ mode: 'attached', healthy: false }))
    expect(store.display.labelKey).toBe('kernel.status.offlineTapReconnect')
  })

  it('shows attached only when healthy', () => {
    setActivePinia(createPinia())
    const store = useKernelConnectionStore()
    store.phase = 'ready'
    store.applyStatus(status({ mode: 'attached', healthy: true }))
    expect(store.display.labelKey).toBe('kernel.status.connectedLocal')
    expect(store.display.ok).toBe(true)
    expect(store.alreadyConnected).toBe(true)
    expect(store.canReconnect).toBe(false)
  })

  it('allows reconnect only when unhealthy', () => {
    setActivePinia(createPinia())
    const store = useKernelConnectionStore()
    store.phase = 'ready'
    store.applyStatus(status({ mode: 'offline', healthy: false }))
    expect(store.canReconnect).toBe(true)
    expect(store.alreadyConnected).toBe(false)
  })
})

describe('kernel connection during startup', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
    mocks.listen.mockResolvedValue(() => {})
  })

  afterEach(() => useKernelConnectionStore().teardownEvents())

  it('keeps the ready event emitted while the initial probe returns an older snapshot', async () => {
    let onStatus: ((event: { payload: KernelConnectionStatus }) => void) | undefined
    mocks.listen.mockImplementation(async (event: string, handler: typeof onStatus) => {
      if (event === 'kernel:status_changed')
        onStatus = handler
      return () => {}
    })
    mocks.getStatus.mockImplementationOnce(async () => {
      onStatus?.({ payload: status({ mode: 'spawned', healthy: true }) })
      return status({ mode: 'reconnecting', healthy: false })
    })

    const store = useKernelConnectionStore()
    await store.init()

    expect(store.phase).toBe('ready')
    expect(store.alreadyConnected).toBe(true)
    expect(store.display.ok).toBe(true)
  })

  it('still reads native status if event registration fails', async () => {
    mocks.listen.mockRejectedValueOnce(new Error('events unavailable'))
    mocks.getStatus.mockResolvedValueOnce(status({ mode: 'spawned', healthy: true }))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const store = useKernelConnectionStore()
      await store.init()
      expect(store.alreadyConnected).toBe(true)
      expect(warn).toHaveBeenCalledOnce()
    }
    finally {
      warn.mockRestore()
    }
  })
})
