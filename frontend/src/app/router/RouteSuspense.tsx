import { Suspense, type ReactNode } from 'react'

export function RouteSuspense({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-muted)]">
          Loading workspace...
        </div>
      }
    >
      {children}
    </Suspense>
  )
}
