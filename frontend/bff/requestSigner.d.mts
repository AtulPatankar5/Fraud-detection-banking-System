export function computePayloadHash(rawBody: string | Uint8Array): string

export function buildCanonicalRequest(params: {
  method: string
  requestPath: string
  timestamp: string
  nonce: string
  contentHash: string
}): string

export function signGatewayRequest(params: {
  method: string
  requestPath: string
  rawBody: string | Uint8Array
  clientId: string
  clientSecret: string
  timestamp?: string
  nonce?: string
}): {
  headers: {
    'X-Client-Id': string
    'X-Timestamp': string
    'X-Nonce': string
    'X-Content-Hash': string
    'X-Signature': string
  }
  canonicalRequest: string
}
