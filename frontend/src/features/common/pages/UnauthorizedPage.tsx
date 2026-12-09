import { ArrowLeft, ShieldBan } from 'lucide-react'
import { Link } from 'react-router-dom'

import { ROUTES } from '@/app/config/constants'
import { Button, Card, CardContent } from '@/components/ui'
import { getHomeRouteForRole } from '@/features/auth/utils/roleRouting'
import { useDocumentTitle } from '@/hooks'
import { useAuthStore } from '@/store'

export function UnauthorizedPage() {
  useDocumentTitle('Unauthorized')
  const user = useAuthStore((state) => state.user)
  const homeRoute = user ? getHomeRouteForRole(user.role) : ROUTES.LOGIN

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-6">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-center p-8 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--status-critical-bg)] text-[var(--status-critical)]">
            <ShieldBan className="h-6 w-6" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--status-critical)]">
            403 Forbidden
          </p>
          <h1 className="mt-1.5 text-xl font-semibold text-[var(--text-primary)]">
            Access restricted
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
            Your current role ({user?.role ?? 'Unauthenticated'}) does not have
            permission to view this portal. Return to your authorized workspace.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button asChild>
              <Link to={homeRoute}>
                <ArrowLeft className="h-4 w-4" />
                {user ? 'Go to My Portal' : 'Sign In'}
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
