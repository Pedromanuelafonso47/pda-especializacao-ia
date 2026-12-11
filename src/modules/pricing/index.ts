/**
 * Bounded context: Pricing (Cotação).
 *
 * Owns the Quote returned by the API (subtotal, discount, network fee, total,
 * issues). A quote is keyed by the cart it prices and is dropped on nft.updated.
 */
export { quoteFingerprint, quoteKeys, quoteQueryOptions } from './queries'
export { createQuote } from './api'
export { pricingRealtimeHandlers } from './realtime'
export { QuoteSummary } from './features/quote-summary'
