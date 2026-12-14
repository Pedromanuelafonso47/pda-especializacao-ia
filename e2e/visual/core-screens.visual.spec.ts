import type { Page } from '@playwright/test'
import { expect, test } from '../fixtures/mock'

/**
 * Visual regression with deterministic data (default scenario = fixed seed).
 */

async function settle(page: Page) {
  // Full-page screenshots include below-the-fold cards: load lazy images now.
  await page.evaluate(async () => {
    document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((image) => {
      image.loading = 'eager'
    })
    await document.fonts.ready
  })
  await page.waitForFunction(() => Array.from(document.images).every((image) => image.complete))
}

const dynamicParts = (page: Page) => [
  page.getByTestId('realtime-status'),
  page.getByRole('button', { name: 'Mocks' }),
]

test('home', async ({ page, mock }) => {
  await mock.open('/')
  await expect(page.getByTestId('catalog-grid').getByTestId('nft-card')).toHaveCount(12)
  await settle(page)
  await expect(page).toHaveScreenshot('home.png', { fullPage: true, mask: dynamicParts(page) })
})

test('nft detail', async ({ page, mock }) => {
  await mock.open('/nfts/nft-003')
  await expect(page.getByTestId('nft-detail')).toBeVisible()
  await settle(page)
  await expect(page).toHaveScreenshot('nft-detail.png', {
    fullPage: true,
    mask: dynamicParts(page),
  })
})

test('cart', async ({ page, mock }) => {
  await mock.open('/nfts/nft-003')
  await expect(page.getByTestId('nft-detail')).toBeVisible()
  const saved = page.waitForResponse(
    (response) => response.request().method() === 'POST' && response.url().includes('/cart/items'),
  )
  await page.getByRole('button', { name: 'Add to cart' }).click()
  await saved
  await page.goto('/cart')
  await expect(page.getByRole('list', { name: 'Cart items' })).toBeVisible()
  await settle(page)
  await expect(page).toHaveScreenshot('cart.png', { fullPage: true, mask: dynamicParts(page) })
})

test('checkout', async ({ page, mock }) => {
  await mock.open('/login')
  await page.getByLabel('Email').fill('ana@example.test')
  await page.getByLabel('Password').fill('ana-demo-2026')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).not.toHaveURL(/\/login/)
  await page.goto('/nfts/nft-003')
  const saved = page.waitForResponse(
    (response) => response.request().method() === 'POST' && response.url().includes('/cart/items'),
  )
  await page.getByRole('button', { name: 'Add to cart' }).click()
  await saved
  await page.goto('/checkout')
  await expect(page.getByRole('button', { name: 'Connect wallet' })).toBeVisible()
  await settle(page)
  await expect(page).toHaveScreenshot('checkout.png', {
    fullPage: true,
    mask: dynamicParts(page),
  })
})
