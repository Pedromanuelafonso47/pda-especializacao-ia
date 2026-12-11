import { z } from 'zod'
import { nftSummarySchema } from './catalog'

/** GET /me/favorites → 200 { items: NftSummary[] }, most recently added first. */
export const favoritesResponseSchema = z.object({ items: z.array(nftSummarySchema) })
export type FavoritesResponse = z.infer<typeof favoritesResponseSchema>
