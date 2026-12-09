import { AlertOctagon, Home, RotateCcw } from 'lucide-react'

import { Button, Card, CardContent } from '@/components/ui'

interface ErrorFallbackProps {
  title?: string
  message?: string
  onReset?: () => void
  onNavigateHome?: () => void
}

export function ErrorFallback({
  title = 'Unexpected application error',
  message = 'Something went wrong while rendering this view. You can reload the view or return to sign in.',
  onReset,
  onNavigateHome,
}: ErrorFallbackProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-6">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col items-center p-8 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--status-critical-bg)] text-[var(--status-critical)]">
            <AlertOctagon className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold text-[var(--text-primary)]">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
            {message}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {onReset && (
              <Button variant="outline" onClick={onReset}>
                <RotateCcw className="h-4 w-4" />
                Try again
              </Button>
            )}
            <Button
              onClick={
                onNavigateHome ??
                (() => {
                  window.location.assign('/login')
                })
              }
            >
              <Home className="h-4 w-4" />
              Return to Login
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
