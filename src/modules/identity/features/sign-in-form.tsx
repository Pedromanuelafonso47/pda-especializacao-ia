import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { isApiError } from '@/shared/http'
import { signInFormSchema, type SignInFormValues } from '../domain/credentials-form'
import { useLogIn } from '../mutations'

/** Sign-in form. Calls onSignedIn once the session is stored. */
export function SignInForm({ onSignedIn }: { onSignedIn: () => void }) {
  const logIn = useLogIn()
  const form = useForm<SignInFormValues>({
    resolver: zodResolver(signInFormSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await logIn.mutateAsync(values)
      onSignedIn()
    } catch (error) {
      if (isApiError(error) && error.is('UNAUTHENTICATED')) {
        // One generic message on purpose: it never reveals which field was wrong.
        form.setError('root', { message: 'Invalid email or password' })
        return
      }
      form.setError('root', { message: 'Could not sign in. Check your connection and try again.' })
    }
  })

  const errors = form.formState.errors
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-5"
      aria-busy={logIn.isPending}
    >
      {errors.root?.message && (
        <p
          role="alert"
          className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-destructive"
        >
          {errors.root.message}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="sign-in-email">Email</Label>
        <Input
          id="sign-in-email"
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'sign-in-email-error' : undefined}
          {...form.register('email')}
        />
        {errors.email && (
          <p id="sign-in-email-error" className="text-sm text-destructive">
            {errors.email.message}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="sign-in-password">Password</Label>
        <Input
          id="sign-in-password"
          type="password"
          autoComplete="current-password"
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? 'sign-in-password-error' : undefined}
          {...form.register('password')}
        />
        {errors.password && (
          <p id="sign-in-password-error" className="text-sm text-destructive">
            {errors.password.message}
          </p>
        )}
      </div>
      <Button type="submit" disabled={logIn.isPending}>
        Sign in
      </Button>
    </form>
  )
}
