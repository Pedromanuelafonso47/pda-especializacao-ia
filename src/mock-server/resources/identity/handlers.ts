import { HttpResponse } from 'msw'
import { apiPaths } from '@/contracts/http'
import {
  authResponseSchema,
  loginRequestSchema,
  sessionResponseSchema,
  signupRequestSchema,
} from '@/contracts/identity'
import type { MockState } from '../../db/state'
import type { MockRuntime } from '../../runtime'
import { apiError, contractJson, toFieldErrors } from '../../network/responses'
import { GUEST_CART_HEADER } from '@/contracts/cart'
import { mergeGuestCart } from '../cart/service'
import {
  addUser,
  createSession,
  DEFAULT_SESSION_TTL_MS,
  findUserByEmail,
  hashPassword,
  revokeSession,
  verifyPassword,
} from './service'

export function bearerToken(request: Request): string | null {
  const header = request.headers.get('Authorization')
  return header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : null
}

/** Resolves a token to its live session; expired sessions are reported as such. */
export function findSession(state: MockState, token: string | null, now = Date.now()) {
  if (!token) return { status: 'missing' as const }
  const session = state.sessions[token]
  if (!session) return { status: 'missing' as const }
  if (Date.parse(session.expiresAt) <= now) return { status: 'expired' as const }
  const user = state.users[session.userId]
  return user ? { status: 'active' as const, session, user } : { status: 'missing' as const }
}

/**
 * Resolves the signed-in collector for a request that needs a session.
 * Visitors get 401 UNAUTHENTICATED; expired sessions get 401 SESSION_EXPIRED.
 */
export function requireCollector(
  db: { read: <Result>(selector: (state: Readonly<MockState>) => Result) => Result },
  request: Request,
): { userId: string } | { error: Response } {
  const result = db.read((state) => findSession(state, bearerToken(request)))
  if (result.status === 'expired')
    return { error: apiError(401, 'SESSION_EXPIRED', 'Your session has expired') }
  if (result.status === 'missing')
    return { error: apiError(401, 'UNAUTHENTICATED', 'Not signed in') }
  return { userId: result.user.id }
}

const newId = (prefix: string) => `${prefix}_${crypto.randomUUID().slice(0, 8)}`
const newToken = () => crypto.randomUUID()

export function identityHandlers({ db, route }: MockRuntime) {
  const ttl = () => db.scenario.sessionTtlMs ?? DEFAULT_SESSION_TTL_MS

  return [
    route('GET', apiPaths.session, ({ request }) => {
      const result = db.read((state) => findSession(state, bearerToken(request)))
      if (result.status === 'expired')
        return apiError(401, 'SESSION_EXPIRED', 'Your session has expired')
      if (result.status === 'missing') return apiError(401, 'UNAUTHENTICATED', 'Not signed in')
      return contractJson(sessionResponseSchema, {
        session: { user: result.user, expiresAt: result.session.expiresAt },
      })
    }),

    route('POST', apiPaths.signup, async ({ request }) => {
      const parsed = signupRequestSchema.safeParse(await request.json().catch(() => null))
      if (!parsed.success)
        return apiError(
          422,
          'VALIDATION_FAILED',
          'Check the highlighted fields',
          toFieldErrors(parsed.error),
        )
      const { name, email, password } = parsed.data

      if (db.read((state) => findUserByEmail(state, email)))
        return apiError(409, 'EMAIL_TAKEN', 'This email is already registered', {
          email: ['Email already registered'],
        })

      const credential = await hashPassword(password)
      const token = newToken()
      const created = db.write((draft) => {
        // Checked again inside the write: a concurrent sign-up may have taken the email.
        if (findUserByEmail(draft, email)) return null
        const user = addUser(draft, { id: newId('usr'), name, email, credential })
        const session = createSession(draft, user.id, { now: Date.now(), ttlMs: ttl(), token })
        return { session, user }
      })
      if (!created)
        return apiError(409, 'EMAIL_TAKEN', 'This email is already registered', {
          email: ['Email already registered'],
        })

      return contractJson(
        authResponseSchema,
        {
          session: { user: created.user, expiresAt: created.session.expiresAt },
          accessToken: token,
        },
        { status: 201 },
      )
    }),

    route('POST', apiPaths.login, async ({ request }) => {
      const parsed = loginRequestSchema.safeParse(await request.json().catch(() => null))
      if (!parsed.success)
        return apiError(
          422,
          'VALIDATION_FAILED',
          'Check the highlighted fields',
          toFieldErrors(parsed.error),
        )
      const { email, password } = parsed.data

      const user = db.read((state) => findUserByEmail(state, email))
      const credential = user ? db.read((state) => state.credentials[user.id]) : undefined
      const valid = credential ? await verifyPassword(password, credential) : false
      if (!user || !valid) return apiError(401, 'UNAUTHENTICATED', 'Invalid email or password')

      const token = newToken()
      const session = db.write((draft) =>
        createSession(draft, user.id, { now: Date.now(), ttlMs: ttl(), token }),
      )
      // A visitor's cart moves into the collector's cart at sign-in.
      const guest = request.headers.get(GUEST_CART_HEADER)
      if (guest && /^[A-Za-z0-9-]{8,80}$/.test(guest))
        db.write((draft) => mergeGuestCart(draft, guest, user.id))
      return contractJson(authResponseSchema, {
        session: { user, expiresAt: session.expiresAt },
        accessToken: token,
      })
    }),

    route('POST', apiPaths.logout, ({ request }) => {
      const token = bearerToken(request)
      if (token) db.write((draft) => revokeSession(draft, token))
      return new HttpResponse(null, { status: 204 })
    }),
  ]
}
