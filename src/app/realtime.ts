import type { QueryClient } from '@tanstack/react-query'
import { cartRealtimeHandlers } from '@/modules/cart'
import { checkoutRealtimeHandlers } from '@/modules/checkout'
import { catalogRealtimeHandlers } from '@/modules/catalog'
import { pricingRealtimeHandlers } from '@/modules/pricing'
import { createRealtimeClient } from '@/shared/realtime'
import { env } from './env'

/** Each bounded context contributes its own event reactions. */
export function createAppRealtimeClient(queryClient: QueryClient) {
  return createRealtimeClient({
    url: env.realtimeUrl,
    queryClient,
    handlers: [
      ...catalogRealtimeHandlers,
      ...cartRealtimeHandlers,
      ...pricingRealtimeHandlers,
      ...checkoutRealtimeHandlers,
    ],
    onDrop: import.meta.env.DEV
      ? (reason, payload) => console.debug(`[realtime] dropped (${reason})`, payload)
      : undefined,
  })
}
