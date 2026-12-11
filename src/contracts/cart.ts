import { z } from 'zod'
import { CartLineId, EditionId, NftId, ethDecimalSchema } from '@/shared/kernel'
import { imageRefSchema } from './http'

/** Visitors identify their cart with this header; collectors are identified by their session. */
export const GUEST_CART_HEADER = 'X-Guest-Cart'

export const cartLineSchema = z.object({
  lineId: CartLineId,
  nftId: NftId,
  nftName: z.string(),
  image: imageRefSchema,
  editionId: EditionId,
  editionName: z.string(),
  quantity: z.number().int().min(1),
  unitPrice: ethDecimalSchema,
  /** The most this collector may buy now: stock and the per-order limit, whichever is lower. */
  purchaseLimit: z.number().int().min(0),
})
export type CartLine = z.infer<typeof cartLineSchema>

/** Every cart endpoint answers with the whole cart, so the client never has to merge partial state. */
export const cartSchema = z.object({
  lines: z.array(cartLineSchema),
  couponCode: z.string().nullable(),
})
export type Cart = z.infer<typeof cartSchema>

export const addCartItemRequestSchema = z.object({
  nftId: NftId,
  editionId: EditionId,
  quantity: z.number().int().min(1),
})
export type AddCartItemRequest = z.infer<typeof addCartItemRequestSchema>

export const updateCartItemRequestSchema = z.object({ quantity: z.number().int().min(1) })

export const couponRequestSchema = z.object({ code: z.string().trim().min(1, 'Enter a code') })
