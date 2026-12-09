import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { ResolvedTheme, ThemeMode } from '@/types'

interface ThemeState {
  theme: ThemeMode
  resolvedTheme: ResolvedTheme
  setTheme: (theme: ThemeMode) => void
  setResolvedTheme: (resolved: ResolvedTheme) => void
  toggleTheme: () => void
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      resolvedTheme: 'light',
      setTheme: (theme) => {
        const resolved = theme === 'system' ? getSystemTheme() : theme
        set({ theme, resolvedTheme: resolved })
      },
      setResolvedTheme: (resolvedTheme) => set({ resolvedTheme }),
      toggleTheme: () => {
        const next: ThemeMode = get().resolvedTheme === 'dark' ? 'light' : 'dark'
        set({ theme: next, resolvedTheme: next })
      },
    }),
    {
      name: 'aegis-theme-preference',
      partialize: (state) => ({ theme: state.theme }),
    },
  ),
)
