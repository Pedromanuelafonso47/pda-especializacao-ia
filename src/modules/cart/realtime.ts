import { defineEventHandler } from '@/shared/realtime'

/**
 * A price or stock change can make a line unbuyable: the cart is refetched so
 * the server's view (limits, lines to review) replaces what the screen shows.
 */
export const cartRealtimeHandlers = [
  defineEventHandler('nft.updated', (_event, { queryClient }) => {
    void queryClient.invalidateQueries({
      predicate: (query) => query.queryKey[0] === 'private' && query.queryKey[2] === 'cart',
    })
  }),
]
