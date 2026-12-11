import { expect, test } from '../fixtures/mock'

/**
 * Identity slice: sign-up, sign-in, sign-out and session expiry, driven
 * through the real forms, the REST contract (MSW) and the session query.
 * Seeded collectors: ana@example.test / ana-demo-2026 (see README).
 */

test.describe('identity', () => {
  test('sign-up validates fields and does not navigate on errors', async ({ page, mock }) => {
    await mock.open('/signup')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByText('Name must have at least 2 characters')).toBeVisible()
    await expect(page.getByText('Enter a valid email')).toBeVisible()
    await expect(page).toHaveURL(/\/signup/)
  })

  test('sign-up reports an email already registered next to the field', async ({ page, mock }) => {
    await mock.open('/signup')
    await page.getByLabel('Name').fill('Ana Duplicada')
    await page.getByLabel('Email').fill('ana@example.test')
    await page.getByLabel('Password').fill('uma-senha-nova-2026')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page.getByText('This email is already registered')).toBeVisible()
    await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true')
  })

  test('a new collector signs up, lands signed in, and stays signed in after refresh', async ({
    page,
    mock,
  }) => {
    await mock.open('/signup')
    await page.getByLabel('Name').fill('Carla Nova')
    await page.getByLabel('Email').fill('carla.nova@example.test')
    await page.getByLabel('Password').fill('carla-demo-2026')
    await page.getByRole('button', { name: 'Create account' }).click()
    await expect(page).not.toHaveURL(/\/signup/)
    await expect(page.getByText('Carla Nova')).toBeVisible()

    await page.reload()
    await expect(page.getByText('Carla Nova')).toBeVisible()
  })

  test('a wrong password shows a single generic error and keeps the visitor on login', async ({
    page,
    mock,
  }) => {
    await mock.open('/login')
    await page.getByLabel('Email').fill('ana@example.test')
    await page.getByLabel('Password').fill('senha-errada')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.locator('p[role="alert"]')).toHaveText('Invalid email or password')
    await expect(page).toHaveURL(/\/login/)
  })

  test('signing in returns the collector to the path they were trying to reach', async ({
    page,
    mock,
  }) => {
    await mock.open('/login?redirect=/profile')
    await page.getByLabel('Email').fill('ana@example.test')
    await page.getByLabel('Password').fill('ana-demo-2026')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL(/\/profile/)
  })

  test('private routes redirect a visitor to login, and sign-out returns them home', async ({
    page,
    mock,
  }) => {
    await mock.open('/profile')
    await expect(page).toHaveURL(/\/login/)

    await page.getByLabel('Email').fill('bruno@example.test')
    await page.getByLabel('Password').fill('bruno-demo-2026')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByText('Bruno Colecionador')).toBeVisible()

    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(page.getByText('Bruno Colecionador')).toHaveCount(0)
    await page.goto('/profile')
    await expect(page).toHaveURL(/\/login/)
  })

  test('an expired session sends the collector to login with the reason shown', async ({
    page,
    mock,
  }) => {
    await mock.open('/login', 'session-expired')
    await page.getByLabel('Email').fill('ana@example.test')
    await page.getByLabel('Password').fill('ana-demo-2026')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByText('Ana Colecionadora')).toBeVisible()

    // The scenario expires sessions after 4 seconds.
    await page.waitForTimeout(5_000)
    await page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Marketplace', exact: true })
      .click()
    await page.goto('/profile')
    await expect(page).toHaveURL(/\/login/)
    await expect(page.getByRole('status', { name: 'Session expired' })).toBeVisible()
  })
})
