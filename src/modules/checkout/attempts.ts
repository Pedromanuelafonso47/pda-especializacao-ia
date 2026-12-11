/**
 * A purchase attempt is the unit of idempotency. Its key, the quote it was
 * made from and the order it produced are kept until the order is terminal, so
 * a resend (after a timeout, a click or a reload) recovers the same order.
 * The content is what the attempt buys and pays with; changing it starts a new attempt.
 */

export type Attempt = {
  content: string
  key: string
  quoteId: string
  quoteVersion: number
  orderId: string | null
}

const STORAGE_KEY = 'nft-marketplace:checkout-attempts'
const KEEP = 10
let memory: Array<Attempt> | null = null

function read(): Array<Attempt> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(parsed) ? (parsed as Array<Attempt>) : []
  } catch {
    // Storage unavailable: attempts still work for this page, they just do not survive a reload.
    return memory ?? []
  }
}

function write(list: Array<Attempt>): void {
  const kept = list.slice(-KEEP)
  memory = kept
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(kept))
  } catch {
    /* in-memory copy is kept above */
  }
}

/** Canonical description of what the attempt buys and pays with. */
export function attemptContent(input: {
  userId: string
  cart: Array<{ lineId: string; quantity: number }>
  couponCode: string | null
  walletId: string
  network: string
  name: string
  email: string
}): string {
  return JSON.stringify([
    input.userId,
    input.cart.map((line) => [line.lineId, line.quantity]),
    input.couponCode,
    input.walletId,
    input.network,
    input.name.trim(),
    input.email.trim().toLowerCase(),
  ])
}

export function findAttempt(content: string): Attempt | undefined {
  return read().find((attempt) => attempt.content === content)
}

export function startAttempt(content: string, quote: { id: string; version: number }): Attempt {
  const existing = findAttempt(content)
  if (existing) return existing
  const attempt: Attempt = {
    content,
    key: crypto.randomUUID(),
    quoteId: quote.id,
    quoteVersion: quote.version,
    orderId: null,
  }
  write([...read().filter((candidate) => candidate.content !== content), attempt])
  return attempt
}

export function attachOrder(content: string, orderId: string): void {
  write(read().map((attempt) => (attempt.content === content ? { ...attempt, orderId } : attempt)))
}

/** Drops the attempt: its quote is stale or the server refused it, so the next confirmation is a new attempt. */
export function forgetAttempt(content: string): void {
  write(read().filter((attempt) => attempt.content !== content))
}

/** A terminal order ends its attempt: a later purchase of the same content is a new one. */
export function forgetOrder(orderId: string): void {
  write(read().filter((attempt) => attempt.orderId !== orderId))
}
