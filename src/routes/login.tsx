import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { SignInForm } from '@/modules/identity'

/** Only same-origin paths are accepted as a post-login destination (no open redirect). */
const safeRedirect = z
  .string()
  .refine((value) => value.startsWith('/') && !value.startsWith('//'))
  .optional()
  .catch(undefined)

export const Route = createFileRoute('/login')({
  validateSearch: z.object({
    redirect: safeRedirect,
    reason: z.enum(['expired']).optional().catch(undefined),
  }),
  head: () => ({ meta: [{ title: 'Sign in · NFT Marketplace' }] }),
  component: LoginPage,
})

function LoginPage() {
  const { redirect, reason } = Route.useSearch()
  const navigate = useNavigate()

  return (
    <section className="mx-auto flex max-w-md flex-col gap-6 px-4 py-16 sm:px-8">
      <h1 className="text-3xl font-semibold">Sign in</h1>
      {reason === 'expired' && (
        <p
          role="status"
          aria-label="Session expired"
          className="rounded-md bg-card px-3 py-2 text-sm"
        >
          Your session has expired. Sign in again to continue.
        </p>
      )}
      <SignInForm onSignedIn={() => void navigate({ to: redirect ?? '/' })} />
      <p className="text-sm text-muted-foreground">
        New here?{' '}
        <Link
          to="/signup"
          search={redirect ? { redirect } : undefined}
          className="font-semibold text-primary underline"
        >
          Create account
        </Link>
      </p>
    </section>
  )
}
