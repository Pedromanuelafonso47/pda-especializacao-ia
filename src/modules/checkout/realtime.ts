import { defineEventHandler } from '@/shared/realtime'

/** An order change refreshes the order and, since a confirmed purchase removes lines, the cart. */
export const checkoutRealtimeHandlers = [
  defineEventHandler('order.updated', (_event, { queryClient }) => {
    void queryClient.invalidateQueries({
      predicate: (query) =>
        query.queryKey[0] === 'private' &&
        (query.queryKey[2] === 'order' || query.queryKey[2] === 'cart'),
    })
  }),
]
