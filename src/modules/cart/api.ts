import { cartSchema, type AddCartItemRequest } from '@/contracts/cart'
import { apiPaths, buildPath } from '@/contracts/http'
import { apiRequest } from '@/shared/http'

/** Every cart call returns the whole cart, so the screen always shows the server's view. */
export function fetchCart(signal?: AbortSignal) {
  return apiRequest(cartSchema, { method: 'GET', url: apiPaths.cart, signal })
}

export function addCartItem(input: AddCartItemRequest) {
  return apiRequest(cartSchema, { method: 'POST', url: apiPaths.cartItems, data: input })
}

export function setCartItemQuantity(lineId: string, quantity: number) {
  return apiRequest(cartSchema, {
    method: 'PATCH',
    url: buildPath(apiPaths.cartItem, { lineId }),
    data: { quantity },
  })
}

export function removeCartItem(lineId: string) {
  return apiRequest(cartSchema, { method: 'DELETE', url: buildPath(apiPaths.cartItem, { lineId }) })
}

export function applyCoupon(code: string) {
  return apiRequest(cartSchema, { method: 'PUT', url: apiPaths.cartCoupon, data: { code } })
}

export function removeCoupon() {
  return apiRequest(cartSchema, { method: 'DELETE', url: apiPaths.cartCoupon })
}
