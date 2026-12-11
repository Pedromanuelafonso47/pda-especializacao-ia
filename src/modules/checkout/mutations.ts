import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateOrderRequest, Order } from '@/contracts/orders'
import { sessionQueryOptions } from '@/modules/identity'
import { isApiError } from '@/shared/http'
import { createOrder } from './api'
import { orderKeys } from './queries'

/** Retries only the failures that may have lost the answer; the key makes each retry safe. */
const RESENDS = 2

export async function submitOrder(input: CreateOrderRequest, key: string): Promise<Order> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await createOrder(input, key)
    } catch (error) {
      if (isApiError(error) && error.retryable && attempt < RESENDS) continue
      throw error
    }
  }
}

export function useSubmitOrder() {
  const queryClient = useQueryClient()
  const session = useQuery(sessionQueryOptions)
  const userId = session.data?.user.id ?? ''
  return useMutation({
    mutationFn: ({ input, key }: { input: CreateOrderRequest; key: string }) =>
      submitOrder(input, key),
    onSuccess: (order) => {
      queryClient.setQueryData(orderKeys.detail(userId, order.id), order)
    },
  })
}
