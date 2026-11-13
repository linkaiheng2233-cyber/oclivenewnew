import type { Page } from '@playwright/test'
import { expect, test } from '@playwright/test'
import { gotoApp, unlockWin98 } from './helpers'

async function failNext(page: Page, command: string, once = true) {
  await page.evaluate(({ command, once }) => {
    localStorage.setItem(`oclive.e2e.fail.${command}`, JSON.stringify({ code: 'LLM_ERROR', message: 'service unavailable: test diagnostic; api_key=secret-test-value', once }))
  }, { command, once })
}

for (const entry of ['recent card', 'role sidebar']) {
  test(`restored history resumes and continues its original transcript via ${entry}`, async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('oclive.locale.preference', 'en-US')
      localStorage.setItem('oclive.chat.streamEnabled', 'false')
      localStorage.setItem('oclive.e2e.restoredHistory', '1')
    })
    await page.goto('/')
    const card = page.locator('.role-card').first()
    await expect(card.getByRole('button', { name: 'fixture reply 5' })).toBeVisible()
    if (entry === 'recent card')
      await card.getByRole('button', { name: 'fixture reply 5' }).click()
    else
      await page.locator('.nav-role-title').getByRole('button', { name: 'Mumu', exact: true }).click()
    const messages = page.locator('.workspace-messages')
    await expect(messages).toContainText('fixture reply 0')
    await messages.locator('.virtual-scroller').evaluate(element => element.scrollTo(0, element.scrollHeight))
    await expect(messages).toContainText('fixture reply 5')
    const input = page.locator('#chat-user-message')
    await input.fill('continue restored history')
    await input.press('Enter')
    await expect(messages).toContainText('Echo: continue restored history')
    await expect(page.locator('.nav-conversations button:not(.all-records)')).toHaveCount(1)
    await page.locator('nav').getByRole('button', { name: 'Role library', exact: true }).click()
    await expect(card.getByRole('button', { name: 'Echo: continue restored history' })).toBeVisible()
    await card.getByRole('button', { name: 'Echo: continue restored history' }).click()
    await messages.locator('.virtual-scroller').evaluate(element => element.scrollTo(0, 0))
    await expect(messages).toContainText('fixture reply 0')
    await messages.locator('.virtual-scroller').evaluate(element => element.scrollTo(0, element.scrollHeight))
    await expect(messages).toContainText('Echo: continue restored history')
    await expect(page.locator('.workspace-content .error-notice')).toHaveCount(0)
    await page.screenshot({ path: test.info().outputPath('restored-history-continued.png') })
  })
}

test('library-first startup can recover from a real rendered failure state', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('oclive.locale.preference', 'en-US')
    if (!sessionStorage.getItem('startup-fault-injected')) {
      localStorage.setItem('oclive.e2e.fail.list_roles', JSON.stringify({ code: 'IO_ERROR', message: 'roles directory inaccessible', once: true }))
      sessionStorage.setItem('startup-fault-injected', '1')
    }
  })
  await page.goto('/')
  await expect(page.locator('.workspace-empty [role=alert]')).toBeVisible()
  await page.getByRole('button', { name: /Reload/i }).click()
  await expect(page.locator('.role-card')).toHaveCount(2)
  await expect(page.locator('#chat-user-message')).toHaveCount(0)
})

test('an empty library remains usable with import and model controls', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('oclive.locale.preference', 'en-US')
    localStorage.setItem('oclive.e2e.emptyRoles', '1')
  })
  await page.goto('/')
  await expect(page.locator('.empty-role-icon')).toBeVisible()
  await expect(page.locator('.workspace-empty .pack-bar button')).toHaveCount(2)
  await expect(page.locator('.nav-global').getByRole('button', { name: /Models/i })).toBeEnabled()
})

test('failed send preserves input, shows summary above diagnostics, and recovers by manual retry', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 })
  await gotoApp(page)
  await failNext(page, 'send_message')
  const input = page.locator('#chat-user-message')
  await input.fill('keep these words')
  await page.getByRole('button', { name: 'Send', exact: true }).click()
  await expect(input).toHaveValue('keep these words')
  const notice = page.locator('.toast .error-notice')
  await expect(notice.locator('.error-notice-heading')).toContainText('model could not reply')
  await expect(notice.locator('pre')).not.toBeVisible()
  await notice.getByText('Technical details', { exact: true }).click()
  await expect(notice.locator('pre')).toContainText('LLM_ERROR')
  await expect(notice.locator('pre')).not.toContainText('secret-test-value')
  await page.waitForTimeout(6000)
  await expect(notice).toBeVisible()
  await page.getByRole('button', { name: 'Send', exact: true }).click({ timeout: 2500 })
  await expect(page.locator('.workspace-messages')).toContainText('Echo: keep these words')
})

