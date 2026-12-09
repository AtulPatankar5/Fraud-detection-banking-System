export interface ApiErrorDetails {
  code: string
  details: string
}

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  error: ApiErrorDetails | null
  timestamp: string
}

export interface ApiClientError {
  message: string
  status?: number
  code?: string
  details?: string
  isEndpointMissing?: boolean
}

export interface PaginatedResult<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}
