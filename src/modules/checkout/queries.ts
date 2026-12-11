import { queryOptions } from '@tanstack/react-query'
import { fetchOrder } from './api'

/** Orders are private to their collector. */
export const orderKeys = {
  all: (userId: string) => ['private', userId, 'order'] as const,
  detail: (userId: string, orderId: string) => ['private', userId, 'order', orderId] as const,
}

export const orderQueryOptions = (userId: string, orderId: string) =>
  queryOptions({
    queryKey: orderKeys.detail(userId, orderId),
    queryFn: ({ signal }) => fetchOrder(orderId, signal),
    staleTime: 0,
    // A pending order is read again until the network settles it (order.updated also arrives).
    refetchInterval: (query) => (query.state.data?.status === 'pending' ? 1_000 : false),
  })
