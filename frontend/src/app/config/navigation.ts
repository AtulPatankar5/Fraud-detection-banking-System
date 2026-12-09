import {
  Activity,
  ArrowLeftRight,
  Bell,
  FileBarChart2,
  FileText,
  Home,
  Landmark,
  LayoutDashboard,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  User,
  Users,
  Wallet,
  CreditCard,
} from 'lucide-react'

import type { NavItem } from '@/types'
import { ROUTES } from './constants'

export const CUSTOMER_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', to: ROUTES.USER_DASHBOARD, icon: Home },
  { id: 'accounts', label: 'My Accounts', to: ROUTES.USER_ACCOUNTS, icon: Wallet },
  { id: 'transfer', label: 'Transfer Money', to: ROUTES.USER_TRANSFER, icon: Send },
  {
    id: 'transactions',
    label: 'Transactions',
    to: ROUTES.USER_TRANSACTIONS,
    icon: ArrowLeftRight,
  },
  {
    id: 'notifications',
    label: 'Notifications',
    to: ROUTES.USER_NOTIFICATIONS,
    icon: Bell,
  },
  { id: 'profile', label: 'Profile', to: ROUTES.USER_PROFILE, icon: User },
  { id: 'security', label: 'Security', to: ROUTES.USER_SECURITY, icon: ShieldCheck },
]

export const ADMIN_OPERATIONS_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', to: ROUTES.ADMIN_DASHBOARD, icon: LayoutDashboard },
  {
    id: 'fraud',
    label: 'Fraud Monitoring',
    to: ROUTES.ADMIN_FRAUD,
    icon: ShieldAlert,
    badge: 'Risk',
    badgeVariant: 'critical',
  },
  {
    id: 'transactions',
    label: 'Transactions',
    to: ROUTES.ADMIN_TRANSACTIONS,
    icon: ArrowLeftRight,
  },
  { id: 'customers', label: 'Customers', to: ROUTES.ADMIN_CUSTOMERS, icon: Users },
  { id: 'accounts', label: 'Accounts', to: ROUTES.ADMIN_ACCOUNTS, icon: Landmark },
  { id: 'payments', label: 'Payments', to: ROUTES.ADMIN_PAYMENTS, icon: CreditCard },
]

export const ADMIN_GOVERNANCE_NAV: NavItem[] = [
  {
    id: 'notifications',
    label: 'Notifications',
    to: ROUTES.ADMIN_NOTIFICATIONS,
    icon: Bell,
  },
  { id: 'audit-logs', label: 'Audit Logs', to: ROUTES.ADMIN_AUDIT_LOGS, icon: FileText },
  { id: 'reports', label: 'Reports', to: ROUTES.ADMIN_REPORTS, icon: FileBarChart2 },
  { id: 'settings', label: 'Settings', to: ROUTES.ADMIN_SETTINGS, icon: Settings },
]

export const ADMIN_ALL_NAV: NavItem[] = [
  ...ADMIN_OPERATIONS_NAV,
  ...ADMIN_GOVERNANCE_NAV,
  { id: 'health', label: 'System Health', to: ROUTES.ADMIN_DASHBOARD, icon: Activity },
]
