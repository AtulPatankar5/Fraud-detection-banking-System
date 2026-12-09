import { expect, test } from '@playwright/test'

test.describe('Authentication and Route Protection E2E', () => {
  test('renders split-screen login page and validates empty submission', async ({
    page,
  }) => {
    await page.goto('/login')
    await expect(
      page.getByRole('heading', { name: /sign in to your account/i }),
    ).toBeVisible()

    await page.getByRole('button', { name: /sign in/i }).click()
    await expect(page.getByText('Email is required.')).toBeVisible()
    await expect(page.getByText('Password is required.')).toBeVisible()
  })

  test('redirects unauthenticated requests on admin and customer routes to /login', async ({
    page,
  }) => {
    await page.goto('/admin/dashboard')
    await expect(page).toHaveURL(/\/login$/)

    await page.goto('/user/dashboard')
    await expect(page).toHaveURL(/\/login$/)
  })

  test('renders 404 page on unknown routes', async ({ page }) => {
    await page.goto('/does-not-exist')
    await expect(page.getByText('Page not found')).toBeVisible()
  })
})
