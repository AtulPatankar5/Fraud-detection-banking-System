import type { AxiosError } from 'axios'
import { describe, expect, it } from 'vitest'

import {
  adminApi,
  fraudApi,
  normalizeAxiosError,
} from '@/services/api'

describe('API Error Normalization and Missing Endpoint Boundaries', () => {
  it('normalizes 401 and 403 gateway responses without swallowing errors', () => {
    const err401 = {
      message: 'Request failed with status code 401',
      response: {
        status: 401,
        data: { message: 'Access token has been revoked.' },
      },
    } as AxiosError<{ message?: string }>

    const normalized401 = normalizeAxiosError(err401)
    expect(normalized401.status).toBe(401)
    expect(normalized401.message).toBe('Access token has been revoked.')

    const err403 = {
      message: 'Forbidden',
      response: { status: 403, data: {} },
    } as AxiosError<Record<string, never>>

    const normalized403 = normalizeAxiosError(err403)
    expect(normalized403.status).toBe(403)
    expect(normalized403.message).toContain('Access denied')
  })

  it('maps backend HMAC integrity errors cleanly without exposing crypto details', () => {
    const codes = [
      'INVALID_SIGNATURE',
      'INVALID_TIMESTAMP',
      'REPLAY_ATTACK_DETECTED',
      'PAYLOAD_HASH_MISMATCH',
      'INVALID_SECURITY_HEADERS',
      'GATEWAY_UNAVAILABLE',
    ]

    for (const code of codes) {
      const err = {
        message: 'Security error',
        response: {
          status: code === 'REPLAY_ATTACK_DETECTED' ? 409 : 400,
          data: { success: false, message: 'raw backend msg', errorCode: code },
        },
      } as AxiosError<{ success: boolean; message: string; errorCode: string }>

      const normalized = normalizeAxiosError(err)
      expect(normalized.code).toBe(code)
      expect(normalized.message.toLowerCase()).not.toContain('hmac')
      expect(normalized.message.toLowerCase()).not.toContain('sha-256')
      expect(normalized.message.toLowerCase()).not.toContain('secret')
    }
  })

  it('normalizes timeouts and network failures', () => {
    const timeoutErr = {
      code: 'ECONNABORTED',
      message: 'timeout of 15000ms exceeded',
    } as AxiosError<never>

    const normalizedTimeout = normalizeAxiosError(timeoutErr)
    expect(normalizedTimeout.code).toBe('TIMEOUT')
    expect(normalizedTimeout.status).toBe(408)
  })

  it('rejects missing backend endpoints explicitly instead of returning fake success', async () => {
    await expect(fraudApi.listAlerts()).rejects.toMatchObject({
      status: 501,
      isEndpointMissing: true,
    })

    await expect(adminApi.listCustomers()).rejects.toMatchObject({
      status: 501,
      isEndpointMissing: true,
    })
  })
})
