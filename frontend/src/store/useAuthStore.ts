import { create } from 'zustand'

import type { AuthUser, LoginResponse, RefreshTokenResponse } from '@/types'
import { getInitials } from '@/utils'

const STORAGE_KEY = 'aegis-auth-session'

interface PersistedSession {
  user: AuthUser
  accessToken: string
  refreshToken: string
  rememberMe: boolean
}

function readPersistedSession(): PersistedSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw =
      window.sessionStorage.getItem(STORAGE_KEY) ??
      window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as PersistedSession
  } catch {
    return null
  }
}

function writePersistedSession(session: PersistedSession | null): void {
  if (typeof window === 'undefined') return
  window.sessionStorage.removeItem(STORAGE_KEY)
  window.localStorage.removeItem(STORAGE_KEY)
  if (!session) return

  const serialized = JSON.stringify(session)
  if (session.rememberMe) {
    window.localStorage.setItem(STORAGE_KEY, serialized)
  } else {
    window.sessionStorage.setItem(STORAGE_KEY, serialized)
  }
}

interface AuthState {
  user: AuthUser | null
  accessToken: string | null
  refreshToken: string | null
  rememberMe: boolean
  isAuthenticated: boolean
  sessionMessage: string | null
  setLoginSession: (payload: LoginResponse, rememberMe: boolean) => void
  updateTokens: (payload: RefreshTokenResponse) => void
  clearSession: (reason?: string) => void
  clearSessionMessage: () => void
}

const initial = readPersistedSession()

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: initial?.user ?? null,
  accessToken: initial?.accessToken ?? null,
  refreshToken: initial?.refreshToken ?? null,
  rememberMe: initial?.rememberMe ?? false,
  isAuthenticated: Boolean(initial?.accessToken && initial?.user),
  sessionMessage: null,

  setLoginSession: (payload, rememberMe) => {
    const user: AuthUser = {
      userId: payload.userId,
      fullName: payload.fullName,
      email: payload.email,
      role: payload.role,
      initials: getInitials(payload.fullName || payload.email),
    }

    writePersistedSession({
      user,
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
      rememberMe,
    })

    set({
      user,
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
      rememberMe,
      isAuthenticated: true,
      sessionMessage: null,
    })
  },

  updateTokens: (payload) => {
    const current = get()
    if (!current.user) return

    writePersistedSession({
      user: current.user,
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
      rememberMe: current.rememberMe,
    })

    set({
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
      isAuthenticated: true,
    })
  },

  clearSession: (reason) => {
    writePersistedSession(null)
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      sessionMessage: reason ?? null,
    })
  },

  clearSessionMessage: () => set({ sessionMessage: null }),
}))
