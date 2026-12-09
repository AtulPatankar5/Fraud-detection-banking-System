/**
 * Public runtime environment configuration sourced from VITE_* variables.
 * Private signing credentials are strictly excluded from client bundles and
 * live exclusively in the server-side BFF signing proxy.
 */
export const env = {
  apiBaseUrl:
    (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || '',
  appName:
    (import.meta.env.VITE_APP_NAME as string | undefined)?.trim() ||
    'Aegis Ledger',
} as const
