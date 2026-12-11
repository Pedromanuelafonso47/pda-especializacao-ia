import { z } from 'zod'
import { imageRefSchema } from './http'

export const profileSchema = z.object({
  name: z.string(),
  email: z.email(),
  bio: z.string(),
  avatar: imageRefSchema.nullable(),
})
export type Profile = z.infer<typeof profileSchema>

export const updateProfileRequestSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter your name').max(60, 'Use at most 60 characters'),
    bio: z.string().trim().max(280, 'Use at most 280 characters'),
  })
  .partial()
export type UpdateProfileRequest = z.infer<typeof updateProfileRequestSchema>

/** The avatar travels as a data URL; the size and type are checked by the server. */
export const avatarRequestSchema = z.object({ dataUrl: z.string().min(1, 'Choose an image') })

export const changePasswordRequestSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: z.string().min(8, 'At least 8 characters'),
})
export type ChangePasswordRequest = z.infer<typeof changePasswordRequestSchema>
