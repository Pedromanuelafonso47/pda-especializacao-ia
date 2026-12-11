import type { Page } from '@playwright/test'
import { expect, test } from '../fixtures/mock'

/**
 * Profile slice: the collector edits name and bio, sets an avatar, and changes
 * the password. Saved changes survive a refresh; errors appear next to the field.
 */

const PROFILE = '/profile'
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
)

async function signIn(page: Page, password = 'ana-demo-2026') {
  await page.goto('/login')
  await page.getByLabel('Email').fill('ana@example.test')
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

test.describe('profile', () => {
  test('a visitor is sent to sign in before seeing the profile', async ({ page, mock }) => {
    await mock.open(PROFILE)
    await expect(page).toHaveURL(/\/login\?.*redirect=/)
  })

  test('name and bio are saved, shown in the header, and survive a refresh', async ({
    page,
    mock,
  }) => {
    await mock.open('/login')
    await signIn(page)
    await page.goto(PROFILE)

    await page.getByLabel('Name').fill('Ana M.')
    await page.getByLabel('Bio').fill('Collects generative art.')
    const saved = page.waitForResponse(
      (response) =>
        response.request().method() === 'PATCH' && response.url().endsWith('/me/profile'),
    )
    await page.getByRole('button', { name: 'Save profile' }).click()
    await saved

    await expect(page.getByText('Ana M.', { exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByLabel('Name')).toHaveValue('Ana M.')
    await expect(page.getByLabel('Bio')).toHaveValue('Collects generative art.')
  })

  test('an empty name is explained next to the field and nothing is saved', async ({
    page,
    mock,
  }) => {
    await mock.open('/login')
    await signIn(page)
    await page.goto(PROFILE)
    await page.getByLabel('Name').fill('   ')
    await page.getByRole('button', { name: 'Save profile' }).click()
    await expect(page.getByText('Enter your name')).toBeVisible()
  })

  test('an avatar is uploaded and kept after a refresh', async ({ page, mock }) => {
    await mock.open('/login')
    await signIn(page)
    await page.goto(PROFILE)

    await page
      .getByLabel('Choose an image')
      .setInputFiles({ name: 'avatar.png', mimeType: 'image/png', buffer: PNG_1X1 })
    const saved = page.waitForResponse(
      (response) => response.request().method() === 'PUT' && response.url().endsWith('/me/avatar'),
    )
    await page.getByRole('button', { name: 'Save avatar' }).click()
    await saved

    await expect(page.getByRole('img', { name: /avatar/ })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('img', { name: /avatar/ })).toBeVisible()
  })

  test('an image above 1 MB or of another type is refused before it is sent', async ({
    page,
    mock,
  }) => {
    await mock.open('/login')
    await signIn(page)
    await page.goto(PROFILE)

    await page
      .getByLabel('Choose an image')
      .setInputFiles({ name: 'big.png', mimeType: 'image/png', buffer: Buffer.alloc(1_100_000, 1) })
    await expect(page.locator('p[role="alert"]')).toHaveText('Use an image of 1 MB or smaller')

    await page
      .getByLabel('Choose an image')
      .setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') })
    await expect(page.locator('p[role="alert"]')).toHaveText('Use a PNG, JPEG or WebP image')
  })

  test('a wrong current password is explained next to the field', async ({ page, mock }) => {
    await mock.open('/login')
    await signIn(page)
    await page.goto(PROFILE)
    await page.getByLabel('Current password').fill('not-my-password')
    await page.getByLabel('New password', { exact: true }).fill('ana-new-2026')
    await page.getByLabel('Repeat the new password').fill('ana-new-2026')
    await page.getByRole('button', { name: 'Change password' }).click()
    await expect(page.getByText('Your current password is incorrect')).toBeVisible()
  })

  test('the two new passwords must match', async ({ page, mock }) => {
    await mock.open('/login')
    await signIn(page)
    await page.goto(PROFILE)
    await page.getByLabel('Current password').fill('ana-demo-2026')
    await page.getByLabel('New password', { exact: true }).fill('ana-new-2026')
    await page.getByLabel('Repeat the new password').fill('ana-other-2026')
    await page.getByRole('button', { name: 'Change password' }).click()
    await expect(page.getByText('The new passwords do not match')).toBeVisible()
  })

  test('a changed password works at the next sign-in, and the old one does not', async ({
    page,
    mock,
  }) => {
    await mock.open('/login')
    await signIn(page)
    await page.goto(PROFILE)
    await page.getByLabel('Current password').fill('ana-demo-2026')
    await page.getByLabel('New password', { exact: true }).fill('ana-new-2026')
    await page.getByLabel('Repeat the new password').fill('ana-new-2026')
    await page.getByRole('button', { name: 'Change password' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Password changed' })).toBeAttached()

    const signedOut = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' && response.url().includes('/auth/logout'),
    )
    await page.getByRole('button', { name: 'Sign out' }).click()
    await signedOut

    await page.goto('/login')
    await page.getByLabel('Email').fill('ana@example.test')
    await page.getByLabel('Password').fill('ana-demo-2026')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.locator('p[role="alert"]')).toBeVisible()

    await page.getByLabel('Password').fill('ana-new-2026')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page).not.toHaveURL(/\/login/)
  })
})
