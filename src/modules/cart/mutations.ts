import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Cart, AddCartItemRequest } from '@/contracts/cart'
import { sessionQueryOptions } from '@/modules/identity'
import { addCartItem, applyCoupon, removeCartItem, removeCoupon, setCartItemQuantity } from './api'
import { cartKeys, cartQueryOptions } from './queries'

/** The owner of the cart on screen: the signed-in collector, or the visitor. */
export function useCartOwner() {
  const session = useQuery(sessionQueryOptions)
  return { ready: session.isSuccess, owner: session.data?.user.id ?? 'guest' }
}

/** Waits for the session before choosing whose cart to show, so a collector never sees a visitor's cart. */
export function useCart() {
  const { ready, owner } = useCartOwner()
  return useQuery({ ...cartQueryOptions(owner), enabled: ready })
}

/**
 * Every cart change goes to the server and the answer replaces the cached cart.
 * The server decides (stock, limits, coupons), so nothing is optimistic here.
 */
function useCartCommand<Input>(run: (input: Input) => Promise<Cart>) {
  const queryClient = useQueryClient()
  const { owner } = useCartOwner()
  return useMutation({
    mutationFn: run,
    onSuccess: (cart) => {
      queryClient.setQueryData(cartKeys.current(owner), cart)
    },
  })
}

export function useAddToCart() {
  return useCartCommand((input: AddCartItemRequest) => addCartItem(input))
}

export function useSetCartQuantity() {
  return useCartCommand(({ lineId, quantity }: { lineId: string; quantity: number }) =>
    setCartItemQuantity(lineId, quantity),
  )
}

export function useRemoveCartLine() {
  return useCartCommand((lineId: string) => removeCartItem(lineId))
}

export function useApplyCoupon() {
  return useCartCommand((code: string) => applyCoupon(code))
}

export function useRemoveCoupon() {
  return useCartCommand(() => removeCoupon())
}
