import { z } from 'zod'

/** Every REST resource lives under this prefix, on the app origin by default. */
export const API_PREFIX = '/api/v1'

/**
 * REST paths, written as patterns so both sides share one source of truth:
 * the client fills them with `buildPath`, MSW handlers match them as-is.
 */
export const apiPaths = {
  // identity
  session: '/auth/session',
  login: '/auth/login',
  signup: '/auth/signup',
  logout: '/auth/logout',
  // catalog
  nfts: '/nfts',
  nftHighlights: '/nfts/highlights',
  nft: '/nfts/:nftId',
  // favorites
  favorites: '/me/favorites',
  favorite: '/me/favorites/:nftId',
  // cart and pricing
  cart: '/cart',
  cartItems: '/cart/items',
  cartItem: '/cart/items/:lineId',
  cartCoupon: '/cart/coupon',
  quotes: '/quotes',
  // wallets
  wallets: '/me/wallets',
  wallet: '/me/wallets/:walletId',
  walletConnection: '/me/wallets/:walletId/connect',
  // orders
  orders: '/orders',
  order: '/orders/:orderId',
  // profile
  profile: '/me/profile',
  avatar: '/me/avatar',
  password: '/me/password',
} as const

export type ApiPath = (typeof apiPaths)[keyof typeof apiPaths]

type PathParams<Path extends string> = Path extends `${string}:${infer Param}/${infer Rest}`
  ? { [K in Param | keyof PathParams<`/${Rest}`>]: string }
  : Path extends `${string}:${infer Param}`
    ? { [K in Param]: string }
    : Record<never, never>

export function buildPath<Path extends ApiPath>(path: Path, params: PathParams<Path>): string {
  return path.replace(/:(\w+)/g, (_, key: string) =>
    encodeURIComponent((params as Record<string, string>)[key] ?? ''),
  )
}

/** Paginated list envelope used by every list endpoint. */
export const pageOf = <Item extends z.ZodType>(item: Item) =>
  z.object({
    items: z.array(item),
    page: z.number().int().min(1),
    pageSize: z.number().int().min(1),
    totalItems: z.number().int().min(0),
    totalPages: z.number().int().min(0),
  })

export const imageRefSchema = z.object({
  src: z.string().min(1),
  alt: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
})
export type ImageRef = z.infer<typeof imageRefSchema>
