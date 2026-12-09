import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { ROUTES } from '@/app/config/constants'
import {
  Button,
  Card,
  CardContent,
  Checkbox,
  Input,
  Label,
  Separator,
} from '@/components/ui'
import { getHomeRouteForRole } from '@/features/auth/utils/roleRouting'
import {
  loginSchema,
  type LoginSchemaValues,
} from '@/features/auth/schemas/authSchemas'
import { authApi } from '@/services/api'
import { useAuthStore } from '@/store'
import type { ApiClientError } from '@/types'

export function LoginForm() {
  const navigate = useNavigate()
  const location = useLocation()
  const setLoginSession = useAuthStore((state) => state.setLoginSession)
  const sessionMessage = useAuthStore((state) => state.sessionMessage)
  const clearSessionMessage = useAuthStore((state) => state.clearSessionMessage)

  const [showPassword, setShowPassword] = useState(false)
  const [showForgotNotice, setShowForgotNotice] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginSchemaValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  })

  const onSubmit = async (values: LoginSchemaValues) => {
    setFormError(null)
    clearSessionMessage()

    try {
      const response = await authApi.login({
        email: values.email.trim(),
        password: values.password,
      })

      setLoginSession(response, values.rememberMe)
      toast.success(`Welcome back, ${response.fullName}`)

      const redirectFrom = (location.state as { from?: string } | null)?.from
      const homeRoute = getHomeRouteForRole(response.role)
      const safeTarget =
        redirectFrom &&
        ((response.role === 'ADMIN' && redirectFrom.startsWith('/admin')) ||
          (response.role === 'USER' && redirectFrom.startsWith('/user')))
          ? redirectFrom
          : homeRoute

      navigate(safeTarget, { replace: true })
    } catch (err) {
      const apiError = err as ApiClientError
      const message =
        apiError.message || 'Unable to sign in. Verify your credentials.'
      setFormError(message)
      toast.error(message)
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Sign in to your account
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Access the Fraud Operations Console or Digital Banking Portal.
        </p>
      </div>

      <Card className="border-[var(--border-default)] shadow-[var(--shadow-card)]">
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            {(formError || sessionMessage) && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-[var(--status-critical-border)] bg-[var(--status-critical-bg)] px-3.5 py-3 text-xs leading-relaxed text-[var(--status-critical)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError ?? sessionMessage}</span>
              </div>
            )}

            {showForgotNotice && (
              <div
                role="status"
                className="rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-3.5 py-3 text-xs leading-relaxed text-[var(--status-info)]"
              >
                <p className="font-semibold">Password Recovery Pending Backend API</p>
                <p className="mt-0.5">
                  <code>POST /api/v1/auth/forgot-password</code> is not yet
                  exposed by AuthController. Contact an administrator to reset
                  credentials.
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="login-email">Email address</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@company.com"
                  disabled={isSubmitting}
                  hasError={Boolean(errors.email)}
                  className="pl-9"
                  {...register('email')}
                />
              </div>
              {errors.email && (
                <p className="text-xs font-medium text-[var(--status-critical)]">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">Password</Label>
                <button
                  type="button"
                  onClick={() => setShowForgotNotice((prev) => !prev)}
                  className="text-xs font-medium text-[var(--admin-accent)] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  disabled={isSubmitting}
                  hasError={Boolean(errors.password)}
                  className="pl-9 pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  disabled={isSubmitting}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs font-medium text-[var(--status-critical)]">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <Controller
                control={control}
                name="rememberMe"
                render={({ field }) => (
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="remember-me"
                      checked={field.value}
                      disabled={isSubmitting}
                      onCheckedChange={(checked) =>
                        field.onChange(checked === true)
                      }
                    />
                    <label
                      htmlFor="remember-me"
                      className="text-xs font-medium text-[var(--text-secondary)] select-none cursor-pointer"
                    >
                      Remember this device
                    </label>
                  </div>
                )}
              />
              <span className="text-[11px] text-[var(--text-muted)]">
                JWT + Refresh Rotation
              </span>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full"
              size="lg"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <Separator className="my-5" />

          <p className="text-center text-xs text-[var(--text-muted)]">
            New customer?{' '}
            <Link
              to={ROUTES.REGISTER}
              className="font-semibold text-[var(--admin-accent)] hover:underline"
            >
              Create a banking account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
