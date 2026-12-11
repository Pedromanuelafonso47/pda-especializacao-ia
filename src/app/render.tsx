import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { identityKeys, readAccessToken, writeAccessToken } from '@/modules/identity'
import { guestCartHeaders } from '@/modules/cart'
import { configureHttp } from '@/shared/http'
import { env } from './env'
import { AppProviders } from './providers'
import { createQueryClient } from './query-client'
import { createAppRealtimeClient } from './realtime'
import { createAppRouter } from './router'

export function renderApp(container: HTMLElement) {
  const queryClient = createQueryClient()
  const router = createAppRouter(queryClient)
  const realtimeClient = createAppRealtimeClient(queryClient)

  configureHttp({
    origin: env.apiOrigin,
    getAccessToken: readAccessToken,
    getExtraHeaders: guestCartHeaders,
    onSessionExpired: () => {
      // Drop every private cache entry and the token, then send the collector
      // to login with enough context to resume where they were.
      writeAccessToken(null)
      queryClient.removeQueries({ queryKey: ['private'] })
      queryClient.setQueryData(identityKeys.session, null)
      const { href, pathname } = router.state.location
      if (pathname !== '/login') {
        void router.navigate({ to: '/login', search: { redirect: href, reason: 'expired' } })
      }
    },
  })

  createRoot(container).render(
    <StrictMode>
      <AppProviders queryClient={queryClient} realtimeClient={realtimeClient}>
        <RouterProvider router={router} />
      </AppProviders>
    </StrictMode>,
  )
}
