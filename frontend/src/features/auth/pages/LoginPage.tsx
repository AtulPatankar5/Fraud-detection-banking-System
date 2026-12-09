import { useDocumentTitle } from '@/hooks'
import { AuthLayout } from '@/layouts'
import { LoginForm } from '@/features/auth/components/LoginForm'

export function LoginPage() {
  useDocumentTitle('Sign In')

  return (
    <AuthLayout>
      <LoginForm />
    </AuthLayout>
  )
}
