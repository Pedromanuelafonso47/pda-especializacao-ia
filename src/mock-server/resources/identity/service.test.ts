import { describe, expect, it } from 'vitest'
import { buildInitialState } from '../../fixtures'
import { SEED_USERS } from '../../fixtures/identity'
import { getScenario } from '../../scenarios/scenarios'
import type { MockState } from '../../db/state'
import {
  addUser,
  createSession,
  findUserByEmail,
  hashPassword,
  revokeSession,
  verifyPassword,
} from './service'

const fresh = (): MockState => buildInitialState(getScenario('default'))
const HOUR = 60 * 60 * 1000

describe('password hashing', () => {
  it('verifies the password it was hashed from', async () => {
    const credential = await hashPassword('correct-horse-battery')
    expect(await verifyPassword('correct-horse-battery', credential)).toBe(true)
  })

  it('rejects any other password', async () => {
    const credential = await hashPassword('correct-horse-battery')
    expect(await verifyPassword('wrong-password', credential)).toBe(false)
  })

  it('never stores the password itself', async () => {
    const credential = await hashPassword('correct-horse-battery')
    expect(JSON.stringify(credential)).not.toContain('correct-horse-battery')
  })

  it('uses a fresh salt for each hash of the same password', async () => {
    const first = await hashPassword('same-password')
    const second = await hashPassword('same-password')
    expect(first.salt).not.toBe(second.salt)
    expect(first.hash).not.toBe(second.hash)
  })
})

describe('seeded collectors', () => {
  it('exist as two test users in the default scenario', () => {
    expect(SEED_USERS).toHaveLength(2)
    const state = fresh()
    for (const seed of SEED_USERS) {
      expect(state.users[seed.id]).toMatchObject({ email: seed.email })
      expect(state.credentials[seed.id]).toBeDefined()
    }
  })

  it('keep the precomputed credentials consistent with their documented passwords', async () => {
    const state = fresh()
    for (const seed of SEED_USERS) {
      const credential = state.credentials[seed.id]!
      expect(await verifyPassword(seed.password, credential)).toBe(true)
    }
  })

  it('store no plain-text password on the user record', () => {
    const state = fresh()
    for (const seed of SEED_USERS) {
      expect(JSON.stringify(state.users[seed.id])).not.toContain(seed.password)
    }
  })
})

describe('findUserByEmail', () => {
  it('matches case-insensitively and ignores surrounding spaces', () => {
    const state = fresh()
    const seed = SEED_USERS[0]!
    expect(findUserByEmail(state, `  ${seed.email.toUpperCase()} `)?.id).toBe(seed.id)
  })

  it('returns undefined for an unknown email', () => {
    expect(findUserByEmail(fresh(), 'nobody@example.test')).toBeUndefined()
  })
})

describe('addUser', () => {
  it('creates a user with a credential and no password field', async () => {
    const state = fresh()
    const credential = await hashPassword('new-collector-2026')
    const user = addUser(state, {
      name: 'Carla',
      email: 'carla@example.test',
      credential,
      id: 'usr_test_carla',
    })
    expect(user).toEqual({
      id: 'usr_test_carla',
      name: 'Carla',
      email: 'carla@example.test',
      avatar: null,
    })
    expect(state.credentials['usr_test_carla']).toEqual(credential)
  })
})

describe('sessions', () => {
  it('expire after the given time-to-live', () => {
    const state = fresh()
    const now = Date.parse('2026-12-11T12:00:00.000Z')
    const session = createSession(state, SEED_USERS[0]!.id, {
      now,
      ttlMs: 8 * HOUR,
      token: 'tok-1',
    })
    expect(session.expiresAt).toBe('2026-12-11T20:00:00.000Z')
    expect(state.sessions['tok-1']).toEqual(session)
  })

  it('are removed by revokeSession, so the token stops working', () => {
    const state = fresh()
    createSession(state, SEED_USERS[0]!.id, { now: Date.now(), ttlMs: HOUR, token: 'tok-2' })
    revokeSession(state, 'tok-2')
    expect(state.sessions['tok-2']).toBeUndefined()
  })

  it('revokeSession ignores unknown and missing tokens', () => {
    const state = fresh()
    expect(() => revokeSession(state, null)).not.toThrow()
    expect(() => revokeSession(state, 'nope')).not.toThrow()
  })
})
