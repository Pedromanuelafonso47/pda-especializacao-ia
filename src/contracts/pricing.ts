import { z } from 'zod'
import { CartLineId, EditionId, NftId, ethDecimalSchema } from '@/shared/kernel'

export const QUOTE_ISSUE_KINDS = [
  'price-changed',
  'insufficient-stock',
  'sold-out',
  'coupon-expired',
] as const

/** Quote = the price the API promises for the cart as it stands. Totals are decimal strings. */
export const quoteSchema = z.object({
  id: z.string().min(1),
  version: z.number().int().min(0),
  lines: z.array(
    z.object({
      lineId: CartLineId,
      nftId: NftId,
      editionId: EditionId,
      quantity: z.number().int().min(1),
      unitPrice: ethDecimalSchema,
      lineTotal: ethDecimalSchema,
      available: z.number().int().min(0),
    }),
  ),
  subtotal: ethDecimalSchema,
  discount: ethDecimalSchema,
  networkFee: ethDecimalSchema,
  total: ethDecimalSchema,
  couponCode: z.string().nullable(),
  issues: z.array(z.object({ lineId: CartLineId, kind: z.enum(QUOTE_ISSUE_KINDS) })),
  expiresAt: z.iso.datetime(),
})
export type Quote = z.infer<typeof quoteSchema>
export type QuoteIssue = Quote['issues'][number]
