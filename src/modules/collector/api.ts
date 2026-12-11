import { apiPaths } from '@/contracts/http'
import {
  profileSchema,
  type ChangePasswordRequest,
  type UpdateProfileRequest,
} from '@/contracts/profile'
import { apiCommand, apiRequest } from '@/shared/http'

export function fetchProfile(signal?: AbortSignal) {
  return apiRequest(profileSchema, { method: 'GET', url: apiPaths.profile, signal })
}

export function updateProfile(patch: UpdateProfileRequest) {
  return apiRequest(profileSchema, { method: 'PATCH', url: apiPaths.profile, data: patch })
}

export function uploadAvatar(dataUrl: string) {
  return apiRequest(profileSchema, { method: 'PUT', url: apiPaths.avatar, data: { dataUrl } })
}

/** The password is sent once over the simulated connection and never stored by the client. */
export function changePassword(input: ChangePasswordRequest) {
  return apiCommand({ method: 'PUT', url: apiPaths.password, data: input })
}
