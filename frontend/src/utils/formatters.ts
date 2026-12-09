import { format, isValid, parseISO } from 'date-fns'

/** Format monetary values using standard Intl currency formatting. */
export function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

/** Format ISO/LocalDateTime strings into readable enterprise timestamps. */
export function formatDateTime(value?: string | null): string {
  if (!value) return '—'
  const parsed = parseISO(value)
  if (!isValid(parsed)) return value
  return format(parsed, 'MMM d, yyyy · HH:mm')
}

export function formatShortDate(value?: string | null): string {
  if (!value) return '—'
  const parsed = parseISO(value)
  if (!isValid(parsed)) return value
  return format(parsed, 'MMM d, yyyy')
}

/** Mask an account number for summary cards while keeping last 4 digits. */
export function maskAccountNumber(accountNumber: string): string {
  if (!accountNumber) return '••••'
  if (accountNumber.length <= 4) return accountNumber
  return `•••• ${accountNumber.slice(-4)}`
}

/** Validate standard email syntax for client-side form checks. */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

/** Derive 1-2 uppercase initials from a full name or email fallback. */
export function getInitials(nameOrEmail: string): string {
  const cleaned = nameOrEmail.trim()
  if (!cleaned) return 'U'

  const parts = cleaned.split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return cleaned.slice(0, 2).toUpperCase()
}
