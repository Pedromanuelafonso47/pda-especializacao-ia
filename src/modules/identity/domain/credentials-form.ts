import { z } from 'zod'

/**
 * Form rules for sign-up and sign-in. They mirror the contract (contracts/identity.ts)
 * with messages a collector can act on. The server validates again, so a
 * mismatch here only means a faster error, never a looser rule.
 */
export const signUpFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must have at least 2 characters')
    .max(60, 'Name must have at most 60 characters'),
  email: z.email('Enter a valid email'),
  password: z
    .string()
    .min(8, 'Password must have at least 8 characters')
    .max(72, 'Password is too long'),
})
export type SignUpFormValues = z.input<typeof signUpFormSchema>

export const signInFormSchema = z.object({
  email: z.email('Enter a valid email'),
  password: z.string().min(1, 'Enter your password'),
})
export type SignInFormValues = z.input<typeof signInFormSchema>
