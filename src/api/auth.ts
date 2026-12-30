import { apiClient } from './client'
import type { ApiResponse, LoginPayload, LoginResponse, AuthUser } from '@/types/api'

export async function login(payload: LoginPayload): Promise<LoginResponse> {
  const res = await apiClient.post<ApiResponse<LoginResponse>>('/auth/login', payload)
  return res.data.data
}

export async function logout(): Promise<void> {
  await apiClient.post('/auth/logout')
}

export async function getMe(): Promise<AuthUser> {
  const res = await apiClient.get<ApiResponse<AuthUser>>('/auth/me')
  return res.data.data
}

export async function updateMe(payload: {
  name?: string
  mobile?: string | null
  current_password?: string
  password?: string
  password_confirmation?: string
}): Promise<AuthUser> {
  const res = await apiClient.patch<ApiResponse<AuthUser>>('/auth/me', payload)
  return res.data.data
}

export async function createOwnTelegramLink(): Promise<import('@/types/api').TelegramLink> {
  const res = await apiClient.post<ApiResponse<import('@/types/api').TelegramLink>>('/auth/telegram-link')
  return res.data.data
}

export async function sendOwnTelegramTest(payload: {
  type: import('@/types/api').TelegramTestMessageType
  message?: string
}): Promise<import('@/types/api').TelegramTestResult> {
  const res = await apiClient.post<ApiResponse<import('@/types/api').TelegramTestResult>>('/auth/telegram-test', payload)
  return res.data.data
}
