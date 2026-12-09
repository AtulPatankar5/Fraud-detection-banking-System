import { API_ENDPOINTS } from '@/services/endpoints'
import type {
  ApiClientError,
  ApiResponse,
  LoginRequest,
  LoginResponse,
  RefreshTokenRequest,
  RefreshTokenResponse,
  RegisterRequest,
  RegisterResponse,
} from '@/types'
import { axiosClient } from './axiosClient'

function missingEndpointError(endpoint: string, notes: string): ApiClientError {
  return {
    message: notes,
    status: 501,
    code: 'ENDPOINT_NOT_IMPLEMENTED',
    details: `Pending backend REST endpoint: ${endpoint}`,
    isEndpointMissing: true,
  }
}

export const authApi = {
  async login(payload: LoginRequest): Promise<LoginResponse> {
    const { data } = await axiosClient.post<ApiResponse<LoginResponse>>(
      API_ENDPOINTS.AUTH.LOGIN.path,
      payload,
    )
    return data.data
  },

  async register(payload: RegisterRequest): Promise<RegisterResponse> {
    // AuthController.register returns RegisterResponse directly (unwrapped)
    const { data } = await axiosClient.post<RegisterResponse>(
      API_ENDPOINTS.AUTH.REGISTER.path,
      payload,
    )
    return data
  },

  async refresh(payload: RefreshTokenRequest): Promise<RefreshTokenResponse> {
    const { data } = await axiosClient.post<ApiResponse<RefreshTokenResponse>>(
      API_ENDPOINTS.AUTH.REFRESH.path,
      payload,
    )
    return data.data
  },

  async logout(payload: RefreshTokenRequest): Promise<void> {
    await axiosClient.post<ApiResponse<null>>(
      API_ENDPOINTS.AUTH.LOGOUT.path,
      payload,
    )
  },

  async changePassword(): Promise<never> {
    return Promise.reject(
      missingEndpointError(
        API_ENDPOINTS.AUTH.CHANGE_PASSWORD.path,
        API_ENDPOINTS.AUTH.CHANGE_PASSWORD.notes ??
          'Password change is not exposed by AuthController yet.',
      ),
    )
  },

  async forgotPassword(): Promise<never> {
    return Promise.reject(
      missingEndpointError(
        API_ENDPOINTS.AUTH.FORGOT_PASSWORD.path,
        API_ENDPOINTS.AUTH.FORGOT_PASSWORD.notes ??
          'Password recovery is not exposed by AuthController yet.',
      ),
    )
  },
}
