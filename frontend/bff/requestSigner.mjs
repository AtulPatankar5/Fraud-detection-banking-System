import crypto from 'node:crypto'

/**
 * Computes lowercase SHA-256 hex digest of the exact raw request body bytes.
 * Matches com.banking.apigateway.security.HmacSignatureUtil.generatePayloadHash.
 */
export function computePayloadHash(rawBody) {
  const buffer = Buffer.isBuffer(rawBody)
    ? rawBody
    : Buffer.from(rawBody ?? '', 'utf8')
  return crypto.createHash('sha256').update(buffer).digest('hex')
}

/**
 * Builds canonical request string matching PayloadIntegrityFilter.java:
 * METHOD\nPATH_WITH_QUERY\nTIMESTAMP\nNONCE\nCONTENT_HASH
 */
export function buildCanonicalRequest({
  method,
  requestPath,
  timestamp,
  nonce,
  contentHash,
}) {
  return [
    method.toUpperCase(),
    requestPath,
    timestamp,
    nonce,
    contentHash,
  ].join('\n')
}

/**
 * Generates all 5 integrity headers expected by API Gateway's PayloadIntegrityFilter.
 * Uses a fresh 10-digit epoch timestamp and cryptographically secure UUID nonce per request.
 */
export function signGatewayRequest({
  method,
  requestPath,
  rawBody,
  clientId,
  clientSecret,
  timestamp = Math.floor(Date.now() / 1000).toString(),
  nonce = crypto.randomUUID(),
}) {
  if (!clientId || !clientSecret) {
    throw new Error('Server-side HMAC signing credentials are not configured.')
  }

  const contentHash = computePayloadHash(rawBody)
  const canonicalRequest = buildCanonicalRequest({
    method,
    requestPath,
    timestamp,
    nonce,
    contentHash,
  })

  const signature = crypto
    .createHmac('sha256', clientSecret)
    .update(canonicalRequest, 'utf8')
    .digest('hex')

  return {
    headers: {
      'X-Client-Id': clientId,
      'X-Timestamp': timestamp,
      'X-Nonce': nonce,
      'X-Content-Hash': contentHash,
      'X-Signature': signature,
    },
    canonicalRequest,
  }
}
