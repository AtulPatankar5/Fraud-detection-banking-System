import type { JwtClaims } from '@/types'

/**
 * Decode JWT payload claims on the client for UI metadata and expiry checks.
 * Authorization is always enforced server-side by the API Gateway and services.
 */
export function decodeJwtClaims(token: string): JwtClaims | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    const json = atob(padded)
    return JSON.parse(json) as JwtClaims
  } catch {
    return null
  }
}

export function isJwtExpired(token: string, skewSeconds = 15): boolean {
  const claims = decodeJwtClaims(token)
  if (!claims?.exp) return false
  const nowSeconds = Math.floor(Date.now() / 1000)
  return claims.exp - skewSeconds <= nowSeconds
}
