import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { changePasswordRequestSchema } from '@/contracts/profile'
import { isApiError } from '@/shared/http'
import { useAnnounce } from '@/shared/a11y'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { useChangePassword } from '../mutations'

const passwordFormSchema = changePasswordRequestSchema
  .extend({ confirmation: z.string() })
  .refine((values) => values.newPassword === values.confirmation, {
    path: ['confirmation'],
    message: 'The new passwords do not match',
  })
type PasswordFormValues = z.infer<typeof passwordFormSchema>

/** Password change. Nothing is stored in the browser: the form is cleared after success. */
export function PasswordForm() {
  const change = useChangePassword()
  const announce = useAnnounce()
  const form = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmation: '' },
  })
  const errors = form.formState.errors

  const onSubmit = form.handleSubmit(async ({ currentPassword, newPassword }) => {
    try {
      await change.mutateAsync({ currentPassword, newPassword })
      form.reset()
      announce('Password changed')
    } catch (error) {
      if (isApiError(error) && error.is('VALIDATION_FAILED')) {
        for (const [field, messages] of Object.entries(error.fieldErrors)) {
          if (field === 'currentPassword' || field === 'newPassword')
            form.setError(field, { message: messages[0] })
        }
        return
      }
      form.setError('root', { message: 'Could not change the password. Try again.' })
    }
  })

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex max-w-xl flex-col gap-4"
      aria-busy={change.isPending}
    >
      <h2 className="font-semibold">Password</h2>
      {errors.root?.message && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.message}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="password-current">Current password</Label>
        <Input
          id="password-current"
          type="password"
          autoComplete="current-password"
          aria-invalid={Boolean(errors.currentPassword)}
          {...form.register('currentPassword')}
        />
        {errors.currentPassword && (
          <p className="text-sm text-destructive">{errors.currentPassword.message}</p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password-new">New password</Label>
        <Input
          id="password-new"
          type="password"
          autoComplete="new-password"
          aria-invalid={Boolean(errors.newPassword)}
          {...form.register('newPassword')}
        />
        {errors.newPassword && (
          <p className="text-sm text-destructive">{errors.newPassword.message}</p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password-confirmation">Repeat the new password</Label>
        <Input
          id="password-confirmation"
          type="password"
          autoComplete="new-password"
          aria-invalid={Boolean(errors.confirmation)}
          {...form.register('confirmation')}
        />
        {errors.confirmation && (
          <p className="text-sm text-destructive">{errors.confirmation.message}</p>
        )}
      </div>
      <div>
        <Button type="submit" disabled={change.isPending}>
          {change.isPending ? 'Changing…' : 'Change password'}
        </Button>
      </div>
    </form>
  )
}
