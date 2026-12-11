import { apiPaths } from '@/contracts/http'
import { quoteSchema } from '@/contracts/pricing'
import { apiRequest } from '@/shared/http'

/** A quote prices the cart as it stands. Creating one is a POST, but it changes nothing on the server. */
export function createQuote(signal?: AbortSignal) {
  return apiRequest(quoteSchema, { method: 'POST', url: apiPaths.quotes, data: {}, signal })
}
