import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router-dom'

import { ErrorFallback } from '@/components/common'
import { useDocumentTitle } from '@/hooks'

export function RouteErrorPage() {
  useDocumentTitle('Application Error')
  const error = useRouteError()
  const navigate = useNavigate()

  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'An unexpected routing or rendering error occurred.'

  return (
    <ErrorFallback
      title="We couldn't load this page"
      message={message}
      onReset={() => window.location.reload()}
      onNavigateHome={() => navigate('/login')}
    />
  )
}
