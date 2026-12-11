import type { ComponentProps } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { isApiError } from '@/shared/http'
import { signUpFormSchema, type SignUpFormValues } from '../domain/credentials-form'
import { useSignUp } from '../mutations'

/** Account creation. Server field errors are shown next to the field they belong to. */
export function SignUpForm({ onSignedUp }: { onSignedUp: () => void }) {
  const signUp = useSignUp()
  const form = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpFormSchema),
    defaultValues: { name: '', email: '', password: '' },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await signUp.mutateAsync(values)
      onSignedUp()
    } catch (error) {
      if (isApiError(error) && error.is('EMAIL_TAKEN')) {
        form.setError('email', { message: 'This email is already registered' })
        return
      }
      if (isApiError(error) && error.is('VALIDATION_FAILED')) {
        for (const [field, messages] of Object.entries(error.fieldErrors)) {
          if (field === 'name' || field === 'email' || field === 'password') {
            form.setError(field, { message: messages[0] })
          }
        }
        return
      }
      form.setError('root', { message: 'Could not create the account. Try again.' })
    }
  })

  const errors = form.formState.errors
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-5"
      aria-busy={signUp.isPending}
    >
      {errors.root?.message && (
        <p
          role="alert"
          className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-destructive"
        >
          {errors.root.message}
        </p>
      )}
      <Field
        id="sign-up-name"
        label="Name"
        autoComplete="name"
        error={errors.name?.message}
        registration={form.register('name')}
      />
      <Field
        id="sign-up-email"
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        registration={form.register('email')}
      />
      <Field
        id="sign-up-password"
        label="Password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={errors.password?.message}
        registration={form.register('password')}
      />
      <Button type="submit" disabled={signUp.isPending}>
        Create account
      </Button>
    </form>
  )
}

function Field({
  id,
  label,
  error,
  hint,
  registration,
  ...inputProps
}: {
  id: string
  label: string
  error?: string
  hint?: string
  registration: ReturnType<ReturnType<typeof useForm<SignUpFormValues>>['register']>
} & Omit<ComponentProps<'input'>, 'name'>) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy || undefined}
        {...inputProps}
        {...registration}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
