import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import type { Cart } from '@/contracts/cart'
import { createOrderRequestSchema, type CreateOrderRequest } from '@/contracts/orders'
import type { Quote } from '@/contracts/pricing'
import { WALLET_NETWORKS, type Wallet, type WalletNetwork } from '@/contracts/wallets'
import { useCart, useCartOwner } from '@/modules/cart'
import {
  attachOrder,
  attemptContent,
  forgetAttempt,
  forgetOrder,
  orderQueryOptions,
  startAttempt,
  useSubmitOrder,
} from '@/modules/checkout'
import { sessionQueryOptions, type SessionUser } from '@/modules/identity'
import { quoteKeys, quoteQueryOptions, QuoteSummary } from '@/modules/pricing'
import { useConnectWallet, useWallets } from '@/modules/wallets'
import { isApiError } from '@/shared/http'
import { EthAmount } from '@/shared/kernel'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'

type Collector = CreateOrderRequest['collector']
const selectClass = 'rounded-md border bg-background px-3 py-2'

export function CheckoutPage() {
  const cart = useCart()
  const session = useQuery(sessionQueryOptions)
  const wallets = useWallets()

  if (cart.isPending || session.isPending || wallets.isPending)
    return <p className="text-muted-foreground">Loading checkout…</p>
  if (cart.isError || wallets.isError)
    return (
      <p role="alert" className="text-destructive">
        Could not load checkout.
      </p>
    )
  if (!session.data) return null
  if (cart.data.lines.length === 0)
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-muted-foreground">Your cart is empty, so there is nothing to buy.</p>
        <Link to="/cart" className="underline">
          Back to your cart
        </Link>
      </div>
    )
  return <CheckoutForm cart={cart.data} user={session.data.user} wallets={wallets.data} />
}

