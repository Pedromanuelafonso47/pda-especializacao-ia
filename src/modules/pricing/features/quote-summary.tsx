import type { Quote } from '@/contracts/pricing'
import { EthAmount, type EthDecimal } from '@/shared/kernel'

const row = 'flex justify-between gap-4 text-sm'

/** Totals as the API quoted them. Values stay decimal strings until display. */
export function QuoteSummary({ quote }: { quote: Quote }) {
  const eth = (value: EthDecimal) => `${EthAmount.format(value)} ETH`
  return (
    <dl className="flex flex-col gap-2 border-t pt-4" aria-label="Order summary">
      <div className={row}>
        <dt className="text-muted-foreground">Subtotal</dt>
        <dd>{eth(quote.subtotal)}</dd>
      </div>
      {!EthAmount.isZero(quote.discount) && (
        <div className={row}>
          <dt className="text-muted-foreground">
            Discount{quote.couponCode ? ` (${quote.couponCode})` : ''}
          </dt>
          <dd>−{eth(quote.discount)}</dd>
        </div>
      )}
      <div className={row}>
        <dt className="text-muted-foreground">Network fee</dt>
        <dd>{eth(quote.networkFee)}</dd>
      </div>
      <div className={`${row} text-base font-semibold`}>
        <dt>Total</dt>
        <dd>{eth(quote.total)}</dd>
      </div>
    </dl>
  )
}
