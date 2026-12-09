import fs from 'node:fs'
import path from 'node:path'

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {}
  const content = fs.readFileSync(filePath, 'utf8')
  const parsed = {}
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eqIndex = line.indexOf('=')
    if (eqIndex <= 0) continue
    const key = line.slice(0, eqIndex).trim()
    let value = line.slice(eqIndex + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    parsed[key] = value
  }
  return parsed
}

/**
 * Loads server-side BFF configuration strictly in Node memory.
 * Never exposes secrets via VITE_* client environment variables.
 */
export function loadBffConfig(frontendDir = path.resolve(import.meta.dirname, '..')) {
  const localBffEnv = parseEnvFile(path.join(frontendDir, '.env.bff'))
  const repoRootEnv = parseEnvFile(path.resolve(frontendDir, '..', '.env'))

  const gatewayUrl =
    process.env.BFF_GATEWAY_URL ||
    localBffEnv.BFF_GATEWAY_URL ||
    'http://localhost:8080'

  const port = Number(
    process.env.BFF_PORT || localBffEnv.BFF_PORT || '3001',
  )

  const clientId =
    process.env.BFF_CLIENT_ID ||
    localBffEnv.BFF_CLIENT_ID ||
    'react-client'

  const clientSecret =
    process.env.REACT_CLIENT_SECRET ||
    process.env.BFF_CLIENT_SECRET ||
    localBffEnv.REACT_CLIENT_SECRET ||
    localBffEnv.BFF_CLIENT_SECRET ||
    repoRootEnv.REACT_CLIENT_SECRET ||
    ''

  return {
    port,
    gatewayUrl: gatewayUrl.replace(/\/+$/, ''),
    clientId,
    clientSecret,
  }
}
