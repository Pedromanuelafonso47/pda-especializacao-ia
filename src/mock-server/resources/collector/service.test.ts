import { describe, expect, it } from 'vitest'
import { buildInitialState } from '../../fixtures'
import { getScenario } from '../../scenarios/scenarios'
import type { MockState } from '../../db/state'
import { avatarFromDataUrl, getProfile, updateProfile } from './service'

const ANA = 'usr_ana'
const fresh = (): MockState => buildInitialState(getScenario('default'))
const pngOfBytes = (bytes: number) =>
  `data:image/png;base64,${'A'.repeat(Math.ceil((bytes * 4) / 3))}`

describe('avatars', () => {
  it('accepts a PNG, JPEG or WebP up to 1 MB', () => {
    expect(avatarFromDataUrl(pngOfBytes(1_000)).ok).toBe(true)
    expect(avatarFromDataUrl(`data:image/jpeg;base64,${'A'.repeat(8)}`).ok).toBe(true)
    expect(avatarFromDataUrl(`data:image/webp;base64,${'A'.repeat(8)}`).ok).toBe(true)
  })

  it('refuses an image above 1 MB', () => {
    expect(avatarFromDataUrl(pngOfBytes(1_048_577 + 4))).toEqual({ ok: false, reason: 'too-large' })
  })

  it('refuses anything that is not a PNG, JPEG or WebP image', () => {
    expect(avatarFromDataUrl('data:image/svg+xml;base64,AAAA')).toEqual({
      ok: false,
      reason: 'type',
    })
    expect(avatarFromDataUrl('data:text/html;base64,AAAA')).toEqual({ ok: false, reason: 'type' })
  })
})

describe('profile', () => {
  it('updates name and bio and keeps the email', () => {
    const state = fresh()
    updateProfile(state, ANA, { name: 'Ana M.', bio: 'Collects generative art.' })
    expect(getProfile(state, ANA)).toMatchObject({
      name: 'Ana M.',
      bio: 'Collects generative art.',
      email: 'ana@example.test',
    })
  })

  it('starts with an empty bio and no avatar', () => {
    expect(getProfile(fresh(), ANA)).toMatchObject({ bio: '', avatar: null })
  })

  it('keeps the avatar the collector set', () => {
    const state = fresh()
    const result = avatarFromDataUrl(pngOfBytes(100))
    if (!result.ok) throw new Error('avatar rejected')
    updateProfile(state, ANA, { avatar: result.avatar })
    expect(getProfile(state, ANA).avatar?.src).toMatch(/^data:image\/png;base64,/)
  })
})
