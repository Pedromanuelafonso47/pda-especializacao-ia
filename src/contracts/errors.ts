import { z } from 'zod'

/**
 * Error codes the API can answer with. The HTTP status carries the class of
 * failure; the code carries the domain meaning the UI branches on.
 */
export const API_ERROR_CODES = [
  'VALIDATION_FAILED', // 422, with fieldErrors
  'UNAUTHENTICATED', // 401, no/invalid credentials
  'SESSION_EXPIRED', // 401, token was valid but expired
  'FORBIDDEN', // 403
  'NOT_FOUND', // 404
  'EMAIL_TAKEN', // 409, sign-up conflict
  'AVAILABILITY_CONFLICT', // 409, edition sold out / not enough supply
  'QUOTE_STALE', // 409, prices/fees changed since the quote
  'IDEMPOTENCY_CONFLICT', // 409, same Idempotency-Key with a different payload
  'COUPON_INVALID', // 422
  'COUPON_EXPIRED', // 422
  'WALLET_DUPLICATE', // 409, the address is already registered for this collector
  'WALLET_LIMIT_REACHED', // 409, a collector has at most a primary and a secondary wallet
  'WALLET_REJECTED', // 409, the wallet refused the connection (simulated)
  'TRANSIENT', // 5xx / 503, safe to retry
] as const

export const apiErrorCodeSchema = z.enum(API_ERROR_CODES)
export type ApiErrorCode = z.infer<typeof apiErrorCodeSchema>

export const apiErrorBodySchema = z.object({
  error: z.object({
    code: apiErrorCodeSchema,
    message: z.string(),
    retryable: z.boolean(),
    fieldErrors: z.record(z.string(), z.array(z.string())).optional(),
  }),
})
export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>
