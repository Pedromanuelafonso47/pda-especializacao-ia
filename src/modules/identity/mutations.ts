import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { AuthResponse, LoginRequest, SignupRequest } from '@/contracts/identity'
import { logIn, logOut, signUp } from './api'
import { identityKeys } from './queries'
import { writeAccessToken } from './session-token'

/**
 * Stores the token and the session, then drops every private cache entry
 * left over from a previous user. The per-user scope ['private', userId]
 * means a sign-in as someone else never shows the earlier user's data.
 */
function useStartSession() {
  const queryClient = useQueryClient()
  return ({ session, accessToken }: AuthResponse) => {
    queryClient.removeQueries({ queryKey: ['private'] })
    writeAccessToken(accessToken)
    queryClient.setQueryData(identityKeys.session, session)
  }
}

export function useSignUp() {
  const startSession = useStartSession()
  return useMutation({
    mutationFn: (input: SignupRequest) => signUp(input),
    onSuccess: startSession,
  })
}

export function useLogIn() {
  const startSession = useStartSession()
  return useMutation({ mutationFn: (input: LoginRequest) => logIn(input), onSuccess: startSession })
}

/** Signs out even if the server call fails: the local session must end either way. */
export function useLogOut() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => logOut(),
    onSettled: () => {
      writeAccessToken(null)
      queryClient.removeQueries({ queryKey: ['private'] })
      queryClient.setQueryData(identityKeys.session, null)
    },
  })
}
