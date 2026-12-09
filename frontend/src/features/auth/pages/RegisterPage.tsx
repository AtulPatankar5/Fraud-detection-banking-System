import { useDocumentTitle } from '@/hooks'
import { AuthLayout } from '@/layouts'
import { RegisterForm } from '@/features/auth/components/RegisterForm'

export function RegisterPage() {
  useDocumentTitle('Create Account')

  return (
    <AuthLayout>
      <RegisterForm />
    </AuthLayout>
  )
}
