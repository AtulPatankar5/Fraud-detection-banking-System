import type { InternalAxiosRequestConfig } from 'axios'

function createCorrelationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

/**
 * Prepares outgoing Axios requests before they traverse the server-side BFF
 * signing proxy:
 *  - Assigns a fresh correlation ID per attempt (never reusing retry IDs).
 *  - Clears any stale signature/nonce headers if a request is retried.
 *  - Preserves FormData multipart boundary serialization by removing forced JSON Content-Type.
 *
 * Cryptographic HMAC-SHA256 signing is performed server-side in `bff/requestSigner.mjs`
 * so private client secrets never enter browser memory or Vite bundles.
 */
export function prepareSignedGatewayRequest(
  config: InternalAxiosRequestConfig,
): InternalAxiosRequestConfig {
  config.headers.set('X-Request-Id', createCorrelationId())

  // Ensure retried requests never carry stale integrity metadata
  config.headers.delete('X-Client-Id')
  config.headers.delete('X-Timestamp')
  config.headers.delete('X-Nonce')
  config.headers.delete('X-Content-Hash')
  config.headers.delete('X-Signature')

  // Never override Content-Type for FormData so the browser sets multipart boundary
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    config.headers.delete('Content-Type')
  }

  return config
}
