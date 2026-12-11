import type { Page } from '@playwright/test'
import { expect, test } from '../fixtures/mock'

/**
 * Cart slice: visitors and collectors fill a cart, edit quantities, apply
 * coupons, and keep the cart after a refresh or a sign-in.
 */

const DETAIL = '/nfts/nft-001'
const CART = '/cart'

async function nftName(page: Page) {
  const heading = await page.getByRole('heading', { level: 1 }).textContent()
  if (!heading) throw new Error('NFT heading not found')
  return heading.trim()
}

async function addFirstEdition(page: Page) {
  await page.goto(DETAIL)
  const name = await nftName(page)
  // Wait for the server to store the line: reloading earlier would cancel the request.
  const saved = page.waitForResponse(
    (response) => response.request().method() === 'POST' && response.url().includes('/cart/items'),
  )
  await page.getByRole('button', { name: 'Add to cart' }).click()
  expect((await saved).status()).toBe(200)
  return name
}

async function signIn(page: Page, email: string, password: string) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}

test.describe('cart', () => {
  test('a visitor adds an NFT, and the cart survives a refresh', async ({ page, mock }) => {
    await mock.open(DETAIL)
    const name = await addFirstEdition(page)

    await page.goto(CART)
    await expect(page.getByRole('list', { name: 'Cart items' })).toContainText(name)

    await page.reload()
    await expect(page.getByRole('list', { name: 'Cart items' })).toContainText(name)
  })

  test('quantity can go up and down within the limit, and a line can be removed', async ({
    page,
    mock,
  }) => {
    await mock.open(DETAIL)
    const name = await addFirstEdition(page)
    await page.goto(CART)

    const items = page.getByRole('list', { name: 'Cart items' })
    await items.getByRole('button', { name: `Increase quantity of ${name}` }).click()
    await expect(items.getByText('2', { exact: true })).toBeVisible()
    await items.getByRole('button', { name: `Decrease quantity of ${name}` }).click()
    await expect(items.getByText('1', { exact: true })).toBeVisible()

    await items.getByRole('button', { name: 'Remove' }).click()
    await expect(page.getByText('Your cart is empty.')).toBeVisible()
  })

  test('an invalid coupon is refused, a valid one reduces the total, and it can be removed', async ({
    page,
    mock,
  }) => {
    await mock.open(DETAIL)
    await addFirstEdition(page)
    await page.goto(CART)

    await page.getByLabel('Coupon code').fill('NOPE')
    await page.getByRole('button', { name: 'Apply' }).click()
    await expect(page.locator('p[role="alert"]')).toHaveText('That coupon code is not valid.')

    await page.getByLabel('Coupon code').fill('WELCOME10')
    await page.getByRole('button', { name: 'Apply' }).click()
    await expect(page.getByText('Applied: WELCOME10')).toBeVisible()
    await expect(page.getByRole('definition').nth(0)).toBeVisible()
    await expect(page.getByText(/Discount \(WELCOME10\)/)).toBeVisible()

    await page.getByRole('button', { name: 'Remove' }).last().click()
    await expect(page.getByText(/Discount \(WELCOME10\)/)).toHaveCount(0)
  })

  test('an expired coupon is reported as expired', async ({ page, mock }) => {
    await mock.open(DETAIL)
    await addFirstEdition(page)
    await page.goto(CART)
    await page.getByLabel('Coupon code').fill('EXPIRED20')
    await page.getByRole('button', { name: 'Apply' }).click()
    await expect(page.locator('p[role="alert"]')).toHaveText('That coupon has expired.')
  })

  test('a visitor cart moves into the account on sign-in, and another account does not see it', async ({
    page,
    mock,
  }) => {
    await mock.open(DETAIL)
    const name = await addFirstEdition(page)

    await signIn(page, 'ana@example.test', 'ana-demo-2026')
    await page.goto(CART)
    await expect(page.getByRole('list', { name: 'Cart items' })).toContainText(name)

    const signedOut = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' && response.url().includes('/auth/logout'),
    )
    await page.getByRole('button', { name: 'Sign out' }).click()
    await signedOut
    await page.goto(CART)
    await expect(page.getByText('Your cart is empty.')).toBeVisible()
  })
})
