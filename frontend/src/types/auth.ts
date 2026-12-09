export type UserRole = 'ADMIN' | 'USER'

export interface JwtClaims {
  sub?: string
  email?: string
  userId?: number
  role?: UserRole | string
  jti?: string
  exp?: number
  iat?: number
  iss?: string
}

export interface AuthUser {
  userId: number
  fullName: string
  email: string
  role: UserRole
  initials: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
  userId: number
  fullName: string
  email: string
  role: UserRole
}

export interface RegisterRequest {
  fullName: string
  email: string
  password: string
}

export interface RegisterResponse {
  userId: number
  fullName: string
  email: string
  message: string
}

export interface RefreshTokenRequest {
  refreshToken: string
}

export interface RefreshTokenResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
}
