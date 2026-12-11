/**
 * Bounded context: Favorites (Favoritos).
 *
 * Owns the collector's favorite NFTs: query, add, remove. The toggle is the
 * optimistic-update reference (snapshot → rollback on error → invalidate).
 */
export { favoritesKeys, favoritesQueryOptions } from './queries'
export { FavoriteButton } from './features/favorite-button'
