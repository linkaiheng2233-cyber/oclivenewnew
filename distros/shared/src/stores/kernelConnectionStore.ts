import type { KernelConnectionStatus } from '@oclive/shared/api/kernel'
import type { UnlistenFn } from '@tauri-apps/api/event'
import { getKernelConnectionStatus, reconnectKernel } from '@oclive/shared/api/kernel'
import { i18n } from '@oclive/shared/i18n'
import { kernelProfileDetailKey, kernelStatusLabelKey } from '@oclive/shared/lib/kernelProfileUx'
import { listen } from '@tauri-apps/api/event'
import { defineStore } from 'pinia'
import { useChatStore } from './chatStore'

export type KernelPhase = 'checking' | 'ready'

export interface KernelDisplay {
  labelKey: string
  detailKey: string | null
  clickable: boolean
  ok: boolean
  checking: boolean
}

let unlistenFns: UnlistenFn[] = []
let eventsBound = false

export const useKernelConnectionStore = defineStore('kernelConnection', {
  state: () => ({
    phase: 'checking' as KernelPhase,
    status: null as KernelConnectionStatus | null,
    lastError: null as string | null,
    busy: false,
    initialized: false,
    wasHealthy: false as boolean,
    statusRevision: 0,
  }),

  getters: {
    startupFailure(state): string | null {
      const status = state.status
      if (!status || status.healthy || status.degraded) {
        return null
      }
      return status.statusMessage?.trim() || null
    },
    display(): KernelDisplay {
      if (this.phase === 'checking') {
        return {
          labelKey: 'kernel.status.checking',
          detailKey: null,
          clickable: false,
          ok: false,
          checking: true,
        }
      }
      if (this.busy || this.status?.mode === 'reconnecting') {
        return {
          labelKey: 'kernel.status.reconnecting',
          detailKey: null,
          clickable: false,
          ok: false,
          checking: false,
        }
      }
      if (!this.status?.healthy) {
        let labelKey = 'kernel.status.offlineTapReconnect'
        if (this.startupFailure) {
          labelKey = 'kernel.status.startupFailed'
        }
        else if (this.lastError) {
          labelKey = 'kernel.status.offlineRetryFailed'
        }
        return {
          labelKey,
          detailKey: null,
          clickable: true,
          ok: false,
          checking: false,
        }
      }
      return {
        labelKey: kernelStatusLabelKey(this.status),
        detailKey: kernelProfileDetailKey(this.status),
        clickable: false,
        ok: true,
        checking: false,
      }
    },

    disabled(state): boolean {
      return (
        state.busy
        || state.phase === 'checking'
        || Boolean(state.status?.healthy)
      )
    },

    canReconnect(state): boolean {
      return (
        state.phase === 'ready'
        && !state.busy
        && !state.status?.healthy
      )
    },

    alreadyConnected(state): boolean {
      return state.phase === 'ready' && Boolean(state.status?.healthy)
    },
  },

  actions: {
    applyStatus(status: KernelConnectionStatus) {
      const prevHealthy = this.wasHealthy
      this.statusRevision += 1
      this.status = status
      this.wasHealthy = status.healthy
      if (prevHealthy && !status.healthy) {
        const chatStore = useChatStore()
        chatStore.addSystemMessage(i18n.global.t('kernel.chat.disconnected'))
      }
    },

    async refresh() {
      const revision = ++this.statusRevision
      try {
        const status = await getKernelConnectionStatus()
        if (revision !== this.statusRevision)
          return
        this.applyStatus(status)
        if (status.healthy) {
          this.lastError = null
        }
      }
      catch (err) {
        if (revision !== this.statusRevision)
          return
        console.warn('[kernelConnection] refresh failed', err)
        this.status = null
        this.wasHealthy = false
      }
    },

    async init() {
      if (this.initialized) {
        return
      }
      this.initialized = true
      this.phase = 'checking'
      // Subscribe before reading the snapshot so a fast startup cannot fall between them.
      await this.bindEvents()
      await this.refresh()
      this.phase = 'ready'
    },

    async bindEvents() {
      if (eventsBound) {
        return
      }
      eventsBound = true
      const handler = (payload: KernelConnectionStatus) => {
        this.applyStatus(payload)
        if (payload.healthy) {
          this.lastError = null
        }
      }
      for (const event of [
        'kernel:status_changed',
        'kernel:upstream_lost',
        'kernel:reconnected',
      ] as const) {
        try {
          const unlisten = await listen<KernelConnectionStatus>(event, (e) => {
            handler(e.payload)
          })
          unlistenFns.push(unlisten)
        }
        catch (err) {
          console.warn('[kernelConnection] could not listen for', event, err)
        }
      }
    },

    teardownEvents() {
      for (const fn of unlistenFns) {
        fn()
      }
      unlistenFns = []
      eventsBound = false
    },

    async reconnect() {
      if (this.busy) {
        return this.status
      }
      if (this.phase === 'ready' && this.status?.healthy) {
        return this.status
      }
      this.busy = true
      this.lastError = null
      try {
        const status = await reconnectKernel()
        this.applyStatus(status)
        return status
      }
      catch (err) {
        this.lastError = err instanceof Error ? err.message : String(err)
        await this.refresh()
        throw err
      }
      finally {
        this.busy = false
      }
    },
  },
})
