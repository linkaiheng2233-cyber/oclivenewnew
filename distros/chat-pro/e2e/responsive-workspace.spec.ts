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
