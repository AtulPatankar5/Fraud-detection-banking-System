import http from 'node:http'
import { loadBffConfig } from './env.mjs'
import { createBffProxyMiddleware } from './proxyHandler.mjs'

const config = loadBffConfig()
const proxyMiddleware = createBffProxyMiddleware(config)

const ALLOWED_ORIGINS = new Set([
  'http://localhost:5173',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173',
])

function applyCors(req, res) {
  const origin = req.headers.origin
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
    res.setHeader('Access-Control-Allow-Credentials', 'true')
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Request-Id',
    )
    res.setHeader(
      'Access-Control-Allow-Methods',
      'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    )
  }
}

const server = http.createServer(async (req, res) => {
  applyCors(req, res)

  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }

  if (req.url === '/health') {
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.end(
      JSON.stringify({
        status: 'UP',
        gatewayUrl: config.gatewayUrl,
        clientId: config.clientId,
        signingConfigured: Boolean(config.clientSecret),
      }),
    )
    return
  }

  await proxyMiddleware(req, res)
})

server.listen(config.port, () => {
  console.log(
    `[BFF] Request-signing proxy listening on http://localhost:${config.port} -> ${config.gatewayUrl}`,
  )
})
