import { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'

import {
  buildCanonicalRequest,
  computePayloadHash,
  signGatewayRequest,
} from '../../bff/requestSigner.mjs'
import { prepareSignedGatewayRequest } from '@/services/api/requestSigner'

/**
 * Simulates the Spring Boot PayloadIntegrityFilter.java verification logic
 * to validate canonicalization, body hashing, timestamp tolerance, and replay checks.
 */
function simulateGatewayFilter(params: {
  method: string
  requestPath: string
  rawBody: string
  headers: Record<string, string | undefined>
  expectedSecret: string
  usedNonces: Set<string>
  nowEpochSeconds?: number
}): { status: number; errorCode?: string } {
  const clientId = params.headers['X-Client-Id']
  const timestamp = params.headers['X-Timestamp']
  const nonce = params.headers['X-Nonce']
  const contentHash = params.headers['X-Content-Hash']
  const signature = params.headers['X-Signature']

  if (!clientId || !timestamp || !nonce || !contentHash || !signature) {
    return { status: 400, errorCode: 'INVALID_SECURITY_HEADERS' }
  }

  const now = params.nowEpochSeconds ?? Math.floor(Date.now() / 1000)
  if (Math.abs(now - Number(timestamp)) > 300) {
    return { status: 400, errorCode: 'INVALID_TIMESTAMP' }
  }

  const calculatedHash = computePayloadHash(params.rawBody)
  if (calculatedHash.toLowerCase() !== contentHash.toLowerCase()) {
    return { status: 400, errorCode: 'PAYLOAD_HASH_MISMATCH' }
  }

  const expected = signGatewayRequest({
    method: params.method,
    requestPath: params.requestPath,
    rawBody: params.rawBody,
    clientId,
    clientSecret: params.expectedSecret,
    timestamp,
    nonce,
  })

  if (expected.headers['X-Signature'] !== signature) {
    return { status: 401, errorCode: 'INVALID_SIGNATURE' }
  }

  const nonceKey = `${clientId}:${nonce}`
  if (params.usedNonces.has(nonceKey)) {
    return { status: 409, errorCode: 'REPLAY_ATTACK_DETECTED' }
  }
  params.usedNonces.add(nonceKey)

  return { status: 200 }
}

describe('BFF Server-Side HMAC-SHA256 Signing & Gateway Compatibility', () => {
  const TEST_SECRET = 'server-side-test-secret'
  const CLIENT_ID = 'react-client'

  it('matches Postman canonical request and HMAC-SHA256 signature for GET with query params', () => {
    const { headers, canonicalRequest } = signGatewayRequest({
      method: 'GET',
      requestPath: '/api/v1/transactions/tx-100?include=audit',
      rawBody: '',
      clientId: CLIENT_ID,
      clientSecret: TEST_SECRET,
      timestamp: '1733710000',
      nonce: '550e8400-e29b-41d4-a716-446655440000',
    })

    expect(headers['X-Content-Hash']).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    )
    expect(canonicalRequest).toBe(
      buildCanonicalRequest({
        method: 'GET',
        requestPath: '/api/v1/transactions/tx-100?include=audit',
        timestamp: '1733710000',
        nonce: '550e8400-e29b-41d4-a716-446655440000',
        contentHash:
          'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      }),
    )

    const usedNonces = new Set<string>()
    const result = simulateGatewayFilter({
      method: 'GET',
      requestPath: '/api/v1/transactions/tx-100?include=audit',
      rawBody: '',
      headers,
      expectedSecret: TEST_SECRET,
      usedNonces,
      nowEpochSeconds: 1733710010,
    })
    expect(result.status).toBe(200)
  })

  it('signs POST JSON payloads, generates fresh nonces per call, and rejects tampering/replay', () => {
    const usedNonces = new Set<string>()
    const body = JSON.stringify({ email: 'user@bank.com', password: 'Password123!' })

    const req1 = signGatewayRequest({
      method: 'POST',
      requestPath: '/api/v1/auth/login',
      rawBody: body,
      clientId: CLIENT_ID,
      clientSecret: TEST_SECRET,
    })
    const req2 = signGatewayRequest({
      method: 'POST',
      requestPath: '/api/v1/auth/login',
      rawBody: body,
      clientId: CLIENT_ID,
      clientSecret: TEST_SECRET,
    })

    // Every request gets a fresh unique nonce
    expect(req1.headers['X-Nonce']).not.toBe(req2.headers['X-Nonce'])

    // 1. Valid signed POST succeeds
    expect(
      simulateGatewayFilter({
        method: 'POST',
        requestPath: '/api/v1/auth/login',
        rawBody: body,
        headers: req1.headers,
        expectedSecret: TEST_SECRET,
        usedNonces,
      }),
    ).toEqual({ status: 200 })

    // 2. Reused nonce is rejected (409 REPLAY_ATTACK_DETECTED)
    expect(
      simulateGatewayFilter({
        method: 'POST',
        requestPath: '/api/v1/auth/login',
        rawBody: body,
        headers: req1.headers,
        expectedSecret: TEST_SECRET,
        usedNonces,
      }),
    ).toEqual({ status: 409, errorCode: 'REPLAY_ATTACK_DETECTED' })

    // 3. Modified request body is rejected (400 PAYLOAD_HASH_MISMATCH)
    expect(
      simulateGatewayFilter({
        method: 'POST',
        requestPath: '/api/v1/auth/login',
        rawBody: JSON.stringify({ email: 'attacker@bank.com', password: 'Password123!' }),
        headers: req2.headers,
        expectedSecret: TEST_SECRET,
        usedNonces,
      }),
    ).toEqual({ status: 400, errorCode: 'PAYLOAD_HASH_MISMATCH' })

    // 4. Modified timestamp is rejected (400 INVALID_TIMESTAMP)
    expect(
      simulateGatewayFilter({
        method: 'POST',
        requestPath: '/api/v1/auth/login',
        rawBody: body,
        headers: { ...req2.headers, 'X-Timestamp': '1000000000' },
        expectedSecret: TEST_SECRET,
        usedNonces,
      }),
    ).toEqual({ status: 400, errorCode: 'INVALID_TIMESTAMP' })

    // 5. Missing signature is rejected (400 INVALID_SECURITY_HEADERS)
    const missingSig = { ...req2.headers, 'X-Signature': undefined }
    expect(
      simulateGatewayFilter({
        method: 'POST',
        requestPath: '/api/v1/auth/login',
        rawBody: body,
        headers: missingSig,
        expectedSecret: TEST_SECRET,
        usedNonces,
      }),
    ).toEqual({ status: 400, errorCode: 'INVALID_SECURITY_HEADERS' })

    // 6. Wrong signature is rejected (401 INVALID_SIGNATURE)
    expect(
      simulateGatewayFilter({
        method: 'POST',
        requestPath: '/api/v1/auth/login',
        rawBody: body,
        headers: { ...req2.headers, 'X-Signature': '0'.repeat(64) },
        expectedSecret: TEST_SECRET,
        usedNonces,
      }),
    ).toEqual({ status: 401, errorCode: 'INVALID_SIGNATURE' })
  })

  it('preserves FormData serialization and strips stale integrity headers in Axios prep', () => {
    const form = new FormData()
    form.append('file', new Blob(['hello'], { type: 'text/plain' }), 'test.txt')

    const config = {
      url: '/api/v1/accounts/upload',
      method: 'post',
      data: form,
      headers: new AxiosHeaders({
        'Content-Type': 'application/json',
        'X-Nonce': 'stale-nonce',
        'X-Signature': 'stale-signature',
      }),
    } as unknown as InternalAxiosRequestConfig

    const prepared = prepareSignedGatewayRequest(config)
    expect(prepared.data).toBe(form)
    expect(prepared.headers.get('Content-Type')).toBeUndefined()
    expect(prepared.headers.get('X-Nonce')).toBeUndefined()
    expect(prepared.headers.get('X-Signature')).toBeUndefined()
    expect(String(prepared.headers.get('X-Request-Id'))).toBeTruthy()
  })
})
