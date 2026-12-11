import type { Page } from '@playwright/test'
import { expect, test } from '../fixtures/mock'

/**
 * Wallets slice: a collector registers a primary and a secondary wallet, edits
 * them, and connects or disconnects them. Validation and the refused connection
 * are shown next to the control that failed.
 */

const WALLETS = '/wallets'
const NEW_ADDRESS = '0x5b1e8d2c7f4a9e3b6d0c1f8a2e5b7d9c3a4f6e1b'
const ALERT = 'p[role="alert"]'

async function signIn(page: Page) {
  await page.goto('/login')
  await page.getByLabel('Email').fill('ana@example.test')
  await page.getByLabel('Password').fill('ana-demo-2026')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

test.describe('wallets', () => {
  test('a visitor is sent to sign in before seeing wallets', async ({ page, mock }) => {
    await mock.open(WALLETS)
    await expect(page).toHaveURL(/\/login\?.*redirect=/)
  })

  test('a collector adds a secondary wallet, and it survives a refresh', async ({ page, mock }) => {
    await mock.open('/login')
    await signIn(page)
    await page.goto(WALLETS)
    await expect(page.getByRole('region', { name: 'Main wallet' })).toBeVisible()

    await page.getByRole('button', { name: 'Add wallet' }).click()
    await page.getByLabel('Name').fill('Hardware')
    await page.getByLabel('Address').fill(NEW_ADDRESS)
    await page.locator('#new-network').selectOption('polygon')
    await page.locator('#new-role').selectOption('secondary')
    const saved = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' && response.url().endsWith('/me/wallets'),
    )
    await page.getByRole('button', { name: 'Add wallet' }).last().click()
    await saved

    await expect(page.getByRole('region', { name: 'Hardware' })).toContainText(
      'secondary · polygon',
    )
    await page.reload()
    await expect(page.getByRole('region', { name: 'Hardware' })).toBeVisible()
  })

  test('an invalid address and a repeated address are explained next to the field', async ({
    page,
    mock,
  }) => {
    await mock.open('/login')
    await signIn(page)
    await page.goto(WALLETS)

    await page.getByRole('button', { name: 'Add wallet' }).click()
    await page.getByLabel('Name').fill('Broken')
    await page.getByLabel('Address').fill('not-an-address')
    await page.getByRole('button', { name: 'Add wallet' }).last().click()
    await expect(page.getByText('Enter a 0x address with 40 hexadecimal characters')).toBeVisible()

    await page.getByLabel('Address').fill('0x7a3f9c1e5b2d4a6f8e0c1b3d5f7a9e2c4b6d8f0a')
    await page.getByRole('button', { name: 'Add wallet' }).last().click()
    await expect(page.getByText('This address is already in your wallets')).toBeVisible()
  })

  test('a wallet connects on its network and disconnects again', async ({ page, mock }) => {
    await mock.open('/login')
    await signIn(page)
    await page.goto(WALLETS)
    const card = page.getByRole('region', { name: 'Main wallet' })

    await expect(card.getByRole('status')).toHaveText('Not connected')
    await card.getByRole('button', { name: 'Connect' }).click()
    await expect(card.getByRole('status')).toHaveText('Connected')

    await page.reload()
    await expect(page.getByRole('region', { name: 'Main wallet' }).getByRole('status')).toHaveText(
      'Connected',
    )

    await page
      .getByRole('region', { name: 'Main wallet' })
      .getByRole('button', { name: 'Disconnect' })
      .click()
    await expect(page.getByRole('region', { name: 'Main wallet' }).getByRole('status')).toHaveText(
      'Not connected',
    )
  })

  test('connecting on the wrong network is refused with a hint', async ({ page, mock }) => {
    await mock.open('/login')
    await signIn(page)
    await page.goto(WALLETS)
    const card = page.getByRole('region', { name: 'Main wallet' })
    await card.getByLabel('Network').selectOption('base')
    await card.getByRole('button', { name: 'Connect' }).click()
    await expect(page.locator(ALERT)).toHaveText(
      'The wallet is on another network. Choose its network.',
    )
  })

  test('a wallet that refuses the connection is reported, and registration still works', async ({
    page,
    mock,
  }) => {
    await mock.open('/login', 'wallet-rejects')
    await signIn(page)
    await page.goto(WALLETS)
    const card = page.getByRole('region', { name: 'Main wallet' })

    await card.getByRole('button', { name: 'Connect' }).click()
    await expect(page.locator(ALERT)).toHaveText('The wallet refused the connection. Try again.')
    await expect(card.getByRole('status')).toHaveText('Not connected')

    await card.getByRole('button', { name: 'Edit' }).click()
    await page.getByLabel('Name').fill('Main renamed')
    await page.getByRole('button', { name: 'Save wallet' }).click()
    await expect(page.getByRole('region', { name: 'Main renamed' })).toBeVisible()
  })
})
