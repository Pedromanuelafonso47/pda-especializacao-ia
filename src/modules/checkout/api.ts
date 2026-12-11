import { apiPaths, buildPath } from '@/contracts/http'
import { orderSchema, ORDER_KEY_HEADER, type CreateOrderRequest } from '@/contracts/orders'
import { apiRequest } from '@/shared/http'

/** Sends the attempt's key. Safe to repeat: the server answers with the same order. */
export function createOrder(input: CreateOrderRequest, key: string, signal?: AbortSignal) {
  return apiRequest(orderSchema, {
    method: 'POST',
    url: apiPaths.orders,
    data: input,
    headers: { [ORDER_KEY_HEADER]: key },
    signal,
  })
}

export function fetchOrder(orderId: string, signal?: AbortSignal) {
  return apiRequest(orderSchema, {
    method: 'GET',
    url: buildPath(apiPaths.order, { orderId }),
    signal,
  })
}
