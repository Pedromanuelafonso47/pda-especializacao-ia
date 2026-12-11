import { z } from 'zod'
import { WalletId } from '@/shared/kernel'

/** Networks the simulated wallets can sit on. No real chain is contacted. */
export const WALLET_NETWORKS = ['ethereum', 'polygon', 'base'] as const
export const walletNetworkSchema = z.enum(WALLET_NETWORKS)
export type WalletNetwork = z.infer<typeof walletNetworkSchema>

export const WALLET_ROLES = ['primary', 'secondary'] as const
export const walletRoleSchema = z.enum(WALLET_ROLES)
export type WalletRole = z.infer<typeof walletRoleSchema>

/** EVM-style address: 0x followed by 40 hexadecimal digits. */
export const walletAddressSchema = z
  .string()
  .trim()
  .regex(/^0x[0-9a-fA-F]{40}$/, 'Enter a 0x address with 40 hexadecimal characters')

export const walletSchema = z.object({
  id: WalletId,
  label: z.string().min(1).max(40),
  address: walletAddressSchema,
  network: walletNetworkSchema,
  role: walletRoleSchema,
  connection: z.enum(['connected', 'disconnected']),
})
export type Wallet = z.infer<typeof walletSchema>

export const walletsResponseSchema = z.object({ items: z.array(walletSchema) })

export const createWalletRequestSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, 'Enter a name for this wallet')
    .max(40, 'Use at most 40 characters'),
  address: walletAddressSchema,
  network: walletNetworkSchema,
  role: walletRoleSchema,
})
export type CreateWalletRequest = z.infer<typeof createWalletRequestSchema>

export const updateWalletRequestSchema = createWalletRequestSchema.partial()
export type UpdateWalletRequest = z.infer<typeof updateWalletRequestSchema>

export const connectWalletRequestSchema = z.object({ network: walletNetworkSchema })
