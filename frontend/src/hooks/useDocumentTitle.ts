import { useEffect } from 'react'

import { env } from '@/lib/env'

/** Update the browser document title cleanly per page. */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = title ? `${title} — ${env.appName}` : env.appName
  }, [title])
}
