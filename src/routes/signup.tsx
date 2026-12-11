import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { SignUpForm } from '@/modules/identity'

export const Route = createFileRoute('/signup')({
  head: () => ({ meta: [{ title: 'Create account · NFT Marketplace' }] }),
  component: SignUpPage,
})

function SignUpPage() {
  const navigate = useNavigate()
  return (
    <section className="mx-auto flex max-w-md flex-col gap-6 px-4 py-16 sm:px-8">
      <h1 className="text-3xl font-semibold">Create account</h1>
      <SignUpForm onSignedUp={() => void navigate({ to: '/' })} />
    </section>
  )
}