test('expanded error details leave Send clickable in a narrow Win98 chat', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 600 })
  await gotoApp(page)
  await unlockWin98(page)
  await failNext(page, 'send_message')
  const input = page.locator('#chat-user-message')
  const send = page.getByRole('button', { name: 'Send', exact: true })
  await input.fill('retry in classic mode')
  await send.click()
  const notice = page.locator('.toast .error-notice')
  await notice.getByText('Technical details', { exact: true }).click()
  await expect(notice.locator('pre')).toBeVisible()
  await send.click({ timeout: 2500 })
  await expect(page.locator('.workspace-messages')).toContainText('Echo: retry in classic mode')
})

test('new conversations keep separate records across role changes and continuation', async ({ page }) => {
  await gotoApp(page)
  const input = page.locator('#chat-user-message')
  await input.fill('first transcript')
  await input.press('Enter')
  await expect(page.locator('.workspace-messages')).toContainText('Echo: first transcript')
  await page.locator('.conversation-header').getByRole('button', { name: 'New conversation' }).click()
  await expect(page.locator('.workspace-messages')).not.toContainText('first transcript')
  await input.fill('second transcript')
  await input.press('Enter')
  await expect(page.locator('.workspace-messages')).toContainText('Echo: second transcript')
  await page.locator('.nav-conversations').getByRole('button', { name: 'Echo: first transcript' }).click()
  await expect(page.locator('.workspace-messages')).toContainText('first transcript')
  await expect(page.locator('.workspace-messages')).not.toContainText('second transcript')
  await input.fill('continue the first')
  await input.press('Enter')
  await expect(page.locator('.workspace-messages')).toContainText('Echo: continue the first')
  await page.locator('.nav-role-title').getByRole('button', { name: 'Role Beta', exact: true }).click()
  await expect(page.locator('.workspace-messages')).not.toContainText('first transcript')
})

test('unavailable capability is explained and can be checked again', async ({ page }) => {
  await gotoApp(page)
  await failNext(page, 'get_chat_storage_capabilities', false)
  await page.locator('nav').getByRole('button', { name: 'Role library', exact: true }).click()
  await expect(page.locator('.workspace-content .error-notice')).toContainText('Separate conversations are unavailable')
  await page.evaluate(() => localStorage.removeItem('oclive.e2e.fail.get_chat_storage_capabilities'))
  await page.locator('.workspace-content .error-notice').getByRole('button', { name: 'Reload' }).click()
  await expect(page.locator('.workspace-content .error-notice')).toHaveCount(0)
})

test('completed replies remain successful when a later status refresh fails', async ({ page }) => {
  await gotoApp(page)
  await failNext(page, 'get_role_info')
  await page.locator('#chat-user-message').fill('already delivered')
  await page.locator('#chat-user-message').press('Enter')
  await expect(page.locator('.workspace-messages')).toContainText('Echo: already delivered')
  await expect(page.locator('.toast')).toContainText('Your reply arrived')
  await expect(page.locator('.toast .error-notice')).toHaveAttribute('role', 'status')
  await expect(page.locator('.toast [role=alert]')).toHaveCount(0)
  await expect(page.locator('#chat-user-message')).toHaveValue('')
})

test('narrow screens retain identity, records, models and a usable message composer', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 900 })
  await gotoApp(page)
  await expect(page.locator('#chat-user-message')).toBeVisible()
  await page.locator('.compact-role-controls').click()
  await expect(page.locator('.runtime-role--open')).toBeVisible()
  await expect(page.locator('.runtime-role--open select').first()).toBeVisible()
  await expect(page.locator('.conversation-header').getByRole('button', { name: /records/i })).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  expect(overflow).toBe(false)
})

test('long recent conversation titles do not widen the role navigation or squeeze chat', async ({ page }) => {
  await gotoApp(page)
  const originalWidth = await page.locator('.role-nav').evaluate(element => element.getBoundingClientRect().width)
  await page.locator('#chat-user-message').fill(`layout verification ${'W'.repeat(140)}`)
  await page.locator('#chat-user-message').press('Enter')
  await expect(page.locator('.workspace-messages')).toContainText('Echo: layout verification')
  const width = await page.locator('.role-nav').evaluate(element => element.getBoundingClientRect().width)
  expect(Math.abs(width - originalWidth)).toBeLessThanOrEqual(1)
  expect(await page.locator('#chat-user-message').evaluate(element => element.getBoundingClientRect().width)).toBeGreaterThan(260)
})
