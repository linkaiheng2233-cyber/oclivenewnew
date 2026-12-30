/**
 * A1.1c minimal native-window smoke (Linux CI + local with tauri-driver).
 * Requires: `tauri-driver` on PATH, debug binary at TAURI_E2E_APP_PATH, optional WebKitWebDriver on Linux.
 * Use the W3C client directly. Playwright supplies assertions and polling.
 */
import { expect, test } from '@playwright/test'
import WebDriver from 'webdriver'

const appPath = process.env.TAURI_E2E_APP_PATH?.trim()
const driverHost = process.env.TAURI_DRIVER_HOST ?? '127.0.0.1'
const driverPort = Number(process.env.TAURI_DRIVER_PORT ?? '4444')
const shellPluginId = process.env.OCLIVE_SHELL_PLUGIN_ID?.trim() ?? ''
const isolationShellPluginId = 'com.oclive.example.minimal'

async function openNativeSession() {
  try {
    const capabilities = {
      // WDIO 9+ injects BiDi `webSocketUrl`; Ubuntu WebKitWebDriver (pre-2.46) rejects/hangs.
      'wdio:enforceWebDriverClassic': true,
      'tauri:options': {
        application: appPath,
      },
    }
    return await WebDriver.newSession({
      hostname: driverHost,
      port: driverPort,
      path: '/',
      capabilities,
      // Keep retries at 0 (no silent multi-minute hangs); allow one long session create.
      connectionRetryCount: 0,
      connectionRetryTimeout: 120_000,
    })
  }
  catch (err) {
    const detail = err instanceof Error ? err.message : String(err)
    throw new Error(
      `tauri-driver session create failed (POST http://${driverHost}:${driverPort}/session): ${detail}`,
    )
  }
}

type NativeClient = Awaited<ReturnType<typeof openNativeSession>>
const elementKey = 'element-6066-11e4-a52e-4f735466cecf'

async function visible(browser: NativeClient, selector: string, timeout = 30_000) {
  await expect.poll(async () => {
    const [ref] = await browser.findElements('css selector', selector)
    if (!ref)
      return false
    // WebKitWebDriver does not consistently expose the legacy /displayed endpoint.
    return browser.executeScript(`
      const el = arguments[0]
      return el.getClientRects().length > 0
        && getComputedStyle(el).visibility === 'visible'
        && (!el.checkVisibility || el.checkVisibility({ opacityProperty: true }))
    `, [ref])
  }, { timeout, message: `Waiting for visible native element ${selector}` }).toBe(true)
  return browser.findElement('css selector', selector)
}

function execute<Args extends string[], T>(browser: NativeClient, fn: (...args: Args) => T, ...args: Args): Promise<Awaited<T>> {
  return browser.executeScript(`return (${fn.toString()}).apply(null, arguments)`, args)
}

