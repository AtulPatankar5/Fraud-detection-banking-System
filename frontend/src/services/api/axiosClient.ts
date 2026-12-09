import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios'

import { env } from '@/lib/env'
import { API_ENDPOINTS } from '@/services/endpoints'
import { useAuthStore } from '@/store'
import type {
  ApiClientError,
  ApiResponse,
  RefreshTokenResponse,
} from '@/types'
import { prepareSignedGatewayRequest } from './requestSigner'

export interface GatewayRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
  _skipAuthRefresh?: boolean
}

interface BackendErrorShape {
  success?: boolean
  message?: string
  error?: string | { code?: string; details?: string }
  errorCode?: string
}

const INTEGRITY_ERROR_MESSAGES: Record<string, string> = {
  INVALID_SIGNATURE: 'Request verification failed. Please retry your request.',
  INVALID_CLIENT: 'Application client verification failed.',
  INVALID_TIMESTAMP:
    'Request timing verification failed. Please check your system clock and try again.',
  REPLAY_ATTACK_DETECTED:
    'Duplicate request was rejected for security. Please try again.',
  PAYLOAD_HASH_MISMATCH:
    'Request payload verification failed. Please retry your request.',
  INVALID_SECURITY_HEADERS:
    'Required request verification metadata could not be validated.',
  SECURITY_SERVICE_UNAVAILABLE:
    'Security verification service is temporarily unavailable. Please try again shortly.',
  PAYLOAD_TOO_LARGE: 'The submitted request payload exceeds the maximum size limit.',
  BFF_SIGNING_NOT_CONFIGURED:
    'Gateway request signing is not configured on the server.',
  GATEWAY_UNAVAILABLE:
    'Unable to reach the banking API Gateway. Please verify backend services are running.',
}

/**
 * Single centralized Axios instance for all API requests.
 * Requests flow through the server-side BFF signing proxy -> API Gateway (:8080).
 */
export const axiosClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 15_000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

export const axiosInstance = axiosClient

let refreshPromise: Promise<string | null> | null = null

async function performTokenRefresh(): Promise<string | null> {
  const { refreshToken, updateTokens, clearSession } = useAuthStore.getState()
  if (!refreshToken) {
    clearSession('Your session has expired. Please sign in again.')
    return null
  }

  try {
    const refreshConfig: Partial<GatewayRequestConfig> = {
      _skipAuthRefresh: true,
    }
    const response = await axiosClient.post<ApiResponse<RefreshTokenResponse>>(
      API_ENDPOINTS.AUTH.REFRESH.path,
      { refreshToken },
      refreshConfig,
    )
    const tokenPayload = response.data.data
    updateTokens(tokenPayload)
    return tokenPayload.accessToken
  } catch {
    clearSession('Session expired or token revoked. Please sign in again.')
    return null
  }
}

export function normalizeAxiosError(
  error: AxiosError<BackendErrorShape>,
): ApiClientError {
  if (error.code === 'ECONNABORTED') {
    return {
      message: 'Request timed out while contacting the API Gateway.',
      code: 'TIMEOUT',
      status: 408,
    }
  }

  if (!error.response) {
    return {
      message:
        'Unable to reach the banking gateway. Please verify the server is running.',
      code: error.code ?? 'NETWORK_ERROR',
    }
  }

  const { status, data } = error.response
  const nestedError =
    data?.error && typeof data.error === 'object' ? data.error : undefined

  const extractedCode =
    nestedError?.code ||
    data?.errorCode ||
    (typeof data?.error === 'string' ? data.error : undefined)

  if (extractedCode && INTEGRITY_ERROR_MESSAGES[extractedCode]) {
    return {
      message: INTEGRITY_ERROR_MESSAGES[extractedCode],
      status,
      code: extractedCode,
    }
  }

  const fallbackMessage =
    status === 401
      ? 'Authentication required or session expired.'
      : status === 403
        ? 'Access denied: you do not have permission to perform this action.'
        : status === 404
          ? 'The requested resource or endpoint was not found.'
          : status === 502 || status === 503
            ? 'Banking gateway is temporarily unavailable.'
            : error.message || 'An unexpected server error occurred.'

  return {
    message: data?.message || nestedError?.details || fallbackMessage,
    status,
    code: extractedCode,
    details: nestedError?.details,
  }
}

axiosClient.interceptors.request.use((config) => {
  const gatewayConfig = config as GatewayRequestConfig
  const token = useAuthStore.getState().accessToken

  if (
    token &&
    !gatewayConfig._skipAuthRefresh &&
    !gatewayConfig.headers.Authorization
  ) {
    gatewayConfig.headers.Authorization = `Bearer ${token}`
  }

  return prepareSignedGatewayRequest(gatewayConfig)
})

axiosClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<BackendErrorShape>) => {
    const originalRequest = error.config as GatewayRequestConfig | undefined
    const status = error.response?.status
    const requestUrl = originalRequest?.url ?? ''

    const isPublicAuthRoute =
      requestUrl.includes(API_ENDPOINTS.AUTH.LOGIN.path) ||
      requestUrl.includes(API_ENDPOINTS.AUTH.REGISTER.path) ||
      requestUrl.includes(API_ENDPOINTS.AUTH.REFRESH.path)

    const errorCode =
      error.response?.data?.errorCode ||
      (typeof error.response?.data?.error === 'object'
        ? error.response.data.error?.code
        : undefined)

    // Never attempt JWT refresh on HMAC signature/client integrity rejections
    const isGatewayIntegrityFailure = Boolean(
      errorCode && errorCode in INTEGRITY_ERROR_MESSAGES,
    )

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest._skipAuthRefresh &&
      !isPublicAuthRoute &&
      !isGatewayIntegrityFailure
    ) {
      originalRequest._retry = true

      if (!refreshPromise) {
        refreshPromise = performTokenRefresh().finally(() => {
          refreshPromise = null
        })
      }

      const newAccessToken = await refreshPromise
      if (newAccessToken) {
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
        // Re-sending through axiosClient automatically generates a fresh X-Request-Id
        // and causes the BFF to mint a brand-new timestamp, nonce, and HMAC signature.
        return axiosClient(originalRequest)
      }
    }

    return Promise.reject(normalizeAxiosError(error))
  },
)
