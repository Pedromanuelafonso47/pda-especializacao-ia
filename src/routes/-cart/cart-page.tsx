import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import type { Cart, CartLine } from '@/contracts/cart'
import type { Quote, QuoteIssue } from '@/contracts/pricing'
import {
  useApplyCoupon,
  useCart,
  useCartOwner,
  useRemoveCartLine,
  useRemoveCoupon,
  useSetCartQuantity,
} from '@/modules/cart'
import { QuoteSummary, quoteQueryOptions } from '@/modules/pricing'
import { useAnnounce } from '@/shared/a11y'
import { isApiError } from '@/shared/http'
import { EthAmount } from '@/shared/kernel'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'

export function CartPage() {
  const cart = useCart()
  if (cart.isPending) return <p className="text-muted-foreground">Loading your cart…</p>
  if (cart.isError)
    return (
      <p role="alert" className="text-destructive">
        Could not load your cart.
      </p>
    )
  if (cart.data.lines.length === 0) return <EmptyCart />
  return <Filled cart={cart.data} />
}

function EmptyCart() {
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-muted-foreground">Your cart is empty.</p>
      <Link to="/" className="underline">
        Browse the marketplace
      </Link>
    </div>
  )
}

function Filled({ cart }: { cart: Cart }) {
  const { owner, ready } = useCartOwner()
  const quote = useQuery({ ...quoteQueryOptions(owner, cart), enabled: ready })

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <ul className="flex flex-col gap-4" aria-label="Cart items">
        {cart.lines.map((line) => (
          <LineRow key={line.lineId} line={line} issues={quote.data?.issues ?? []} />
        ))}
      </ul>
      <aside className="flex flex-col gap-6">
        <CouponForm appliedCode={cart.couponCode} />
        {quote.isPending && <p className="text-sm text-muted-foreground">Pricing your cart…</p>}
        {quote.isError && (
          <p role="alert" className="text-sm text-destructive">
            Could not price your cart.
          </p>
        )}
        {quote.data && <QuoteBlock quote={quote.data} />}
      </aside>
    </div>
  )
}

function LineRow({ line, issues }: { line: CartLine; issues: Array<QuoteIssue> }) {
  const setQuantity = useSetCartQuantity()
  const remove = useRemoveCartLine()
  const announce = useAnnounce()
  const mine = issues.filter((issue) => issue.lineId === line.lineId)
  const error = setQuantity.error ?? remove.error
  const busy = setQuantity.isPending || remove.isPending

  const change = (quantity: number) =>
    setQuantity.mutate(
      { lineId: line.lineId, quantity },
      { onSuccess: () => announce(`Quantity is now ${quantity}`) },
    )

  return (
    <li className="flex gap-4 rounded-lg border p-4">
      <img
        src={line.image.src}
        alt=""
        width={96}
        height={96}
        className="size-24 rounded-md object-cover"
      />
      <div className="flex flex-1 flex-col gap-2">
        <div>
          <p className="font-semibold">{line.nftName}</p>
          <p className="text-sm text-muted-foreground">
            {line.editionName} · {EthAmount.format(line.unitPrice)} ETH each
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            aria-label={`Decrease quantity of ${line.nftName}`}
            disabled={busy || line.quantity <= 1}
            onClick={() => change(line.quantity - 1)}
          >
            −
          </Button>
          <span aria-live="polite" className="min-w-8 text-center">
            {line.quantity}
          </span>
          <Button
            variant="outline"
            size="sm"
            aria-label={`Increase quantity of ${line.nftName}`}
            disabled={busy || line.quantity >= line.purchaseLimit}
            onClick={() => change(line.quantity + 1)}
          >
            +
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() =>
              remove.mutate(line.lineId, { onSuccess: () => announce(`${line.nftName} removed`) })
            }
          >
            Remove
          </Button>
        </div>
        {mine.map((issue) => (
          <p key={issue.kind} className="text-sm text-amber-700 dark:text-amber-400">
            {issueText(issue.kind, line)}
          </p>
        ))}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {isApiError(error) && error.is('AVAILABILITY_CONFLICT')
              ? 'Not enough units for that quantity.'
              : 'Could not update the cart. Try again.'}
          </p>
        )}
      </div>
    </li>
  )
}

function issueText(kind: QuoteIssue['kind'], line: CartLine): string {
  switch (kind) {
    case 'price-changed':
      return 'The price changed. Review the total before you buy.'
    case 'insufficient-stock':
      return `Only ${line.purchaseLimit} left. Lower the quantity.`
    case 'sold-out':
      return 'Sold out. Remove this item to continue.'
    case 'coupon-expired':
      return 'This coupon has expired.'
  }
}

function CouponForm({ appliedCode }: { appliedCode: string | null }) {
  const [code, setCode] = useState('')
  const apply = useApplyCoupon()
  const remove = useRemoveCoupon()
  const announce = useAnnounce()

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    apply.mutate(code, {
      onSuccess: () => {
        setCode('')
        announce('Coupon applied')
      },
    })
  }

  const message = apply.error
    ? isApiError(apply.error) && apply.error.is('COUPON_EXPIRED')
      ? 'That coupon has expired.'
      : 'That coupon code is not valid.'
    : null

  return (
    <section aria-labelledby="coupon-heading" className="flex flex-col gap-3">
      <h2 id="coupon-heading" className="font-semibold">
        Coupon
      </h2>
      {appliedCode ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm">
            Applied: <strong>{appliedCode}</strong>
          </p>
          <Button
            variant="ghost"
            size="sm"
            disabled={remove.isPending}
            onClick={() =>
              remove.mutate(undefined, { onSuccess: () => announce('Coupon removed') })
            }
          >
            Remove
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-2" noValidate>
          <Label htmlFor="coupon-code">Coupon code</Label>
          <div className="flex gap-2">
            <Input
              id="coupon-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              autoComplete="off"
            />
            <Button
              type="submit"
              variant="outline"
              disabled={apply.isPending || code.trim() === ''}
            >
              Apply
            </Button>
          </div>
          {message && (
            <p role="alert" className="text-sm text-destructive">
              {message}
            </p>
          )}
        </form>
      )}
    </section>
  )
}

function QuoteBlock({ quote }: { quote: Quote }) {
  return (
    <section aria-labelledby="summary-heading" className="flex flex-col gap-3">
      <h2 id="summary-heading" className="font-semibold">
        Summary
      </h2>
      <QuoteSummary quote={quote} />
      {quote.issues.length > 0 && (
        <p className="text-sm text-amber-700 dark:text-amber-400">
          Review the highlighted items before checkout.
        </p>
      )}
    </section>
  )
}
