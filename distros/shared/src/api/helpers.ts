import {
  KERNEL_ERROR_CONTEXT_KINDS,
  kernelErrorContextKind,
} from '@oclive/shared/api/generated/kernelErrorCodes'

import { useAppToast } from '@oclive/shared/composables/useAppToast'
import { recordDiagnostic } from '@oclive/shared/composables/useDiagnosticHistory'
import { i18n } from '@oclive/shared/i18n/index'
import { redactDiagnosticText } from '@oclive/shared/utils/diagnosticText'
import { invoke } from '@tauri-apps/api/core'

function translateApiError(code: string): string | undefined {
  const key = `apiErrors.${code}`
  if (i18n.global.te(key))
    return String(i18n.global.t(key))
  return undefined
}

/** Same shape as `oclive_kernel_runtime::KernelErrorBody` / HTTP `error` object (kernel-authoritative JSON) */
export interface KernelErrorPayload {
  code: string
  message: string
  hint?: string | null
  context?: Record<string, unknown> | null
}

function parseBackendError(err: unknown): {
  code?: string
  raw: string
  kernel?: KernelErrorPayload
} {
  if (err instanceof ApiInvokeError)
    return { code: err.code, raw: err.raw, kernel: err.kernel }
  const raw = err instanceof Error
    ? err.message
    : typeof err === 'string'
      ? err
      : (() => {
          try {
            return JSON.stringify(err ?? '')
          }
          catch {
            return String(err ?? '')
          }
        })()
  const trimmed = raw.trim()
  const jsonStart = trimmed.indexOf('{')
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(trimmed.slice(jsonStart)) as
        | Partial<KernelErrorPayload>
        | { error?: Partial<KernelErrorPayload> }
      const candidate = parsed as Partial<KernelErrorPayload> & {
        error?: Partial<KernelErrorPayload>
      }
      const j = candidate.error ?? candidate
      if (j && typeof j.code === 'string' && typeof j.message === 'string') {
        return { code: j.code, raw, kernel: j as KernelErrorPayload }
      }
    }
    catch {
      /* fallthrough: legacy `[CODE]` or plain text */
    }
  }
  const match = raw.match(/\[([A-Z0-9_]+)\]/)
  return { code: match?.[1], raw }
}

export interface FriendlyError {
  code?: string
  message: string
  raw: string
  /** Filled when `invoke` failure payload is inner JSON; aligns UI/telemetry with HTTP */
  kernel?: KernelErrorPayload
}

/** Thrown by [`invokeWithFriendlyError`]; preserves machine `code` and kernel payload for branching. */
export class ApiInvokeError extends Error {
  readonly code?: string
  readonly raw: string
  readonly kernel?: KernelErrorPayload

  constructor(friendly: FriendlyError, options?: ErrorOptions) {
    super(friendly.message, options)
    this.name = 'ApiInvokeError'
    this.code = friendly.code
    this.raw = friendly.raw
    this.kernel = friendly.kernel
  }
}

type ErrorReporter = (err: FriendlyError) => void

let errorReporter: ErrorReporter | null = null

export function setErrorReporter(reporter: ErrorReporter | null): void {
  errorReporter = reporter
}

/** Parse machine code from `invoke` error string: prefer inner JSON `code`, else legacy `[CODE]` */
export function parseApiErrorCode(err: unknown): string | undefined {
  return parseBackendError(err).code
}

/** Whether error is directory-plugin-not-found class (for UI branching) */
export function isPluginNotFoundError(err: unknown): boolean {
  return parseApiErrorCode(err) === 'API_PLUGIN_NOT_FOUND'
}

export function isPermissionDeniedError(err: unknown): boolean {
  return parseApiErrorCode(err) === 'API_PERMISSION_DENIED'
}

export function isInvalidParameterError(err: unknown): boolean {
  return parseApiErrorCode(err) === 'INVALID_PARAMETER'
}

