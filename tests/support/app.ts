import { test as base, expect, type Page } from '@playwright/test';
import type { Booking } from '../../src/types';

/** The app's clock in every test: Monday 7 January 2030, 10:30 in India */
export const NOW = '2030-01-07T10:30:00+05:30';
export const TODAY = '2030-01-07';

type Body = Record<string, unknown>;
type Reply = { status?: number; body: unknown };
type Handler = (body: Body, url: URL) => Reply;

/** Stands in for the backend. A request with no reply set up fails the test. */
export class Api {
  readonly calls: { route: string; body: Body }[] = [];
  readonly unexpected: string[] = [];
  private handlers = new Map<string, Handler>();

  constructor(private page: Page) {}

  /** Set the reply to a route such as "POST /api/bookings" */
  on(route: string, reply: object | Handler, status = 200) {
    this.handlers.set(route, typeof reply === 'function' ? (reply as Handler) : () => ({ status, body: reply }));
  }

  fail(route: string, status: number, message: string) {
    this.on(route, { message }, status);
  }

  /** The bodies sent to a route */
  sent(route: string) {
    return this.calls.filter((call) => call.route === route).map((call) => call.body);
  }

  async signIn(user: Partial<typeof USER> = {}) {
    this.on('GET /api/auth/me', { user: { ...USER, ...user } });
    await this.page.addInitScript(() => localStorage.setItem('tms_auth', JSON.stringify({ token: 'test-token', user: null })));
  }

  /** What the customer does in Razorpay's window */
  async razorpay(outcome: 'pays' | 'closes') {
    await this.page.route('https://checkout.razorpay.com/**', (route) => route.fulfill({
      contentType: 'text/javascript',
      body: `window.Razorpay = class {
        constructor(options) { this.options = options; }
        open() {
          if (${outcome === 'closes'}) return this.options.modal.ondismiss();
          this.options.handler({ razorpay_order_id: this.options.order_id, razorpay_payment_id: 'pay_1', razorpay_signature: 'sig' });
        }
      };`,
    }));
  }

  async start() {
    await this.page.clock.setFixedTime(NOW);
    await this.page.route((url) => url.hostname !== 'localhost' && url.protocol.startsWith('http'), (route) => route.abort());
    await this.page.route((url) => url.hostname === 'localhost' && url.pathname.startsWith('/api/'), (route) => {
      const request = route.request();
      const url = new URL(request.url());
      const name = `${request.method()} ${url.pathname}`;
      const body = (request.postDataJSON() ?? {}) as Body;
      this.calls.push({ route: name, body });
      const handler = this.handlers.get(name);
      if (!handler) this.unexpected.push(name);
      const reply = handler?.(body, url) ?? { status: 501, body: { message: `No reply set up for ${name}` } };
      return route.fulfill({ status: reply.status ?? 200, json: reply.body });
    });
  }
}

export const test = base.extend<{ api: Api }>({
  api: [async ({ page }, use) => {
    const api = new Api(page);
    const crashes: string[] = [];
    page.on('pageerror', (error) => crashes.push(error.message));
    api.on('GET /api/turfs/public', { turfs: [] });
    await api.start();
    await use(api);
    expect(api.unexpected, 'requests with no reply set up').toEqual([]);
    expect(crashes, 'uncaught errors in the page').toEqual([]);
  }, { auto: true }],
});

export { expect };

export const USER = { id: 'u1', name: 'Asha', email: 'asha@example.com', phone: '9000000001', role: 'user' };

export const TURF = {
  id: 't1', _id: 't1', name: 'Green Park', location: 'Kochi', description: 'Five-a-side', images: ['data:image/gif;base64,R0lGODlhAQABAAAAACw='],
  pricePerHour: 800, operatingHours: { open: '06:00', close: '22:00' }, amenities: ['Parking'], owner: 'o1',
  locationCoordinates: { address: 'Kochi', latitude: 9.93, longitude: 76.26 },
};

export const booking = (changes: Partial<Booking> = {}): Booking => ({
  id: 'b1', turfId: 't1', turfName: 'Green Park', userName: 'Asha', userEmail: 'asha@example.com', userPhone: '9000000001',
  bookingDate: TODAY, startTime: '18:00', endTime: '19:00', totalAmount: 800,
  paymentStatus: 'completed', paymentMethod: 'online', bookingStatus: 'confirmed', createdAt: '2030-01-01T00:00:00Z',
  ...changes,
});
