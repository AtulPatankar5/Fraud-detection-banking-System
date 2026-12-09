import { lazy } from 'react'
import { createBrowserRouter, Navigate } from 'react-router-dom'

import { ROUTES } from '@/app/config/constants'
import { RouteSuspense } from '@/app/router/RouteSuspense'
import {
  GuestOnlyRoute,
  ProtectedRoute,
} from '@/features/auth/components/ProtectedRoute'
import { NotFoundPage } from '@/features/common/pages/NotFoundPage'
import { RouteErrorPage } from '@/features/common/pages/RouteErrorPage'
import { UnauthorizedPage } from '@/features/common/pages/UnauthorizedPage'

const LoginPage = lazy(() =>
  import('@/features/auth/pages/LoginPage').then((m) => ({
    default: m.LoginPage,
  })),
)
const RegisterPage = lazy(() =>
  import('@/features/auth/pages/RegisterPage').then((m) => ({
    default: m.RegisterPage,
  })),
)

// Customer Portal pages
const CustomerDashboardPage = lazy(() =>
  import('@/features/customer/pages/CustomerDashboardPage').then((m) => ({
    default: m.CustomerDashboardPage,
  })),
)
const CustomerAccountsPage = lazy(() =>
  import('@/features/customer/pages/CustomerAccountsPage').then((m) => ({
    default: m.CustomerAccountsPage,
  })),
)
const CustomerTransferPage = lazy(() =>
  import('@/features/customer/pages/CustomerTransferPage').then((m) => ({
    default: m.CustomerTransferPage,
  })),
)
const CustomerTransactionsPage = lazy(() =>
  import('@/features/customer/pages/CustomerTransactionsPage').then((m) => ({
    default: m.CustomerTransactionsPage,
  })),
)
const CustomerNotificationsPage = lazy(() =>
  import('@/features/customer/pages/CustomerNotificationsPage').then((m) => ({
    default: m.CustomerNotificationsPage,
  })),
)
const CustomerProfilePage = lazy(() =>
  import('@/features/customer/pages/CustomerProfilePage').then((m) => ({
    default: m.CustomerProfilePage,
  })),
)
const CustomerSecurityPage = lazy(() =>
  import('@/features/customer/pages/CustomerSecurityPage').then((m) => ({
    default: m.CustomerSecurityPage,
  })),
)

// Admin Portal pages
const AdminDashboardPage = lazy(() =>
  import('@/features/admin/pages/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  })),
)
const AdminFraudMonitoringPage = lazy(() =>
  import('@/features/admin/pages/AdminFraudMonitoringPage').then((m) => ({
    default: m.AdminFraudMonitoringPage,
  })),
)
const AdminFraudDetailPage = lazy(() =>
  import('@/features/admin/pages/AdminFraudDetailPage').then((m) => ({
    default: m.AdminFraudDetailPage,
  })),
)
const AdminTransactionsPage = lazy(() =>
  import('@/features/admin/pages/AdminTransactionsPage').then((m) => ({
    default: m.AdminTransactionsPage,
  })),
)
const AdminCustomersPage = lazy(() =>
  import('@/features/admin/pages/AdminCustomersPage').then((m) => ({
    default: m.AdminCustomersPage,
  })),
)
const AdminAccountsPage = lazy(() =>
  import('@/features/admin/pages/AdminAccountsPage').then((m) => ({
    default: m.AdminAccountsPage,
  })),
)
const AdminPaymentsPage = lazy(() =>
  import('@/features/admin/pages/AdminPaymentsPage').then((m) => ({
    default: m.AdminPaymentsPage,
  })),
)
const AdminNotificationsPage = lazy(() =>
  import('@/features/admin/pages/AdminNotificationsPage').then((m) => ({
    default: m.AdminNotificationsPage,
  })),
)
const AdminAuditLogsPage = lazy(() =>
  import('@/features/admin/pages/AdminAuditLogsPage').then((m) => ({
    default: m.AdminAuditLogsPage,
  })),
)
const AdminReportsPage = lazy(() =>
  import('@/features/admin/pages/AdminReportsPage').then((m) => ({
    default: m.AdminReportsPage,
  })),
)
const AdminSettingsPage = lazy(() =>
  import('@/features/admin/pages/AdminSettingsPage').then((m) => ({
    default: m.AdminSettingsPage,
  })),
)

export const router = createBrowserRouter([
  {
    path: ROUTES.ROOT,
    element: <Navigate to={ROUTES.LOGIN} replace />,
    errorElement: <RouteErrorPage />,
  },
  {
    element: <GuestOnlyRoute />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        path: ROUTES.LOGIN,
        element: (
          <RouteSuspense>
            <LoginPage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.REGISTER,
        element: (
          <RouteSuspense>
            <RegisterPage />
          </RouteSuspense>
        ),
      },
    ],
  },
  {
    path: ROUTES.UNAUTHORIZED,
    element: <UnauthorizedPage />,
  },

  // Customer Portal (USER role)
  {
    element: <ProtectedRoute allowedRoles={['USER']} />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        path: ROUTES.USER_DASHBOARD,
        element: (
          <RouteSuspense>
            <CustomerDashboardPage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.USER_ACCOUNTS,
        element: (
          <RouteSuspense>
            <CustomerAccountsPage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.USER_TRANSFER,
        element: (
          <RouteSuspense>
            <CustomerTransferPage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.USER_TRANSACTIONS,
        element: (
          <RouteSuspense>
            <CustomerTransactionsPage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.USER_NOTIFICATIONS,
        element: (
          <RouteSuspense>
            <CustomerNotificationsPage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.USER_PROFILE,
        element: (
          <RouteSuspense>
            <CustomerProfilePage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.USER_SECURITY,
        element: (
          <RouteSuspense>
            <CustomerSecurityPage />
          </RouteSuspense>
        ),
      },
    ],
  },

  // Admin Portal (ADMIN role)
  {
    element: <ProtectedRoute allowedRoles={['ADMIN']} />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        path: ROUTES.ADMIN_DASHBOARD,
        element: (
          <RouteSuspense>
            <AdminDashboardPage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.ADMIN_FRAUD,
        element: (
          <RouteSuspense>
            <AdminFraudMonitoringPage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.ADMIN_FRAUD_DETAIL,
        element: (
          <RouteSuspense>
            <AdminFraudDetailPage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.ADMIN_TRANSACTIONS,
        element: (
          <RouteSuspense>
            <AdminTransactionsPage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.ADMIN_CUSTOMERS,
        element: (
          <RouteSuspense>
            <AdminCustomersPage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.ADMIN_ACCOUNTS,
        element: (
          <RouteSuspense>
            <AdminAccountsPage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.ADMIN_PAYMENTS,
        element: (
          <RouteSuspense>
            <AdminPaymentsPage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.ADMIN_NOTIFICATIONS,
        element: (
          <RouteSuspense>
            <AdminNotificationsPage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.ADMIN_AUDIT_LOGS,
        element: (
          <RouteSuspense>
            <AdminAuditLogsPage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.ADMIN_REPORTS,
        element: (
          <RouteSuspense>
            <AdminReportsPage />
          </RouteSuspense>
        ),
      },
      {
        path: ROUTES.ADMIN_SETTINGS,
        element: (
          <RouteSuspense>
            <AdminSettingsPage />
          </RouteSuspense>
        ),
      },
    ],
  },

  {
    path: '*',
    element: <NotFoundPage />,
  },
])
