import { GUEST_CART_HEADER } from '@/contracts/cart'
import { readAccessToken } from '@/modules/identity'

const STORAGE_KEY = 'nft-marketplace:guest-cart'
const TOKEN = /^[A-Za-z0-9-]{8,80}$/

/**
 * The visitor's cart identifier. Stored locally so the cart survives a refresh.
 * If storage is blocked, a new id per call means the cart lasts only for the page.
 */
export function readGuestCartToken(): string {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored && TOKEN.test(stored)) return stored
    const token = crypto.randomUUID()
    localStorage.setItem(STORAGE_KEY, token)
    return token
  } catch {
    return crypto.randomUUID()
  }
}

/**
 * Sent with every request made without a session, including sign-in, so the
 * server can move the visitor's cart into the collector's cart on login.
 */
export function guestCartHeaders(): Record<string, string> {
  return readAccessToken() ? {} : { [GUEST_CART_HEADER]: readGuestCartToken() }
}
