import { favoritesResponseSchema } from '@/contracts/favorites'
import { apiPaths, buildPath } from '@/contracts/http'
import { apiCommand, apiRequest } from '@/shared/http'

export function fetchFavorites(signal?: AbortSignal) {
  return apiRequest(favoritesResponseSchema, {
    method: 'GET',
    url: apiPaths.favorites,
    signal,
  })
}

/** Idempotent on the server: repeating it for the same NFT is harmless. */
export function putFavorite(nftId: string) {
  return apiCommand({
    method: 'PUT',
    url: buildPath(apiPaths.favorite, { nftId }),
  })
}

/** Idempotent on the server: removing a non-favorite is harmless. */
export function deleteFavorite(nftId: string) {
  return apiCommand({
    method: 'DELETE',
    url: buildPath(apiPaths.favorite, { nftId }),
  })
}
