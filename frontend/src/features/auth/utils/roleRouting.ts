import { ROUTES } from '@/app/config/constants'
import type { UserRole } from '@/types'

export function getHomeRouteForRole(role?: UserRole | null): string {
  return role === 'ADMIN' ? ROUTES.ADMIN_DASHBOARD : ROUTES.USER_DASHBOARD
}
