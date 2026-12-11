import { defineEventHandler } from '@/shared/realtime'

/** A price or stock change makes every open quote stale: drop them so a new one is requested. */
export const pricingRealtimeHandlers = [
  defineEventHandler('nft.updated', (_event, { queryClient }) => {
    void queryClient.invalidateQueries({
      predicate: (query) => query.queryKey[0] === 'private' && query.queryKey[2] === 'quote',
    })
  }),
]
