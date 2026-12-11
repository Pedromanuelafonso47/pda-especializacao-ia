import type { MockState, NftRecord } from '../../db/state'

/** Favorites of one collector, most recently added first. Unknown NFTs are skipped. */
export function listFavorites(state: Readonly<MockState>, userId: string): NftRecord[] {
  return (state.favorites[userId] ?? [])
    .map((nftId) => state.nfts[nftId])
    .filter((nft): nft is NftRecord => nft !== undefined)
}

/** Idempotent: adding a favorite that is already there changes nothing. Returns false for an unknown NFT. */
export function addFavorite(draft: MockState, userId: string, nftId: string): boolean {
  if (!draft.nfts[nftId]) return false
  const current = draft.favorites[userId] ?? []
  if (!current.includes(nftId)) draft.favorites[userId] = [nftId, ...current]
  return true
}

/** Idempotent: removing an NFT that is not a favorite changes nothing. */
export function removeFavorite(draft: MockState, userId: string, nftId: string): void {
  const current = draft.favorites[userId]
  if (!current) return
  draft.favorites[userId] = current.filter((id) => id !== nftId)
}
