import { createFileRoute } from '@tanstack/react-router'
import { ProfilePage } from '../-profile/profile-page'

export const Route = createFileRoute('/_authenticated/profile')({
  head: () => ({ meta: [{ title: 'Profile · NFT Marketplace' }] }),
  component: () => (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">Profile</h1>
      <ProfilePage />
    </div>
  ),
})
