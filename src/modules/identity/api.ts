import { apiPaths } from '@/contracts/http'
import {
  authResponseSchema,
  sessionResponseSchema,
  type LoginRequest,
  type Session,
  type SignupRequest,
} from '@/contracts/identity'
import { apiCommand, apiRequest, isApiError } from '@/shared/http'

/** A visitor without a valid session is a normal state, not an error. */
export async function fetchSession(signal?: AbortSignal): Promise<Session | null> {
  try {
    const { session } = await apiRequest(sessionResponseSchema, {
      method: 'GET',
      url: apiPaths.session,
      signal,
    })
    return session
  } catch (error) {
    if (isApiError(error) && error.is('UNAUTHENTICATED', 'SESSION_EXPIRED')) return null
    throw error
  }
}

/** Creates an account. The response carries the session and the bearer token. */
export function signUp(input: SignupRequest, signal?: AbortSignal) {
  return apiRequest(authResponseSchema, {
    method: 'POST',
    url: apiPaths.signup,
    data: input,
    signal,
  })
}

/** Starts a session with email and password. */
export function logIn(input: LoginRequest, signal?: AbortSignal) {
  return apiRequest(authResponseSchema, {
    method: 'POST',
    url: apiPaths.login,
    data: input,
    signal,
  })
}

/** Ends the current session on the server. The local token is cleared by the caller. */
export function logOut(signal?: AbortSignal) {
  return apiCommand({ method: 'POST', url: apiPaths.logout, signal })
}
