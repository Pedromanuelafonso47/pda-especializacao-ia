import { queryOptions } from '@tanstack/react-query'
import { fetchCart } from './api'

/**
 * The cart is private to whoever owns it: a collector's id, or 'guest' for a visitor.
 * The key carries the owner, so one account never shows another's lines.
 */
export const cartKeys = {
  current: (owner: string) => ['private', owner, 'cart'] as const,
}

export const cartQueryOptions = (owner: string) =>
  queryOptions({
    queryKey: cartKeys.current(owner),
    queryFn: ({ signal }) => fetchCart(signal),
    // The cart changes under other tabs and realtime events: always confirm on mount.
    staleTime: 0,
  })
