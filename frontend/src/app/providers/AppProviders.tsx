import { Component, type ErrorInfo, type ReactNode } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'

import { ErrorFallback } from '@/components/common'
import { useThemeEffect } from '@/hooks'
import { queryClient } from '@/lib/queryClient'
import { useThemeStore } from '@/store'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

class AppErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    }
  }

  public override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled application error:', error, info)
  }

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <ErrorFallback
          message={this.state.message}
          onReset={() => this.setState({ hasError: false, message: '' })}
        />
      )
    }
    return this.props.children
  }
}

function ThemeSynchronizer() {
  useThemeEffect()
  const resolvedTheme = useThemeStore((state) => state.resolvedTheme)

  return (
    <Toaster
      position="top-right"
      richColors
      closeButton
      theme={resolvedTheme}
      toastOptions={{
        style: {
          fontFamily: 'var(--font-sans)',
        },
      }}
    />
  )
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AppErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeSynchronizer />
        {children}
      </QueryClientProvider>
    </AppErrorBoundary>
  )
}
