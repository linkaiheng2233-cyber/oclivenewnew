import { expect, test } from '@playwright/test'
import { gotoApp } from './helpers'

test('resizing the conversation preserves the draft and frees the reading area', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 })
  await gotoApp(page)
  const input = page.locator('#chat-user-message')
  const toggle = page.locator('.compact-role-controls')
  const profile = page.locator('#runtime-profile')
  await input.fill('Draft before resize')
  for (const [width, height] of [[800, 600], [640, 480], [430, 600], [1024, 620], [1440, 900]]) {
    await page.setViewportSize({ width, height })
    await expect(input).toHaveValue('Draft before resize')
    await expect(input).toBeInViewport({ ratio: 1 })
    await expect.poll(() => page.locator('.workspace-messages').evaluate(el => el.clientHeight)).toBeGreaterThan(110)
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    if (width <= 950) {
      await expect(profile).toBeHidden()
      await toggle.click()
      await expect(profile).toBeInViewport()
      await page.keyboard.press('Escape')
      await expect(profile).toBeHidden()
      await expect(toggle).toBeFocused()
    }
    else {
      await expect(toggle).toBeHidden()
      await expect(profile).toBeVisible()
    }
  }
  await page.setViewportSize({ width: 800, height: 600 })
  await toggle.click()
  await page.setViewportSize({ width: 1200, height: 760 })
  await expect(page.locator('.role-curtain')).toHaveCount(0)
  await expect(profile).toBeVisible()
  await expect(input).toHaveValue('Draft before resize')
})

test('role section heading stays outside a scrolled list on a short desktop', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 600 })
  await gotoApp(page)
  const list = page.locator('.nav-role-list')
  const label = page.locator('.nav-label')
  const before = await label.boundingBox()
  await list.evaluate((el) => {
    el.style.maxHeight = '102px'
    el.scrollTop = 21
  })
  expect(await list.evaluate(el => el.scrollTop)).toBeGreaterThan(0)
  await expect(label).toBeInViewport({ ratio: 1 })
  expect(await label.boundingBox()).toEqual(before)
  expect(await label.evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(
    await list.evaluate(el => el.getBoundingClientRect().top),
  )
})

test('long fallback details appear once and leave the next send reachable at 640x480', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 480 })
  await gotoApp(page)
  await page.evaluate(() => {
    localStorage.setItem('oclive.e2e.fallbackOnce', JSON.stringify({
      code: 'LLM_ERROR',
      message: `llama-server retry cooldown is active (previous failure: runtime pack not installed). ${'network detail '.repeat(80)} Ollama fallback unavailable on 11435`,
    }))
  })
  const input = page.locator('#chat-user-message')
  const send = page.getByRole('button', { name: 'Send', exact: true })
  await input.fill('test offline')
  await send.click()
  const notice = page.locator('.toast .error-notice')
  await expect(notice).toHaveCount(1)
  await expect(notice.locator('.error-notice-heading')).toBeInViewport({ ratio: 1 })
  await expect(notice.locator('summary')).toBeInViewport({ ratio: 1 })
  await notice.getByText('Technical details', { exact: true }).click()
  await expect(notice.locator('pre')).toContainText('11435')
  await expect(notice.locator('pre')).toBeInViewport()
  expect((await notice.locator('pre').textContent())?.match(/retry cooldown/g)).toHaveLength(1)
  await input.fill('after recovery')
  await send.click({ timeout: 2500 })
  await expect(page.locator('.workspace-messages')).toContainText('Echo: after recovery')
  await expect(notice).toHaveCount(0)
})

test('model form scrolls above its actions even with little vertical room', async ({ page }) => {
  await gotoApp(page)
  await page.locator('.nav-global').getByRole('button', { name: /Models/i }).click()
  const panel = page.locator('.mm-dialog')
  const form = panel.locator('.mm-root')
  const footer = panel.locator('.mm-footer')
  for (const [width, height] of [[800, 600], [640, 480], [430, 600]]) {
    await page.setViewportSize({ width, height })
    await expect(footer).toBeInViewport({ ratio: 1 })
    await form.evaluate(el => el.scrollTop = el.scrollHeight)
    const bottom = await form.evaluate(el => el.getBoundingClientRect().bottom)
    const top = await footer.evaluate(el => el.getBoundingClientRect().top)
    expect(bottom).toBeLessThanOrEqual(top + 1)
    await footer.getByRole('button', { name: 'Save & apply' }).click({ trial: true })
  }
})

test.describe('fallback reply in a small workspace', () => {
  test.use({ viewport: { width: 640, height: 480 }, deviceScaleFactor: 1.5 })

  test('restoring text keeps the failed turn, protects drafts and waits for Send', async ({ page }) => {
    await gotoApp(page)
    await page.evaluate(() => localStorage.setItem('oclive.e2e.fallbackOnce', JSON.stringify({
      code: 'LLM_ERROR',
      message: 'retry cooldown is active (previous failure: missing runtime), Ollama unavailable on 11434',
    })))
    const input = page.locator('#chat-user-message')
    const send = page.getByRole('button', { name: 'Send', exact: true })
    const thread = page.locator('.workspace-messages')
    const restore = thread.locator('.fallback-hint button')
    const original = 'My original question'
    await input.fill(original)
    await send.click()
    await expect(restore).toHaveText('Restore text')
    await expect(restore).toBeInViewport({ ratio: 1 })
    await expect(input).toHaveValue('')
    await page.locator('.toast summary').click()
    await expect(restore).toBeInViewport({ ratio: 1 })
    await input.fill('New draft')
    await expect(restore).toBeDisabled()
    await expect(input).toHaveValue('New draft')
    await input.clear()
    await restore.click()
    await expect(input).toHaveValue(original)
    await expect(input).toBeFocused()
    await expect(thread.locator('.row.user')).toHaveCount(1)
    await expect(thread.locator('.row.assistant')).toHaveCount(1)
    await expect(page.locator('.toast .error-notice')).toHaveCount(1)
    await input.fill('Edited question')
    await page.evaluate(() => localStorage.setItem('oclive.e2e.holdSend', '1'))
    await send.click()
    await expect(page.locator('.stop-button')).toBeVisible()
    await expect(restore).toBeDisabled()
    await page.evaluate(() => {
      localStorage.removeItem('oclive.e2e.holdSend')
      window.dispatchEvent(new Event('oclive:e2e:release-send'))
    })
    await expect(thread).toContainText('Echo: Edited question')
    await expect(thread.locator('.row.user')).toHaveCount(2)
    await expect(thread.locator('.fallback-hint')).toHaveCount(1)
    await expect(page.locator('.toast .error-notice')).toHaveCount(0)
    await restore.click()
    await expect(input).toHaveValue(original)
    await page.getByRole('button', { name: 'New conversation', exact: true }).click()
    await expect(restore).toHaveCount(0)
    await expect(input).toHaveValue('')
    await page.locator('nav').getByRole('button', { name: 'Role library', exact: true }).click()
    await page.locator('.role-card').first().getByRole('button', { name: 'Echo: Edited question' }).click()
    await expect(restore).toHaveCount(1)
    await input.clear()
    await restore.click()
    await expect(input).toHaveValue(original)
  })
})
