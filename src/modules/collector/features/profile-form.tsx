import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { updateProfileRequestSchema, type UpdateProfileRequest } from '@/contracts/profile'
import { isApiError } from '@/shared/http'
import { useAnnounce } from '@/shared/a11y'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { useUpdateProfile } from '../mutations'

/** Name and bio. Server field errors appear next to their field. */
export function ProfileForm({ name, bio }: { name: string; bio: string }) {
  const update = useUpdateProfile()
  const announce = useAnnounce()
  const form = useForm<UpdateProfileRequest>({
    resolver: zodResolver(updateProfileRequestSchema),
    defaultValues: { name, bio },
  })
  const errors = form.formState.errors

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const saved = await update.mutateAsync(values)
      form.reset({ name: saved.name, bio: saved.bio })
      announce('Profile saved')
    } catch (error) {
      if (isApiError(error) && error.is('VALIDATION_FAILED')) {
        for (const [field, messages] of Object.entries(error.fieldErrors)) {
          if (field === 'name' || field === 'bio') form.setError(field, { message: messages[0] })
        }
        return
      }
      form.setError('root', { message: 'Could not save your profile. Try again.' })
    }
  })

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex max-w-xl flex-col gap-4"
      aria-busy={update.isPending}
    >
      {errors.root?.message && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.message}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="profile-name">Name</Label>
        <Input
          id="profile-name"
          autoComplete="name"
          aria-invalid={Boolean(errors.name)}
          {...form.register('name')}
        />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="profile-bio">Bio</Label>
        <textarea
          id="profile-bio"
          rows={3}
          className="rounded-md border bg-background px-3 py-2"
          aria-invalid={Boolean(errors.bio)}
          {...form.register('bio')}
        />
        {errors.bio && <p className="text-sm text-destructive">{errors.bio.message}</p>}
      </div>
      <div>
        <Button type="submit" disabled={update.isPending}>
          {update.isPending ? 'Saving…' : 'Save profile'}
        </Button>
      </div>
    </form>
  )
}
