import type { IncomingMessage, ServerResponse } from 'node:http'

export interface BffConfig {
  port: number
  gatewayUrl: string
  clientId: string
  clientSecret: string
}

export function createBffProxyMiddleware(
  customConfig?: BffConfig,
): (
  req: IncomingMessage,
  res: ServerResponse,
  next: (err?: unknown) => void,
) => Promise<void>
