import type { MockState, SessionRecord, UserRecord } from '../../db/state'

/** Password credential as stored in the simulated database: never the password itself. */
export type PasswordCredential = { salt: string; hash: string }

/** OWASP recommendation for PBKDF2-HMAC-SHA256. Keep in sync with fixtures/identity.ts. */
export const PASSWORD_ITERATIONS = 210_000
export const DEFAULT_SESSION_TTL_MS = 8 * 60 * 60 * 1000

const encoder = new TextEncoder()

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function fromBase64(value: string): Uint8Array {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0))
}

async function derive(password: string, salt: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: PASSWORD_ITERATIONS,
      hash: 'SHA-256',
    },
    key,
    256,
  )
  return new Uint8Array(bits)
}

export async function hashPassword(password: string): Promise<PasswordCredential> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return { salt: toBase64(salt), hash: toBase64(await derive(password, salt)) }
}

/** Constant-time comparison so the check does not leak how much of the hash matched. */
export async function verifyPassword(
  password: string,
  credential: PasswordCredential,
): Promise<boolean> {
  const expected = fromBase64(credential.hash)
  const actual = await derive(password, fromBase64(credential.salt))
  let diff = expected.length ^ actual.length
  for (let index = 0; index < expected.length; index++) {
    diff |= expected[index]! ^ (actual[index] ?? 0)
  }
  return diff === 0
}

const normalizeEmail = (email: string) => email.trim().toLowerCase()

export function findUserByEmail(state: Readonly<MockState>, email: string): UserRecord | undefined {
  const wanted = normalizeEmail(email)
  return Object.values(state.users).find((user) => normalizeEmail(user.email) === wanted)
}

export function addUser(
  draft: MockState,
  input: { id: string; name: string; email: string; credential: PasswordCredential },
): UserRecord {
  const user: UserRecord = {
    id: input.id,
    name: input.name,
    email: normalizeEmail(input.email),
    avatar: null,
  }
  draft.users[user.id] = user
  draft.credentials[user.id] = input.credential
  return user
}

export function createSession(
  draft: MockState,
  userId: string,
  options: { now: number; ttlMs: number; token: string },
): SessionRecord {
  const session: SessionRecord = {
    token: options.token,
    userId,
    expiresAt: new Date(options.now + options.ttlMs).toISOString(),
  }
  draft.sessions[options.token] = session
  return session
}

export function revokeSession(draft: MockState, token: string | null): void {
  if (token) delete draft.sessions[token]
}
