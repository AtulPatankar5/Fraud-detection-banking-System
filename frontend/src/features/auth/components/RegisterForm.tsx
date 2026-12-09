import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { ROUTES } from '@/app/config/constants'
import {
  Button,
  Card,
  CardContent,
  Input,
  Label,
  Separator,
} from '@/components/ui'
import {
  registerSchema,
  type RegisterSchemaValues,
} from '@/features/auth/schemas/authSchemas'
import { authApi } from '@/services/api'
import type { ApiClientError } from '@/types'

export function RegisterForm() {
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterSchemaValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  })

  const onSubmit = async (values: RegisterSchemaValues) => {
    setFormError(null)
    try {
      const response = await authApi.register({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
      })
      setRegisteredEmail(response.email)
      toast.success(response.message || 'Account registered successfully.')
      setTimeout(() => {
        navigate(ROUTES.LOGIN)
      }, 1200)
    } catch (err) {
      const apiError = err as ApiClientError
      setFormError(
        apiError.message || 'Registration failed. Please check your details.',
      )
      toast.error(apiError.message || 'Registration failed.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Create your banking profile
        </h1>
        <p className="text-sm text-[var(--text-muted)]">
          Register as a standard banking customer. Role assignment is enforced by
          the backend.
        </p>
      </div>

      <Card className="border-[var(--border-default)] shadow-[var(--shadow-card)]">
        <CardContent className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-[var(--status-critical-border)] bg-[var(--status-critical-bg)] px-3.5 py-3 text-xs leading-relaxed text-[var(--status-critical)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {registeredEmail && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-lg border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-3.5 py-3 text-xs leading-relaxed text-[var(--status-success)]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Profile created for <strong>{registeredEmail}</strong>.
                  Redirecting to sign in...
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="register-fullName">Full name</Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input
                  id="register-fullName"
                  type="text"
                  autoComplete="name"
                  placeholder="Alex Rivera"
                  disabled={isSubmitting}
                  hasError={Boolean(errors.fullName)}
                  className="pl-9"
                  {...register('fullName')}
                />
              </div>
              {errors.fullName && (
                <p className="text-xs font-medium text-[var(--status-critical)]">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="register-email">Email address</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input
                  id="register-email"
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
              <Label htmlFor="register-password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Minimum 8 characters"
                  disabled={isSubmitting}
                  hasError={Boolean(errors.password)}
                  className="pl-9 pr-10"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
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

            <div className="space-y-1.5">
              <Label htmlFor="register-confirm">Confirm password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <Input
                  id="register-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  disabled={isSubmitting}
                  hasError={Boolean(errors.confirmPassword)}
                  className="pl-9"
                  {...register('confirmPassword')}
                />
              </div>
              {errors.confirmPassword && (
                <p className="text-xs font-medium text-[var(--status-critical)]">
                  {errors.confirmPassword.message}
                </p>
              )}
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
                  Creating profile...
                </>
              ) : (
                <>
                  Create account
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <Separator className="my-5" />

          <p className="text-center text-xs text-[var(--text-muted)]">
            Already registered?{' '}
            <Link
              to={ROUTES.LOGIN}
              className="font-semibold text-[var(--admin-accent)] hover:underline"
            >
              Sign in instead
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
