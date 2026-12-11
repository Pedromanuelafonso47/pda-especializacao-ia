import { useProfile, ProfileForm, AvatarField, PasswordForm } from '@/modules/collector'

export function ProfilePage() {
  const profile = useProfile()
  if (profile.isPending) return <p className="text-muted-foreground">Loading your profile…</p>
  if (profile.isError)
    return (
      <p role="alert" className="text-destructive">
        Could not load your profile.
      </p>
    )
  const data = profile.data
  return (
    <div className="flex flex-col gap-10">
      <section aria-labelledby="details-heading" className="flex flex-col gap-4">
        <h2 id="details-heading" className="font-semibold">
          Details
        </h2>
        <p className="text-sm text-muted-foreground">{data.email}</p>
        <ProfileForm name={data.name} bio={data.bio} />
      </section>
      <AvatarField avatar={data.avatar} name={data.name} />
      <PasswordForm />
    </div>
  )
}