export function toFriendlyErrorMessage(err: unknown): string {
  const { code, raw, kernel } = parseBackendError(err)
  if (!code)
    return raw
  if (code === 'STARTUP_HEALTH_FAILED') {
    let detail = (kernel?.message ?? '').replace(/^Startup health failed:\s*/i, '').trim()
    if (!detail) {
      const bracket = raw.indexOf(']')
      detail
        = bracket !== -1
          ? raw.slice(bracket + 1).trim()
          : raw.trim()
      detail = detail.replace(/^Startup health failed:\s*/i, '').trim()
    }
    if (i18n.global.te('apiErrors.STARTUP_HEALTH_FAILED')) {
      return String(i18n.global.t('apiErrors.STARTUP_HEALTH_FAILED', { detail }))
    }
  }
  if (code === 'INVALID_PARAMETER') {
    const kind = kernelErrorContextKind(kernel?.context)
    if (kind === KERNEL_ERROR_CONTEXT_KINDS.PLUGIN_BACKENDS_DIRECTORY_SLOT) {
      const mapped = translateApiError('PLUGIN_BACKENDS_DIRECTORY_SLOT')
      if (mapped)
        return mapped
    }
    let detail = ''
    if (kernel?.message) {
      const m = kernel.message.match(/^Invalid parameter:\s*(.*)/i)
      if (m)
        detail = m[1]?.trim() ?? ''
    }
    if (!detail) {
      const bracket = raw.indexOf(']')
      if (bracket !== -1) {
        detail = raw.slice(bracket + 1).trim()
        detail = detail.replace(/^Invalid parameter:\s*/i, '').trim()
      }
    }
    if (detail && i18n.global.te('apiErrors.INVALID_PARAMETER_DETAIL')) {
      return String(i18n.global.t('apiErrors.INVALID_PARAMETER_DETAIL', { detail }))
    }
  }
  if (code === 'REMOTE_SERVICE_UNAVAILABLE') {
    const detail = (kernel?.message ?? '')
      .replace(/^Remote service unavailable:\s*/i, '')
      .trim()
    if (detail.startsWith('云端连通性测试失败：'))
      return detail
  }
  if (code === 'ROLE_NOT_FOUND') {
    if (kernel?.message) {
      const km = kernel.message.trim()
      if (km.startsWith('Role not found:')) {
        const suffix = km.slice('Role not found:'.length).trim()
        if (i18n.global.te('apiErrors.ROLE_NOT_FOUND_DETAIL')) {
          return String(i18n.global.t('apiErrors.ROLE_NOT_FOUND_DETAIL', { detail: suffix }))
        }
      }
    }
    const bracket = raw.indexOf(']')
    if (bracket !== -1) {
      const detail = raw.slice(bracket + 1).trim()
      if (detail.startsWith('Role not found:')) {
        const suffix = detail.slice('Role not found:'.length).trim()
        if (i18n.global.te('apiErrors.ROLE_NOT_FOUND_DETAIL')) {
          return String(
            i18n.global.t('apiErrors.ROLE_NOT_FOUND_DETAIL', { detail: suffix }),
          )
        }
      }
    }
  }
  if (code === 'IO_ERROR') {
    const kind = kernelErrorContextKind(kernel?.context)
    if (kind === KERNEL_ERROR_CONTEXT_KINDS.HOST_JSON) {
      const mapped = translateApiError('IO_ERROR_HOST_JSON')
      if (mapped)
        return mapped
    }
  }
  if (code === 'LLM_ERROR') {
    const kind = kernelErrorContextKind(kernel?.context)
    if (kind === KERNEL_ERROR_CONTEXT_KINDS.VOICE_RPC_TIMEOUT) {
      const mapped = translateApiError('VOICE_RPC_TIMEOUT')
      if (mapped)
        return mapped
    }
  }
  const mapped = translateApiError(code)
  if (mapped)
    return mapped
  if (i18n.global.te('apiErrors.UNKNOWN_WITH_CODE')) {
    return String(i18n.global.t('apiErrors.UNKNOWN_WITH_CODE', { code }))
  }
  return raw
}