test.describe('Tauri native window (A1.1c smoke)', () => {
  test.skip(
    !appPath,
    'Set TAURI_E2E_APP_PATH to the debug oclivenewnew-tauri binary',
  )

  test('main window title and left sidebar pane', async () => {
    test.skip(
      shellPluginId.length > 0,
      'The main-shell smoke requires OCLIVE_SHELL_PLUGIN_ID to be unset',
    )
    // Playwright global/config timeout alone has been observed as 30s in CI; pin again here.
    test.setTimeout(180_000)

    const browser = await openNativeSession()

    try {
      await expect.poll(() => browser.getTitle(), { timeout: 60_000 }).toMatch(/OCLIVE|沐沐|A\.I\.Live Chat Pro/i)
      await visible(browser, '.role-nav, .left-pane', 60_000)
      await visible(browser, '.role-nav .nav-button.active, .selector-row--topbar select')
    }
    finally {
      await browser.deleteSession()
    }
  })

  test('plugin isolation: full shell cannot access host DOM, direct IPC or another plugin DOM', async () => {
    test.skip(
      shellPluginId !== isolationShellPluginId,
      `Set OCLIVE_SHELL_PLUGIN_ID=${isolationShellPluginId} before starting tauri-driver`,
    )
    test.setTimeout(180_000)
    const browser = await openNativeSession()

    try {
      const frame = await visible(browser, '#oclive-directory-shell-frame', 60_000)
      expect(await browser.getElementAttribute(frame[elementKey], 'sandbox')).toBe('allow-scripts')
      const expectedShellUrl = process.platform === 'win32'
        ? 'https://ocliveplugin.localhost/com.oclive.example.minimal/ui/index.html'
        : 'ocliveplugin://localhost/com.oclive.example.minimal/ui/index.html'
      expect(await browser.getElementAttribute(frame[elementKey], 'src')).toBe(expectedShellUrl)
      expect(await browser.findElements('css selector', '.left-pane, .role-nav')).toHaveLength(0)

      await browser.switchToFrame(frame)
      const heading = await visible(browser, 'h1')
      expect(await browser.getElementText(heading[elementKey])).toContain('目录插件整壳')

      const isolation = await execute(browser, () => {
        let parentDomAccessible = true
        try {
          void window.parent.document.body
        }
        catch {
          parentDomAccessible = false
        }
        return {
          parentDomAccessible,
          bridge: typeof (
            window as typeof window & { OclivePluginBridge?: unknown }
          ).OclivePluginBridge,
        }
      })
      expect(isolation).toEqual({
        parentDomAccessible: false,
        bridge: 'object',
      })

      // WebView2 may expose an internals object to a sandboxed frame. What matters
      // is that a registered host command cannot be invoked outside the broker.
      const directIpc = await execute(browser, async () => {
        const internals = (
          globalThis as typeof globalThis & {
            __TAURI_INTERNALS__?: { invoke?: (command: string, args: unknown) => Promise<unknown> }
          }
        ).__TAURI_INTERNALS__
        const invoke = internals?.invoke
        if (typeof invoke !== 'function')
          return 'unavailable'
        let timer: number | undefined
        const deadline = new Promise<'timeout'>((resolve) => {
          timer = window.setTimeout(resolve, 5000, 'timeout')
        })
        try {
          return await Promise.race([
            Promise.resolve()
              .then(() => invoke('get_directory_plugin_bootstrap', { roleId: null }))
              .then(() => 'accepted' as const, () => 'rejected' as const),
            deadline,
          ])
        }
        finally {
          window.clearTimeout(timer)
        }
      })
      expect(['unavailable', 'rejected']).toContain(directIpc)

      const bootstrap = await visible(browser, '#boot')
      await expect.poll(() => browser.getElementText(bootstrap[elementKey]), {
        timeout: 30_000,
        message: 'isolated shell broker never returned bootstrap',
      }).toContain('com.oclive.example.minimal')

      // A plugin can embed another plugin's public HTML asset, but opaque frames
      // must not expose that other plugin's live DOM to the embedding plugin.
      const otherPluginUrl = process.platform === 'win32'
        ? 'https://ocliveplugin.localhost/com.oclive.voice.asr/slots/toolbar.html'
        : 'ocliveplugin://localhost/com.oclive.voice.asr/slots/toolbar.html'
      await execute(browser, (url) => {
        const child = document.createElement('iframe')
        child.id = 'other-plugin-isolation-probe'
        child.setAttribute('sandbox', 'allow-scripts')
        child.addEventListener('load', () => {
          child.dataset.loaded = 'true'
        }, { once: true })
        child.src = url
        document.body.append(child)
      }, otherPluginUrl)
      const otherFrame = await visible(browser, '#other-plugin-isolation-probe')
      await expect.poll(() => browser.getElementAttribute(otherFrame[elementKey], 'data-loaded'), {
        timeout: 30_000,
        message: 'other plugin frame never loaded',
      }).toBe('true')
      expect(await execute(browser, () => {
        const child = document.querySelector<HTMLIFrameElement>('#other-plugin-isolation-probe')
        return child?.contentDocument === null
      })).toBe(true)
      await browser.switchToFrame(otherFrame)
      await expect.poll(() => browser.findElements('css selector', 'button#record'), { timeout: 30_000 }).toHaveLength(1)
    }
    finally {
      await browser.deleteSession()
    }
  })
})
