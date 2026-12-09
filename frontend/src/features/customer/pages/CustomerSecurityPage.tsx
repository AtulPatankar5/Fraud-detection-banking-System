import { KeyRound, LogOut, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { AUTH_STORAGE_NOTE, ROUTES } from '@/app/config/constants'
import { PageHeader, StatusBadge } from '@/components/common'
import { ApiBoundaryBanner } from '@/components/feedback'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui'
import { useDocumentTitle } from '@/hooks'
import { CustomerLayout } from '@/layouts'
import { authApi } from '@/services/api'
import { useAuthStore } from '@/store'
import { decodeJwtClaims } from '@/utils'

export function CustomerSecurityPage() {
  useDocumentTitle('Security')
  const navigate = useNavigate()
  const accessToken = useAuthStore((state) => state.accessToken)
  const refreshToken = useAuthStore((state) => state.refreshToken)
  const clearSession = useAuthStore((state) => state.clearSession)

  const claims = accessToken ? decodeJwtClaims(accessToken) : null

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        await authApi.logout({ refreshToken })
      }
    } catch {
      // Proceed with local revocation
    } finally {
      clearSession()
      toast.success('Session revoked and signed out.')
      navigate(ROUTES.LOGIN, { replace: true })
    }
  }

  return (
    <CustomerLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <PageHeader
          title="Security"
          description="Session inspection, token revocation, and password management."
          badge={<StatusBadge variant="success" label="HS256 JWT + Denylist" />}
        />

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-[var(--customer-accent)]" />
              Active Session Telemetry
            </CardTitle>
            <CardDescription>{AUTH_STORAGE_NOTE}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)]/50 p-4 text-xs sm:grid-cols-2">
              <div>
                <span className="text-[var(--text-muted)]">JWT ID (jti)</span>
                <p className="mt-0.5 truncate font-mono font-medium">
                  {claims?.jti ?? '—'}
                </p>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">Subject</span>
                <p className="mt-0.5 truncate font-medium">
                  {claims?.sub ?? '—'}
                </p>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">Expires At</span>
                <p className="mt-0.5 font-medium">
                  {claims?.exp
                    ? new Date(claims.exp * 1000).toLocaleString()
                    : '—'}
                </p>
              </div>
              <div>
                <span className="text-[var(--text-muted)]">Issuer</span>
                <p className="mt-0.5 font-medium">{claims?.iss ?? '—'}</p>
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                variant="destructive"
                size="sm"
                onClick={() => void handleLogout()}
              >
                <LogOut className="h-4 w-4" />
                Revoke Session &amp; Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="h-4 w-4 text-[var(--text-secondary)]" />
              Change Password
            </CardTitle>
            <CardDescription>
              Password rotation integration boundary.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ApiBoundaryBanner
              error={{
                message:
                  'AuthController currently exposes /register, /login, /refresh, and /logout. Change-password endpoint is not yet implemented on the backend.',
                status: 501,
                isEndpointMissing: true,
              }}
              endpointLabel="POST /api/v1/auth/change-password"
              expectedContract="{ currentPassword: string, newPassword: string } -> ApiResponse<void>"
            />
          </CardContent>
        </Card>
      </div>
    </CustomerLayout>
  )
}