export function toFriendlyError(err: unknown): FriendlyError {
  const { code, raw, kernel } = parseBackendError(err)
  return {
    code,
    raw,
    kernel,
    message: toFriendlyErrorMessage(err),
  }
}

export interface ErrorPresentation {
  summary: string
  details: string
}

/** One parser, two reading levels. Never infer recovery behavior from message text. */
export function toErrorPresentation(err: unknown, summary?: string): ErrorPresentation {
  if (err == null)
    return { summary: redactDiagnosticText(summary || String(i18n.global.t('errorUi.generic'))), details: '' }
  const friendly = toFriendlyError(err)
  const key = `errorUi.summary.${friendly.code}`
  const shortText = friendly.message.trim()
  const heading = summary || (friendly.code && i18n.global.te(key)
    ? String(i18n.global.t(key))
    : shortText && shortText.length <= 100 && !shortText.includes('\n') && !friendly.kernel
      ? shortText
      : String(i18n.global.t('errorUi.generic')))
  const details = [
    friendly.code,
    friendly.raw !== heading ? friendly.raw : '',
    friendly.message !== friendly.raw && friendly.message !== heading ? friendly.message : '',
    friendly.kernel?.hint,
    err instanceof Error && err.cause ? toFriendlyError(err.cause).raw : '',
  ].filter(Boolean).join('\n\n')
  return { summary: redactDiagnosticText(heading), details: redactDiagnosticText(details) }
}

/** Show a user-visible toast for an async failure (safe inside Pinia actions). */
export function toastAsyncError(err: unknown): void {
  const { showToast } = useAppToast()
  const failure = toErrorPresentation(err)
  showToast('error', failure.summary, failure.details)
}

export async function invokeWithFriendlyError<T>(
  command: string,
  payload: Record<string, unknown> = {},
  signal?: AbortSignal,
  presentation: { errorSummary?: string, reportToGlobal?: boolean, ignoreOffline?: boolean } = {},
): Promise<T> {
  try {
    return await invoke<T>(command, payload)
  }
  catch (err) {
    // The caller owns transport cancellation and normalizes the rejection to AbortError.
    // An abandoned request must not trigger the global error toast first.
    if (signal?.aborted)
      throw err
    const friendly = toFriendlyError(err)
    if (presentation.ignoreOffline && friendly.code === 'KERNEL_OFFLINE')
      throw new ApiInvokeError(friendly)
    const display = toErrorPresentation(new ApiInvokeError(friendly), presentation.errorSummary)
    recordDiagnostic({ level: 'error', source: command, code: friendly.code, ...display })
    // Friendly message may hide backend detail; see console for full raw when debugging
    console.error(`[tauri:${command}]`, friendly.code ?? '?', friendly.raw)
    // A form can own its operation-specific notice without losing diagnostics.
    if (presentation.reportToGlobal !== false) {
      if (errorReporter) {
        errorReporter(friendly)
      }
      else if (friendly.code) {
        console.warn(`[api-error] code=${friendly.code} msg=${friendly.message}`)
      }
    }
    throw new ApiInvokeError(friendly)
  }
}
/** snake_case → camelCase for a single key (Tauri IPC top-level args). */
export function snakeToCamelKey(key: string): string {
  return key.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase())
}

/** Shallow-recursive camelCase key transform for invoke payloads. */
export function toCamelPayload(value: unknown): unknown {
  if (value === null || value === undefined)
    return value
  if (Array.isArray(value))
    return value.map(v => toCamelPayload(v))
  if (typeof value !== 'object')
    return value
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    out[snakeToCamelKey(k)] = toCamelPayload(v)
  }
  return out
}
