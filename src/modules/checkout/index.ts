/**
 * Bounded context: Checkout & Orders (Pagamento e pedidos).
 *
 * Owns purchase attempts (idempotency keys), order submission, order
 * recovery after refresh or reconnection, and the receipt. Refreshes orders
 * and the cart on order.updated.
 */
export {
  attemptContent,
  attachOrder,
  findAttempt,
  forgetAttempt,
  forgetOrder,
  startAttempt,
} from './attempts'
export type { Attempt } from './attempts'
export { createOrder, fetchOrder } from './api'
export { orderKeys, orderQueryOptions } from './queries'
export { submitOrder, useSubmitOrder } from './mutations'
export { checkoutRealtimeHandlers } from './realtime'
