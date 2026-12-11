import type { Page } from '@playwright/test'
import { expect, test } from '../fixtures/mock'

/**
 * Favorites slice: the toggle on the NFT detail screen.
 * Persistence per collector, sign-in requirement for visitors, and optimistic
 * update with rollback when the server refuses the change.
 */

const FAVORITE = 'Favorite'
const DETAIL = '/nfts/nft-001'

/** The server has answered a favorites change: only then is it safe to reload or switch account. */
const favoriteSaved = (page: Page) =>
  page.waitForResponse(
    (response) =>
      response.request().method() !== 'GET' && response.url().includes('/me/favorites/'),
  )

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

test.describe('favorites', () => {
  test('a visitor who taps favorite is sent to sign in and returned to the NFT', async ({
    page,
    mock,
  }) => {
    await mock.open(DETAIL)
    await page.getByRole('button', { name: FAVORITE }).click()
    await expect(page).toHaveURL(/\/login\?.*redirect=/)
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
  })

  test('a collector favorites an NFT, it survives a refresh, and can be removed', async ({
    page,
    mock,
  }) => {
    await mock.open('/login')
    await signIn(page, 'ana@example.test', 'ana-demo-2026')
    await page.goto(DETAIL)

    const favorite = page.getByRole('button', { name: FAVORITE })
    await expect(favorite).toHaveAttribute('aria-pressed', 'false')
    const saved = favoriteSaved(page)
    await favorite.click()
    await expect(favorite).toHaveAttribute('aria-pressed', 'true')
    await saved

    await page.reload()
    await expect(page.getByRole('button', { name: FAVORITE })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await page.getByRole('button', { name: FAVORITE }).click()
    await expect(page.getByRole('button', { name: FAVORITE })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  test('favorites belong to the collector: another account does not see them', async ({
    page,
    mock,
  }) => {
    await mock.open('/login')
    await signIn(page, 'ana@example.test', 'ana-demo-2026')
    await page.goto(DETAIL)
    const saved = favoriteSaved(page)
    await page.getByRole('button', { name: FAVORITE }).click()
    await expect(page.getByRole('button', { name: FAVORITE })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await saved

    await page.getByRole('button', { name: 'Sign out' }).click()
    await signIn(page, 'bruno@example.test', 'bruno-demo-2026')
    await page.goto(DETAIL)
    await expect(page.getByRole('button', { name: FAVORITE })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  test('a refused change rolls the button back and tells the collector', async ({ page, mock }) => {
    await mock.open('/login', 'favorites-unavailable')
    await signIn(page, 'ana@example.test', 'ana-demo-2026')
    await page.goto(DETAIL)

    const favorite = page.getByRole('button', { name: FAVORITE })
    await favorite.click()
    await expect(page.locator('p[role="alert"]')).toHaveText(
      'Could not update favorites. Try again.',
    )
    await expect(page.getByRole('button', { name: FAVORITE })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })
})
