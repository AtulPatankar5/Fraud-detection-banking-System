import { useEffect } from 'react'

import { useThemeStore } from '@/store'

/** Synchronize persisted theme preference and OS color-scheme changes onto <html>. */
export function useThemeEffect(): void {
  const theme = useThemeStore((state) => state.theme)
  const setResolvedTheme = useThemeStore((state) => state.setResolvedTheme)

  useEffect(() => {
    const root = document.documentElement
    const media = window.matchMedia('(prefers-color-scheme: dark)')

    const applyTheme = () => {
      const resolved =
        theme === 'system' ? (media.matches ? 'dark' : 'light') : theme
      root.classList.toggle('dark', resolved === 'dark')
      root.style.colorScheme = resolved
      setResolvedTheme(resolved)
    }

    applyTheme()

    if (theme !== 'system') return
    media.addEventListener('change', applyTheme)
    return () => media.removeEventListener('change', applyTheme)
  }, [theme, setResolvedTheme])
}
