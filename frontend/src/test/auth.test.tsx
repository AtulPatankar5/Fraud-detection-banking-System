import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ROUTES } from '@/app/config/constants'
import { LoginForm } from '@/features/auth/components/LoginForm'
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute'
import { UnauthorizedPage } from '@/features/common/pages/UnauthorizedPage'
import { authApi } from '@/services/api'
import { useAuthStore } from '@/store'

function renderWithRouter(ui: React.ReactNode, initialPath = '/login') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialPath]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Authentication, Store, and Role-Based Routing', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession()
    vi.restoreAllMocks()
  })

  it('validates login email and password fields', async () => {
    const user = userEvent.setup()
    renderWithRouter(<LoginForm />)

    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByText('Email is required.')).toBeInTheDocument()
    expect(screen.getByText('Password is required.')).toBeInTheDocument()
  })

  it('authenticates via authApi.login, persists state, and redirects ADMIN to /admin/dashboard', async () => {
    const user = userEvent.setup()
    const loginSpy = vi.spyOn(authApi, 'login').mockResolvedValue({
      accessToken: 'header.payload.sig',
      refreshToken: 'refresh-123',
      tokenType: 'Bearer',
      expiresIn: 900,
      userId: 1,
      fullName: 'Avery Admin',
      email: 'admin@aegis.bank',
      role: 'ADMIN',
    })

    renderWithRouter(
      <Routes>
        <Route path={ROUTES.LOGIN} element={<LoginForm />} />
        <Route
          path={ROUTES.ADMIN_DASHBOARD}
          element={<div>Admin Portal Home</div>}
        />
      </Routes>,
      ROUTES.LOGIN,
    )

    await user.type(screen.getByLabelText(/email address/i), 'admin@aegis.bank')
    await user.type(screen.getByLabelText(/^password$/i), 'SecretPass123!')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalledWith({
        email: 'admin@aegis.bank',
        password: 'SecretPass123!',
      })
      expect(screen.getByText('Admin Portal Home')).toBeInTheDocument()
    })

    const state = useAuthStore.getState()
    expect(state.isAuthenticated).toBe(true)
    expect(state.user?.role).toBe('ADMIN')
    expect(state.accessToken).toBe('header.payload.sig')
  })

  it('redirects unauthenticated users away from protected routes to /login', () => {
    renderWithRouter(
      <Routes>
        <Route element={<ProtectedRoute allowedRoles={['USER']} />}>
          <Route path={ROUTES.USER_DASHBOARD} element={<div>Customer Home</div>} />
        </Route>
        <Route path={ROUTES.LOGIN} element={<div>Login Screen</div>} />
      </Routes>,
      ROUTES.USER_DASHBOARD,
    )

    expect(screen.getByText('Login Screen')).toBeInTheDocument()
  })

  it('blocks USER role from accessing /admin/dashboard and shows /unauthorized', () => {
    useAuthStore.getState().setLoginSession(
      {
        accessToken: 'token-user',
        refreshToken: 'refresh-user',
        tokenType: 'Bearer',
        expiresIn: 900,
        userId: 42,
        fullName: 'Casey Customer',
        email: 'casey@example.com',
        role: 'USER',
      },
      false,
    )

    renderWithRouter(
      <Routes>
        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
          <Route path={ROUTES.ADMIN_DASHBOARD} element={<div>Admin Secret</div>} />
        </Route>
        <Route path={ROUTES.UNAUTHORIZED} element={<UnauthorizedPage />} />
      </Routes>,
      ROUTES.ADMIN_DASHBOARD,
    )

    expect(screen.queryByText('Admin Secret')).not.toBeInTheDocument()
    expect(screen.getByText('Access restricted')).toBeInTheDocument()
  })

  it('blocks ADMIN role from accessing /user/dashboard and shows /unauthorized', () => {
    useAuthStore.getState().setLoginSession(
      {
        accessToken: 'token-admin',
        refreshToken: 'refresh-admin',
        tokenType: 'Bearer',
        expiresIn: 900,
        userId: 1,
        fullName: 'Avery Admin',
        email: 'admin@aegis.bank',
        role: 'ADMIN',
      },
      false,
    )

    renderWithRouter(
      <Routes>
        <Route element={<ProtectedRoute allowedRoles={['USER']} />}>
          <Route path={ROUTES.USER_DASHBOARD} element={<div>User Home</div>} />
        </Route>
        <Route path={ROUTES.UNAUTHORIZED} element={<UnauthorizedPage />} />
      </Routes>,
      ROUTES.USER_DASHBOARD,
    )

    expect(screen.queryByText('User Home')).not.toBeInTheDocument()
    expect(screen.getByText('Access restricted')).toBeInTheDocument()
  })
})
