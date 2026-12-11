import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ChangePasswordRequest, UpdateProfileRequest } from '@/contracts/profile'
import { identityKeys, sessionQueryOptions } from '@/modules/identity'
import { changePassword, updateProfile, uploadAvatar } from './api'
import { profileKeys, profileQueryOptions } from './queries'

function useCollectorId(): string {
  const session = useQuery(sessionQueryOptions)
  return session.data?.user.id ?? ''
}

export function useProfile() {
  const userId = useCollectorId()
  return useQuery({ ...profileQueryOptions(userId), enabled: userId !== '' })
}

/**
 * Name and avatar also appear in the session (the header), so a saved profile
 * refreshes the session as well. The server answer replaces the cached profile.
 */
function useProfileCommand<Input, Output extends { name: string }>(
  run: (input: Input) => Promise<Output>,
) {
  const queryClient = useQueryClient()
  const userId = useCollectorId()
  return useMutation({
    mutationFn: run,
    onSuccess: (profile) => {
      queryClient.setQueryData(profileKeys.detail(userId), profile)
      void queryClient.invalidateQueries({ queryKey: identityKeys.session })
    },
  })
}

export function useUpdateProfile() {
  return useProfileCommand((input: UpdateProfileRequest) => updateProfile(input))
}

export function useUploadAvatar() {
  return useProfileCommand((dataUrl: string) => uploadAvatar(dataUrl))
}

/** Changing the password keeps the session: the collector is not asked to sign in again. */
export function useChangePassword() {
  return useMutation({
    mutationFn: (input: ChangePasswordRequest) => changePassword(input),
  })
}
