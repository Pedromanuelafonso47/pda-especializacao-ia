import type { ImageRef } from '@/contracts/http'
import type { MockState } from '../../db/state'

export const AVATAR_MAX_BYTES = 1_048_576
const AVATAR_PATTERN = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]*={0,2})$/

export type AvatarCheck =
  { ok: true; avatar: ImageRef } | { ok: false; reason: 'type' | 'too-large' }

/** Validates an avatar sent as a data URL: PNG, JPEG or WebP, at most 1 MB once decoded. */
export function avatarFromDataUrl(dataUrl: string): AvatarCheck {
  const match = AVATAR_PATTERN.exec(dataUrl)
  if (!match) return { ok: false, reason: 'type' }
  const base64 = match[2] ?? ''
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0
  const bytes = (base64.length * 3) / 4 - padding
  if (bytes > AVATAR_MAX_BYTES) return { ok: false, reason: 'too-large' }
  return { ok: true, avatar: { src: dataUrl, alt: 'Collector avatar', width: 256, height: 256 } }
}

export type ProfileRecord = { name: string; email: string; bio: string; avatar: ImageRef | null }

export function getProfile(state: Readonly<MockState>, userId: string): ProfileRecord {
  const user = state.users[userId]!
  return { name: user.name, email: user.email, bio: user.bio ?? '', avatar: user.avatar }
}

/** Changes what the collector edits. The email is not part of the profile update. */
export function updateProfile(
  draft: MockState,
  userId: string,
  patch: Partial<{ name: string; bio: string; avatar: ImageRef | null }>,
): void {
  const user = draft.users[userId]!
  if (patch.name !== undefined) user.name = patch.name
  if (patch.bio !== undefined) user.bio = patch.bio
  if (patch.avatar !== undefined) user.avatar = patch.avatar
}
