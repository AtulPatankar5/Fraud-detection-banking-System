import type { LucideIcon } from 'lucide-react'

export type ThemeMode = 'light' | 'dark' | 'system'

export type ResolvedTheme = 'light' | 'dark'

export type PortalType = 'admin' | 'customer'

export type StatusVariant = 'success' | 'critical' | 'warning' | 'info' | 'neutral'

export interface NavItem {
  id: string
  label: string
  to: string
  icon: LucideIcon
  badge?: string
  badgeVariant?: StatusVariant
  disabled?: boolean
}

export interface NotificationItem {
  id: string
  title: string
  description: string
  timestamp: string
  severity: 'critical' | 'success' | 'info' | 'warning'
  read: boolean
}

export interface ApiClientError {
  message: string
  status?: number
  code?: string
}
