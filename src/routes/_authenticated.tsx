import { createFileRoute, redirect } from '@tanstack/react-router'
import { readAccessToken, sessionQueryOptions } from '@/modules/identity'

/**
 * Pathless layout guarding every private flow (checkout, orders, profile,
 * wallets). The API still authorizes each request: this only gates the UI.
 */
export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context: { queryClient }, location }) => {
    // A stored token that the server no longer accepts means the session expired.
    const hadToken = readAccessToken() !== null
    const session = await queryClient.ensureQueryData(sessionQueryOptions)
    if (!session) {
      throw redirect({
        to: '/login',
        search: { redirect: location.href, reason: hadToken ? 'expired' : undefined },
      })
    }
    return { session }
  },
})
