import { getRouteApi, Link } from '@tanstack/react-router'
import type { NftDetail } from '@/modules/catalog'
import { AddToCartButton } from '@/modules/cart'
import { FavoriteButton } from '@/modules/favorites'
import { EthAmount } from '@/shared/kernel'
import { cn } from '@/shared/lib/utils'

const route = getRouteApi('/nfts/$nftId')

/**
 * Scaffold version of the detail screen: gallery, info and editions (selected
 * through the URL). Quantity, favorites and add-to-cart arrive with the
 * favorites and cart slices.
 */
export function NftDetailView({ nft }: { nft: NftDetail }) {
  const { edition: editionId } = route.useSearch()
  const selected = nft.editions.find((edition) => edition.id === editionId) ?? nft.editions[0]
  const [cover] = nft.gallery

  return (
    <article
      className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-8 lg:grid-cols-2"
      data-testid="nft-detail"
    >
      {cover && (
        <img
          src={cover.src}
          alt={cover.alt}
          width={cover.width}
          height={cover.height}
          fetchPriority="high"
          className="aspect-square w-full rounded-xl object-cover"
        />
      )}

      <div className="flex flex-col gap-8">
        <header className="flex flex-col gap-3">
          <h1 className="text-4xl font-semibold">{nft.name}</h1>
          <p className="font-mono text-muted-foreground">Created by {nft.creator.name}</p>
        </header>

        <p className="leading-relaxed text-muted-foreground">{nft.description}</p>

        <AddToCartButton nft={nft} />
        <FavoriteButton nft={nft} />

        <section aria-labelledby="editions-title" className="flex flex-col gap-4">
          <h2 id="editions-title" className="text-xl font-semibold">
            Editions
          </h2>
          <ul className="flex flex-col gap-2">
            {nft.editions.map((edition) => {
              const isSelected = edition.id === selected?.id
              return (
                <li key={edition.id}>
                  <Link
                    from="/nfts/$nftId"
                    to="."
                    search={{ edition: edition.id }}
                    replace
                    aria-current={isSelected ? 'true' : undefined}
                    className={cn(
                      'flex items-center justify-between gap-4 rounded-lg border-2 bg-card p-4 font-mono text-sm',
                      isSelected ? 'border-primary' : 'border-transparent',
                    )}
                    data-testid="edition-option"
                  >
                    <span>{edition.name}</span>
                    <span>{EthAmount.format(edition.price)} ETH</span>
                    <span>
                      {edition.available === 0
                        ? 'Sold out'
                        : `${edition.available}/${edition.supply} left`}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </article>
  )
}
