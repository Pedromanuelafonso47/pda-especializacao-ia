import type { Page } from '@playwright/test'
import { expect, test } from '../fixtures/mock'

/**
 * Checkout slice: a collector confirms a purchase from the cart. A purchase is
 * never duplicated, a refused payment keeps the cart, a lost answer is recovered
 * by resending the same attempt, and a confirmed order shows its receipt.
 */

const DETAIL = '/nfts/nft-001'
const CONFIRM = /Confirm and pay/

async function signIn(page: Page) {
  await page.goto('/login')
  await page.getByLabel('Email').fill('ana@example.test')
  await page.getByLabel('Password').fill('ana-demo-2026')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

async function nftName(page: Page) {
  return ((await page.getByRole('heading', { level: 1 }).textContent()) ?? '').trim()
}

/** Adds one unit of the demo NFT for the signed-in collector. */
async function addToCart(page: Page) {
  await page.goto(DETAIL)
  const name = await nftName(page)
  const saved = page.waitForResponse(
    (response) => response.request().method() === 'POST' && response.url().includes('/cart/items'),
  )
  await page.getByRole('button', { name: 'Add to cart' }).click()
  await saved
  return name
}

async function connectOnCheckout(page: Page) {
  await page.goto('/checkout')
  await page.getByRole('button', { name: 'Connect wallet' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Connected' })).toBeVisible()
}

/** Number of orders the simulated backend holds: a duplicate would show here. */
const countOrders = (page: Page) =>
  page.evaluate(
    () => Object.keys(JSON.parse(localStorage.getItem('nft-mock:db') ?? '{}').orders ?? {}).length,
  )

test.describe('checkout', () => {
  test('a visitor who opens checkout is sent to sign in', async ({ page, mock }) => {
    await mock.open('/checkout')
    await expect(page).toHaveURL(/\/login\?.*redirect=/)
  })

  test('a collector confirms a purchase, sees the receipt, and the cart is emptied', async ({
    page,
    mock,
  }) => {
    await mock.open('/login')
    await signIn(page)
    await addToCart(page)
    await connectOnCheckout(page)

    await page.getByRole('button', { name: CONFIRM }).click()
    await expect(page.getByText('Payment confirmed')).toBeVisible()
    await expect(page.getByText(/Transaction/)).toBeVisible()
    expect(await countOrders(page)).toBe(1)

    await page.goto('/cart')
    await expect(page.getByText('Your cart is empty.')).toBeVisible()
  })

  test('a double tap on confirm creates one order only', async ({ page, mock }) => {
    await mock.open('/login')
    await signIn(page)
    await addToCart(page)
    await connectOnCheckout(page)

    await page.getByRole('button', { name: CONFIRM }).dblclick()
    await expect(page.getByText('Payment confirmed')).toBeVisible()
    expect(await countOrders(page)).toBe(1)
  })

  test('a pending order is recovered after a refresh, without creating another', async ({
    page,
    mock,
  }) => {
    await mock.open('/login')
    await signIn(page)
    await addToCart(page)
    await connectOnCheckout(page)
    await page.getByRole('button', { name: CONFIRM }).click()
    await expect(page).toHaveURL(/\/orders\//)

    await page.reload()
    await expect(page.getByText('Payment confirmed')).toBeVisible()
    expect(await countOrders(page)).toBe(1)
  })

  test('a refused payment is reported and the cart keeps its items', async ({ page, mock }) => {
    await mock.open('/login', 'payment-declined')
    await signIn(page)
    await addToCart(page)
    await connectOnCheckout(page)

    await page.getByRole('button', { name: CONFIRM }).click()
    await expect(page.getByText('The payment was not confirmed.')).toBeVisible()
    await expect(page.getByText('Payment declined by the wallet')).toBeVisible()

    await page.goto('/cart')
    await expect(page.getByRole('list', { name: 'Cart items' })).toBeVisible()
  })

  test('a lost answer is recovered by resending the same attempt: one order only', async ({
    page,
    mock,
  }) => {
    test.setTimeout(60_000)
    await mock.open('/login', 'order-response-lost')
    await signIn(page)
    await addToCart(page)
    await connectOnCheckout(page)

    await page.getByRole('button', { name: CONFIRM }).click()
    await expect(page.getByText('Payment confirmed')).toBeVisible({ timeout: 40_000 })
    expect(await countOrders(page)).toBe(1)
  })

  test('a price change is shown in the total the collector confirms', async ({ page, mock }) => {
    await mock.open('/login')
    await signIn(page)
    await addToCart(page)
    await connectOnCheckout(page)
    await expect(page.getByRole('button', { name: CONFIRM })).toBeEnabled()

    await mock.updateNft('nft-001', [{ id: 'nft-001-standard', price: '9.5' }])
    await expect(page.getByRole('status').filter({ hasText: 'A price changed' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Confirm and pay 9\.5/ })).toBeVisible()
  })

  test('confirmation waits until a wallet is connected on the chosen network', async ({
    page,
    mock,
  }) => {
    await mock.open('/login')
    await signIn(page)
    await addToCart(page)
    await page.goto('/checkout')
    await expect(page.getByRole('button', { name: CONFIRM })).toBeDisabled()
  })
})
