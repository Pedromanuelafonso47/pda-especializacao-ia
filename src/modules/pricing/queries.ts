import { queryOptions } from '@tanstack/react-query'
import type { Cart } from '@/contracts/cart'
import { createQuote } from './api'

/**
 * The quote is keyed by what it prices: the lines and the coupon. Any change to
 * the cart gives a new key, so a quote is never shown for a different cart.
 */
export function quoteFingerprint(cart: Cart): string {
  const lines = cart.lines.map((line) => `${line.lineId}:${line.quantity}`).join('|')
  return `${lines}#${cart.couponCode ?? ''}`
}

export const quoteKeys = {
  all: (owner: string) => ['private', owner, 'quote'] as const,
  current: (owner: string, cart: Cart) =>
    ['private', owner, 'quote', quoteFingerprint(cart)] as const,
}

export const quoteQueryOptions = (owner: string, cart: Cart) =>
  queryOptions({
    queryKey: quoteKeys.current(owner, cart),
    queryFn: ({ signal }) => createQuote(signal),
    staleTime: 0,
  })
