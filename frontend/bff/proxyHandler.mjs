import { loadBffConfig } from './env.mjs'
import { signGatewayRequest } from './requestSigner.mjs'

const HOP_BY_HOP_HEADERS = new Set([
  'host',
  'origin',
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
  'content-length',
])

const SECURITY_HEADER_KEYS = new Set([
  'x-client-id',
  'x-timestamp',
  'x-nonce',
  'x-content-hash',
  'x-signature',
])

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const method = (req.method || 'GET').toUpperCase()
    if (method === 'GET' || method === 'HEAD') {
      resolve(Buffer.alloc(0))
      return
    }

    const chunks = []
    req.on('data', (chunk) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
    })
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

function writeJsonError(res, status, message, code) {
  const payload = JSON.stringify({
    success: false,
    message,
    errorCode: code,
  })
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(payload)
}

/**
 * Express/Connect-compatible server-side BFF middleware.
 * Signs every /api/* request with server-side HMAC credentials and forwards
 * exact raw bytes + Authorization/Cookie headers to API Gateway (:8080).
 */
export function createBffProxyMiddleware(customConfig) {
  const config = customConfig ?? loadBffConfig()

  return async function bffProxyMiddleware(req, res, next) {
    const requestUrl = req.url || '/'
    if (!requestUrl.startsWith('/api/')) {
      if (typeof next === 'function') {
        next()
        return
      }
      writeJsonError(res, 404, 'Route not found on BFF proxy', 'NOT_FOUND')
      return
    }

    if (!config.clientSecret) {
      writeJsonError(
        res,
        500,
        'Gateway signing service is not configured on the server.',
        'BFF_SIGNING_NOT_CONFIGURED',
      )
      return
    }

    try {
      const rawBody = await readRawBody(req)
      const method = (req.method || 'GET').toUpperCase()
      const parsedUrl = new URL(requestUrl, config.gatewayUrl)
      const requestPath = `${parsedUrl.pathname}${parsedUrl.search}`

      const { headers: securityHeaders } = signGatewayRequest({
        method,
        requestPath,
        rawBody,
        clientId: config.clientId,
        clientSecret: config.clientSecret,
      })

      const forwardHeaders = new Headers()
      for (const [key, value] of Object.entries(req.headers)) {
        const lower = key.toLowerCase()
        if (HOP_BY_HOP_HEADERS.has(lower) || SECURITY_HEADER_KEYS.has(lower)) {
          continue
        }
        if (Array.isArray(value)) {
          for (const item of value) forwardHeaders.append(key, item)
        } else if (value !== undefined) {
          forwardHeaders.set(key, value)
        }
      }

      for (const [key, value] of Object.entries(securityHeaders)) {
        forwardHeaders.set(key, value)
      }

      const targetUrl = `${config.gatewayUrl}${requestPath}`
      const upstreamResponse = await fetch(targetUrl, {
        method,
        headers: forwardHeaders,
        body: method === 'GET' || method === 'HEAD' ? undefined : rawBody,
        redirect: 'manual',
      })

      res.statusCode = upstreamResponse.status
      upstreamResponse.headers.forEach((value, key) => {
        const lower = key.toLowerCase()
        if (HOP_BY_HOP_HEADERS.has(lower) || lower === 'content-encoding') {
          return
        }
        res.setHeader(key, value)
      })

      const responseBuffer = Buffer.from(await upstreamResponse.arrayBuffer())
      res.end(responseBuffer)
    } catch {
      writeJsonError(
        res,
        502,
        'Unable to reach the banking API Gateway.',
        'GATEWAY_UNAVAILABLE',
      )
    }
  }
}
