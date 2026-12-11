import { createFileRoute } from '@tanstack/react-router'
import { OrderPage } from '../../-checkout/order-page'

export const Route = createFileRoute('/_authenticated/orders/$orderId')({
  head: () => ({ meta: [{ title: 'Order · NFT Marketplace' }] }),
  component: function OrderRoute() {
    const { orderId } = Route.useParams()
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl font-bold">Order</h1>
        <OrderPage orderId={orderId} />
      </div>
    )
  },
})
