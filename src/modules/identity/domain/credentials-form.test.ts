import { describe, expect, it } from 'vitest'
import { signInFormSchema, signUpFormSchema } from './credentials-form'

const messages = (result: ReturnType<typeof signUpFormSchema.safeParse>) =>
  result.success ? [] : result.error.issues.map((issue) => issue.message)

describe('signUpFormSchema', () => {
  it('accepts a complete, valid account request', () => {
    const result = signUpFormSchema.safeParse({
      name: 'Carla',
      email: 'carla@example.test',
      password: 'carla-demo-2026',
    })
    expect(result.success).toBe(true)
  })

  it('explains each invalid field in plain words', () => {
    expect(
      messages(signUpFormSchema.safeParse({ name: 'A', email: 'nope', password: 'short' })),
    ).toEqual([
      'Name must have at least 2 characters',
      'Enter a valid email',
      'Password must have at least 8 characters',
    ])
  })

  it('trims the name before checking its length', () => {
    const result = signUpFormSchema.safeParse({
      name: '   ',
      email: 'carla@example.test',
      password: 'carla-demo-2026',
    })
    expect(result.success).toBe(false)
  })
})

describe('signInFormSchema', () => {
  it('requires an email and a password', () => {
    const result = signInFormSchema.safeParse({ email: '', password: '' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.message)).toEqual([
        'Enter a valid email',
        'Enter your password',
      ])
    }
  })
})
