import { HttpResponse } from 'msw'
import { apiPaths } from '@/contracts/http'
import {
  profileSchema,
  updateProfileRequestSchema,
  avatarRequestSchema,
  changePasswordRequestSchema,
} from '@/contracts/profile'
import type { MockRuntime } from '../../runtime'
import { apiError, contractJson, toFieldErrors } from '../../network/responses'
import { hashPassword, verifyPassword } from '../identity/service'
import { requireCollector } from '../identity/handlers'
import { avatarFromDataUrl, getProfile, updateProfile } from './service'
import type { ZodError } from 'zod'

const invalid = (error: ZodError) =>
  apiError(422, 'VALIDATION_FAILED', 'Check the highlighted fields', toFieldErrors(error))

export function collectorHandlers({ db, route }: MockRuntime) {
  return [
    route('GET', apiPaths.profile, ({ request }) => {
      const who = requireCollector(db, request)
      if ('error' in who) return who.error
      return contractJson(
        profileSchema,
        db.read((state) => getProfile(state, who.userId)),
      )
    }),

    route('PATCH', apiPaths.profile, async ({ request }) => {
      const who = requireCollector(db, request)
      if ('error' in who) return who.error
      const parsed = updateProfileRequestSchema.safeParse(await request.json().catch(() => null))
      if (!parsed.success) return invalid(parsed.error)
      db.write((draft) => updateProfile(draft, who.userId, parsed.data))
      return contractJson(
        profileSchema,
        db.read((state) => getProfile(state, who.userId)),
      )
    }),

    route('PUT', apiPaths.avatar, async ({ request }) => {
      const who = requireCollector(db, request)
      if ('error' in who) return who.error
      const parsed = avatarRequestSchema.safeParse(await request.json().catch(() => null))
      if (!parsed.success) return invalid(parsed.error)
      const check = avatarFromDataUrl(parsed.data.dataUrl)
      if (!check.ok)
        return apiError(422, 'VALIDATION_FAILED', 'That image cannot be used', {
          dataUrl: [
            check.reason === 'too-large'
              ? 'Use an image of 1 MB or smaller'
              : 'Use a PNG, JPEG or WebP image',
          ],
        })
      db.write((draft) => updateProfile(draft, who.userId, { avatar: check.avatar }))
      return contractJson(
        profileSchema,
        db.read((state) => getProfile(state, who.userId)),
      )
    }),

    route('PUT', apiPaths.password, async ({ request }) => {
      const who = requireCollector(db, request)
      if ('error' in who) return who.error
      const parsed = changePasswordRequestSchema.safeParse(await request.json().catch(() => null))
      if (!parsed.success) return invalid(parsed.error)
      const { currentPassword, newPassword } = parsed.data

      const credential = db.read((state) => state.credentials[who.userId])
      const matches = credential ? await verifyPassword(currentPassword, credential) : false
      if (!matches)
        return apiError(422, 'VALIDATION_FAILED', 'Check the highlighted fields', {
          currentPassword: ['Your current password is incorrect'],
        })
      if (newPassword === currentPassword)
        return apiError(422, 'VALIDATION_FAILED', 'Check the highlighted fields', {
          newPassword: ['Choose a different password'],
        })

      const next = await hashPassword(newPassword)
      db.write((draft) => {
        draft.credentials[who.userId] = next
      })
      return new HttpResponse(null, { status: 204 })
    }),
  ]
}
