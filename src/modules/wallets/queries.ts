import { queryOptions } from '@tanstack/react-query'
import { fetchWallets } from './api'

/** Wallets are private to their collector: the key carries the owner. */
export const walletKeys = {
  list: (userId: string) => ['private', userId, 'wallets'] as const,
}

export const walletsQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: walletKeys.list(userId),
    queryFn: ({ signal }) => fetchWallets(signal),
    staleTime: 0,
  })
