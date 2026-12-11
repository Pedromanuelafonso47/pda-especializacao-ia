import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useEffect } from 'react'
import type { Order } from '@/contracts/orders'
import { forgetOrder, orderQueryOptions } from '@/modules/checkout'
import { sessionQueryOptions } from '@/modules/identity'
import { isApiError } from '@/shared/http'
import { EthAmount } from '@/shared/kernel'
import { Button } from '@/shared/ui/button'

/** Shows a purchase by its id. Works after a refresh: the order is read from the server. */
export function OrderPage({ orderId }: { orderId: string }) {
  const session = useQuery(sessionQueryOptions)
  const userId = session.data?.user.id ?? ''
  const order = useQuery({ ...orderQueryOptions(userId, orderId), enabled: userId !== '' })

  useEffect(() => {
    if (order.data && order.data.status !== 'pending') forgetOrder(orderId)
  }, [order.data, orderId])

  if (order.isPending) return <p className="text-muted-foreground">Loading your order…</p>
  if (order.isError) return <OrderError error={order.error} />
  return <OrderState order={order.data} />
}

function OrderError({ error }: { error: unknown }) {
  const message =
    isApiError(error) && error.is('FORBIDDEN')
      ? 'This order belongs to another account.'
      : isApiError(error) && error.is('NOT_FOUND')
        ? 'We could not find this order.'
        : 'Could not load your order. Try again.'
  return (
    <p role="alert" className="text-destructive">
      {message}
    </p>
  )
}

function OrderState({ order }: { order: Order }) {
  if (order.status === 'pending') {
    return (
      <div className="flex flex-col gap-3">
        <p role="status" className="font-semibold">
          Waiting for the network to confirm your payment…
        </p>
        <p className="text-sm text-muted-foreground">
          Your order is kept. You can leave this page and come back.
        </p>
      </div>
    )
  }
  if (order.status === 'rejected') {
    return (
      <div className="flex flex-col gap-3">
        <p role="alert" className="font-semibold text-destructive">
          The payment was not confirmed.
        </p>
        {order.rejectionReason && <p className="text-sm">{order.rejectionReason}</p>}
        <p className="text-sm text-muted-foreground">Your cart is unchanged.</p>
        <Link to="/cart" className="underline">
          Back to your cart
        </Link>
      </div>
    )
  }
  const receipt = order.receipt
  if (!receipt) return <p role="alert">This order has no receipt.</p>
  return (
    <article aria-labelledby="receipt-heading" className="flex max-w-2xl flex-col gap-6">
      <div>
        <p role="status" className="font-semibold text-emerald-600 dark:text-emerald-400">
          Payment confirmed
        </p>
        <h2 id="receipt-heading" className="text-lg font-semibold">
          Receipt
        </h2>
      </div>
      <ul className="flex flex-col gap-2 text-sm">
        {receipt.items.map((item) => (
          <li key={`${item.nftId}-${item.editionId}`} className="flex justify-between gap-4">
            <span>
              {item.name} · {item.editionName} × {item.quantity}
            </span>
            <span>{EthAmount.format(item.lineTotal)} ETH</span>
          </li>
        ))}
      </ul>
      <dl className="flex flex-col gap-2 border-t pt-4 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd>{EthAmount.format(receipt.subtotal)} ETH</dd>
        </div>
        {!EthAmount.isZero(receipt.discount) && (
          <div className="flex justify-between">
            <dt className="text-muted-foreground">
              Discount{receipt.couponCode ? ` (${receipt.couponCode})` : ''}
            </dt>
            <dd>−{EthAmount.format(receipt.discount)} ETH</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Network fee</dt>
          <dd>{EthAmount.format(receipt.networkFee)} ETH</dd>
        </div>
        <div className="flex justify-between font-semibold">
          <dt>Total</dt>
          <dd>{EthAmount.format(receipt.total)} ETH</dd>
        </div>
      </dl>
      <dl className="flex flex-col gap-2 text-sm">
        <div>
          <dt className="text-muted-foreground">Network</dt>
          <dd className="capitalize">{receipt.network}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Transaction</dt>
          <dd className="font-mono text-xs break-all">{receipt.txHash}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-3">
        <a href={receipt.explorerUrl} target="_blank" rel="noreferrer" className="underline">
          View on explorer (simulated)
        </a>
        <Button asChild variant="ghost">
          <Link to="/">Back to the marketplace</Link>
        </Button>
      </div>
    </article>
  )
}
