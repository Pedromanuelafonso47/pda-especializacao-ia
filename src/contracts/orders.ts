import { z } from 'zod'
import { EditionId, NftId, OrderId, WalletId, ethDecimalSchema } from '@/shared/kernel'
import { walletNetworkSchema } from './wallets'

/** `confirmed` and `rejected` are terminal: an order never leaves them. */
export const ORDER_STATUSES = ['pending', 'confirmed', 'rejected'] as const
export const orderStatusSchema = z.enum(ORDER_STATUSES)
export type OrderStatus = z.infer<typeof orderStatusSchema>

export const TERMINAL_ORDER_STATUSES: ReadonlySet<OrderStatus> = new Set(['confirmed', 'rejected'])

/** Sent with POST /orders. One value per purchase attempt: a retry sends it again, a new attempt does not. */
export const ORDER_KEY_HEADER = 'Idempotency-Key'

export const receiptSchema = z.object({
  items: z.array(
    z.object({
      nftId: NftId,
      editionId: EditionId,
      name: z.string(),
      editionName: z.string(),
      quantity: z.number().int().min(1),
      unitPrice: ethDecimalSchema,
      lineTotal: ethDecimalSchema,
    }),
  ),
  subtotal: ethDecimalSchema,
  discount: ethDecimalSchema,
  networkFee: ethDecimalSchema,
  total: ethDecimalSchema,
  couponCode: z.string().nullable(),
  network: walletNetworkSchema,
  walletAddress: z.string(),
  txHash: z.string(),
  explorerUrl: z.string(),
})
export type Receipt = z.infer<typeof receiptSchema>

/** GET /orders/:orderId and the answer to POST /orders. The receipt exists only once confirmed. */
export const orderSchema = z.object({
  id: OrderId,
  status: orderStatusSchema,
  version: z.number().int().min(0),
  receipt: receiptSchema.nullable(),
  rejectionReason: z.string().nullable(),
})
export type Order = z.infer<typeof orderSchema>

export const createOrderRequestSchema = z.object({
  quoteId: z.string().min(1),
  quoteVersion: z.number().int().min(0),
  walletId: WalletId,
  network: walletNetworkSchema,
  collector: z.object({
    name: z.string().trim().min(1, 'Enter your name'),
    email: z.email('Enter a valid email address'),
  }),
})
export type CreateOrderRequest = z.infer<typeof createOrderRequestSchema>
