import { useState } from 'react'
import type { NftDetail } from '@/contracts/catalog'
import { EthAmount } from '@/shared/kernel'
import { useAnnounce } from '@/shared/a11y'
import { isApiError } from '@/shared/http'
import { Button } from '@/shared/ui/button'
import { useAddToCart } from '../mutations'

/**
 * Adds one unit of a chosen edition. Visitors can add too: the cart follows
 * their guest token until they sign in. Sold-out editions cannot be chosen.
 */
export function AddToCartButton({ nft }: { nft: NftDetail }) {
  const purchasable = nft.editions.filter((edition) => edition.available > 0)
  const [chosen, setChosen] = useState<string | null>(null)
  const selected = purchasable.find((edition) => edition.id === chosen) ?? purchasable[0]
  const add = useAddToCart()
  const announce = useAnnounce()

  if (purchasable.length === 0) {
    return <p className="text-sm text-muted-foreground">Sold out</p>
  }

  const message = add.error
    ? isApiError(add.error) && add.error.is('AVAILABILITY_CONFLICT')
      ? 'Not enough units left for that edition.'
      : 'Could not add to your cart. Try again.'
    : null

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Edition</span>
          <select
            className="rounded-md border bg-background px-3 py-2"
            value={selected?.id ?? ''}
            onChange={(event) => setChosen(event.target.value)}
          >
            {purchasable.map((edition) => (
              <option key={edition.id} value={edition.id}>
                {edition.name} · {EthAmount.format(edition.price)} ETH · {edition.available} left
              </option>
            ))}
          </select>
        </label>
        <Button
          type="button"
          disabled={add.isPending || !selected}
          onClick={() =>
            add.mutate(
              { nftId: nft.id, editionId: selected!.id, quantity: 1 },
              { onSuccess: () => announce('Added to your cart') },
            )
          }
        >
          {add.isPending ? 'Adding…' : 'Add to cart'}
        </Button>
      </div>
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
    </div>
  )
}