function CheckoutForm({
  cart,
  user,
  wallets,
}: {
  cart: Cart
  user: SessionUser
  wallets: Array<Wallet>
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { owner, ready } = useCartOwner()
  const quote = useQuery({ ...quoteQueryOptions(owner, cart), enabled: ready })
  const submit = useSubmitOrder()
  const connect = useConnectWallet()
  const [chosenWalletId, setChosenWalletId] = useState<string | null>(null)
  const [chosenNetwork, setChosenNetwork] = useState<WalletNetwork | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const selected =
    wallets.find((wallet) => wallet.id === chosenWalletId) ??
    wallets.find((wallet) => wallet.role === 'primary') ??
    wallets[0]
  const network: WalletNetwork = chosenNetwork ?? selected?.network ?? 'ethereum'
  const onNetwork = selected !== undefined && selected.network === network
  const connected = selected?.connection === 'connected' && onNetwork

  const form = useForm<Collector>({
    resolver: zodResolver(createOrderRequestSchema.shape.collector),
    defaultValues: { name: user.name, email: user.email },
  })
  const errors = form.formState.errors

  const blocking = (quote.data?.issues ?? []).some(
    (issue) => issue.kind === 'sold-out' || issue.kind === 'insufficient-stock',
  )
  const canConfirm = Boolean(quote.data && selected && connected && !blocking && !submit.isPending)

  const onSubmit = form.handleSubmit(async (collector) => {
    if (!quote.data || !selected) return
    setNotice(null)
    const content = attemptContent({
      userId: user.id,
      cart: cart.lines.map((line) => ({ lineId: line.lineId, quantity: line.quantity })),
      couponCode: cart.couponCode,
      walletId: selected.id,
      network,
      name: collector.name,
      email: collector.email,
    })

    try {
      let attempt = startAttempt(content, quote.data)
      if (attempt.orderId) {
        // The same purchase was already sent: resume it, unless that order has ended.
        const previous = await queryClient.fetchQuery(orderQueryOptions(user.id, attempt.orderId))
        if (previous.status !== 'rejected') {
          await navigate({ to: '/orders/$orderId', params: { orderId: previous.id } })
          return
        }
        forgetOrder(attempt.orderId)
        attempt = startAttempt(content, quote.data)
      }

      const order = await submit.mutateAsync({
        input: {
          quoteId: attempt.quoteId,
          quoteVersion: attempt.quoteVersion,
          walletId: selected.id,
          network,
          collector,
        },
        key: attempt.key,
      })
      attachOrder(content, order.id)
      await navigate({ to: '/orders/$orderId', params: { orderId: order.id } })
    } catch (error) {
      const endAttempt = () => forgetAttempt(content)
      setNotice(describeFailure(error, endAttempt))
      if (isApiError(error) && error.is('QUOTE_STALE'))
        await queryClient.invalidateQueries({ queryKey: quoteKeys.all(owner) })
    }
  })

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <form
        onSubmit={onSubmit}
        noValidate
        className="flex flex-col gap-8"
        aria-busy={submit.isPending}
      >
        <section aria-labelledby="details-heading" className="flex flex-col gap-4">
          <h2 id="details-heading" className="font-semibold">
            Your details
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="checkout-name">Name</Label>
              <Input
                id="checkout-name"
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
                {...form.register('name')}
              />
              {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="checkout-email">Email</Label>
              <Input
                id="checkout-email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                {...form.register('email')}
              />
              {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
            </div>
          </div>
        </section>

        <section aria-labelledby="wallet-heading" className="flex flex-col gap-4">
          <h2 id="wallet-heading" className="font-semibold">
            Wallet and network
          </h2>
          {wallets.length === 0 ? (
            <p className="text-sm">
              You need a wallet to pay.{' '}
              <Link to="/wallets" className="underline">
                Add one
              </Link>
              .
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="checkout-wallet">Wallet</Label>
                <select
                  id="checkout-wallet"
                  className={selectClass}
                  value={selected?.id ?? ''}
                  onChange={(event) => {
                    const next = wallets.find((wallet) => wallet.id === event.target.value)
                    setChosenWalletId(event.target.value)
                    setChosenNetwork(next?.network ?? null)
                  }}
                >
                  {wallets.map((wallet) => (
                    <option key={wallet.id} value={wallet.id}>
                      {wallet.label} ({wallet.role})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="checkout-network">Network</Label>
                <select
                  id="checkout-network"
                  className={selectClass}
                  value={network}
                  onChange={(event) => setChosenNetwork(event.target.value as WalletNetwork)}
                >
                  {WALLET_NETWORKS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
          {selected && (
            <div className="flex flex-wrap items-center gap-3">
              <span role="status" className="text-sm">
                {connected
                  ? 'Connected'
                  : onNetwork
                    ? 'Not connected'
                    : `This wallet is on ${selected.network}`}
              </span>
              {!connected && onNetwork && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={connect.isPending}
                  onClick={() => connect.mutate({ walletId: selected.id, network })}
                >
                  {connect.isPending ? 'Connecting…' : 'Connect wallet'}
                </Button>
              )}
              {connect.error && (
                <p role="alert" className="text-sm text-destructive">
                  {isApiError(connect.error) && connect.error.is('WALLET_REJECTED')
                    ? 'The wallet refused the connection. Try again.'
                    : 'Could not connect on this network.'}
                </p>
              )}
            </div>
          )}
        </section>

        <section aria-labelledby="review-heading" className="flex flex-col gap-4">
          <h2 id="review-heading" className="font-semibold">
            Review
          </h2>
          <ul className="flex flex-col gap-2 text-sm">
            {cart.lines.map((line) => (
              <li key={line.lineId}>
                {line.nftName} · {line.editionName} × {line.quantity}
              </li>
            ))}
          </ul>
          {quote.data && <QuoteIssues quote={quote.data} />}
          {notice && (
            <p
              role="alert"
              className="rounded-md border border-destructive/40 px-3 py-2 text-sm text-destructive"
            >
              {notice}
            </p>
          )}
          <div>
            <Button type="submit" disabled={!canConfirm}>
              {submit.isPending
                ? 'Confirming…'
                : quote.data
                  ? `Confirm and pay ${EthAmount.format(quote.data.total)} ETH`
                  : 'Pricing…'}
            </Button>
          </div>
        </section>
      </form>

      <aside className="flex flex-col gap-4">
        <h2 className="font-semibold">Summary</h2>
        {quote.isPending && <p className="text-sm text-muted-foreground">Pricing your cart…</p>}
        {quote.isError && (
          <p role="alert" className="text-sm text-destructive">
            Could not price your cart.
          </p>
        )}
        {quote.data && <QuoteSummary quote={quote.data} />}
      </aside>
    </div>
  )
}

function QuoteIssues({ quote }: { quote: Quote }) {
  if (quote.issues.length === 0) return null
  const kinds = new Set(quote.issues.map((issue) => issue.kind))
  return (
    <div role="status" className="rounded-md border border-amber-500/50 px-3 py-2 text-sm">
      {kinds.has('sold-out') && <p>An item sold out. Remove it from your cart to continue.</p>}
      {kinds.has('insufficient-stock') && (
        <p>Not enough units left for an item. Lower its quantity.</p>
      )}
      {kinds.has('price-changed') && (
        <p>A price changed. The total shown is the one you confirm.</p>
      )}
      {kinds.has('coupon-expired') && <p>Your coupon expired and was not applied.</p>}
    </div>
  )
}

/** What the collector is told. Refusals that end the purchase also end its attempt. */
function describeFailure(error: unknown, endAttempt: () => void): string {
  if (!isApiError(error))
    return 'Could not confirm the order. Confirm again: it will not be charged twice.'
  if (error.is('QUOTE_STALE')) {
    endAttempt()
    return 'The prices or fees changed. Review the new total and confirm again.'
  }
  if (error.is('AVAILABILITY_CONFLICT')) {
    endAttempt()
    return 'An item is no longer available in that quantity. Update your cart.'
  }
  if (error.is('IDEMPOTENCY_CONFLICT')) {
    endAttempt()
    return 'Something in this purchase changed. Confirm again to start a new purchase.'
  }
  if (error.is('VALIDATION_FAILED')) {
    if (error.fieldErrors?.walletId) {
      endAttempt()
      return error.fieldErrors.walletId[0] ?? 'Connect the chosen wallet first.'
    }
    return 'Check your details and try again.'
  }
  if (error.retryable)
    return 'We could not confirm the order. Confirm again: it will not be charged twice.'
  return 'Could not confirm the order. Try again.'
}
