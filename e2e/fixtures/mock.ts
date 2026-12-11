import { test as base, expect, type Page } from '@playwright/test'

type EditionPatch = { id: string; price?: string; available?: number }
type PublishedEvent = { id: string; type: string; version: number }

/**
 * Drives the simulated backend the same way the demo devtools panel does:
 * HTTP calls to /__mock/* from inside the page, handled by MSW. Events
 * therefore reach the UI through socket.io-client, never by touching the
 * app directly.
 */
export class MockControl {
  constructor(private readonly page: Page) {}

  private async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    return this.page.evaluate(
      async ({ method, path, body }) => {
        const response = await fetch(`/__mock${path}`, {
          method,
          headers: body ? { 'Content-Type': 'application/json' } : undefined,
          body: body ? JSON.stringify(body) : undefined,
        })
        if (!response.ok) throw new Error(`/__mock${path} → ${response.status}`)
        return response.json()
      },
      { method, path, body },
    ) as Promise<T>
  }

  /** Opens `path` with the simulated backend reset to `scenario`. */
  async open(path = '/', scenario = 'default') {
    const separator = path.includes('?') ? '&' : '?'
    await this.page.goto(`${path}${separator}scenario=${scenario}`)
    // The reset runs once the mock server boots, which can be after the load event.
    // Wait until it is persisted, or the next navigation may drop it.
    await this.page.waitForFunction(
      (id) => JSON.parse(localStorage.getItem('nft-mock:db') ?? '{}').scenarioId === id,
      scenario,
    )
  }

  async updateNft(nftId: string, editions: Array<EditionPatch>) {
    const { event } = await this.call<{ event: PublishedEvent }>('PATCH', `/nfts/${nftId}`, {
      editions,
    })
    return event
  }

  async replayEvent(eventId: string) {
    await this.call('POST', '/realtime/replay', { eventId })
  }

  async dropRealtime() {
    await this.call('POST', '/realtime/drop')
  }

  /** Waits until socket.io-client reports a live connection. */
  async waitForRealtime() {
    await expect(this.page.getByTestId('realtime-status')).toHaveAttribute(
      'data-status',
      'connected',
    )
  }
}

export const test = base.extend<{ mock: MockControl }>({
  mock: async ({ page }, use) => {
    await use(new MockControl(page))
  },
})

export { expect }
