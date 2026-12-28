import { test, expect, booking } from '../support/app';

test.beforeEach(({ api }) => api.signIn());

test('sorts bookings into active, upcoming and past', async ({ page, api }) => {
  api.on('GET /api/bookings/mine', { bookings: [
    booking({ id: 'live', turfName: 'Live Turf', startTime: '10:00', endTime: '11:00' }),
    booking({ id: 'tonight', turfName: 'Tonight Turf' }),
    booking({ id: 'morning', turfName: 'Morning Turf', startTime: '07:00', endTime: '08:00' }),
    booking({ id: 'gone', turfName: 'Cancelled Turf', bookingDate: '2030-01-09', bookingStatus: 'cancelled', paymentStatus: 'refunded', refundAmount: 800 }),
  ] });
  await page.goto('/bookings');
  await expect(page.getByText('Live Turf')).toBeVisible();
  await expect(page.getByText('Tonight Turf')).toBeVisible();
  await expect(page.getByText('Starts in 7 hours')).toBeVisible();
  await expect(page.getByText('Morning Turf')).toHaveCount(0);
  await page.getByRole('tab').last().click();
  await expect(page.getByText('Morning Turf')).toBeVisible();
  await expect(page.getByText('Cancelled Turf')).toBeVisible();
});

test('pays online for a booking that was to be paid at the turf', async ({ page, api }) => {
  await api.razorpay('pays');
  let paid = false;
  api.on('GET /api/bookings/mine', () => ({ body: { bookings: [booking({ paymentMethod: 'cash', paymentStatus: paid ? 'completed' : 'pending' })] } }));
  api.on('POST /api/payments/b1/pay-later', { paymentDetails: { orderId: 'order_9', amount: 80000, currency: 'INR', key: 'k', prefill: {}, theme: {} } });
  api.on('POST /api/payments/verify', () => { paid = true; return { body: { booking: {} } }; });
  await page.goto('/bookings');
  await page.getByRole('button', { name: 'Pay Online Now' }).click();
  await expect(page.getByText('Payment successful!')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pay Online Now' })).toHaveCount(0);
  expect(api.sent('POST /api/payments/verify')).toHaveLength(1);
});

test('cancels early with a full refund', async ({ page, api }) => {
  api.on('GET /api/bookings/mine', { bookings: [booking({ startTime: '12:30', endTime: '13:30' })] });
  api.on('POST /api/bookings/b1/cancel', { booking: booking({ bookingStatus: 'cancelled', refundAmount: 800 }) });
  await page.goto('/bookings');
  await page.getByRole('button', { name: 'Cancel Booking' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Full Refund', { exact: true })).toBeVisible();
  await dialog.getByLabel(/Cancellation Reason/).fill('Rain');
  await dialog.getByRole('button', { name: 'Cancel Booking' }).click();
  await expect(page.getByText(/₹800.* is being refunded/)).toBeVisible();
  expect(api.sent('POST /api/bookings/b1/cancel')).toEqual([{ reason: 'Rain' }]);
});

test('says so when the refund is still pending', async ({ page, api }) => {
  const cancelled = booking({ bookingStatus: 'cancelled', refundAmount: 800, refundPending: true });
  api.on('GET /api/bookings/mine', () => ({ body: { bookings: [api.sent('POST /api/bookings/b1/cancel').length ? cancelled : booking()] } }));
  api.on('POST /api/bookings/b1/cancel', { booking: cancelled });
  await page.goto('/bookings');
  await page.getByRole('button', { name: 'Cancel Booking' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel Booking' }).click();
  await expect(page.getByText(/Your refund of ₹800.* is pending/)).toBeVisible();
  await page.getByRole('tab', { name: /Past Bookings/ }).click();
  await expect(page.getByText(/Refund pending: we will email you/)).toBeVisible();
});

test('warns that a late cancellation is not refunded', async ({ page, api }) => {
  api.on('GET /api/bookings/mine', { bookings: [booking({ startTime: '12:00', endTime: '13:00' })] });
  await page.goto('/bookings');
  await page.getByRole('button', { name: 'Cancel Booking' }).click();
  await expect(page.getByRole('dialog').getByText('No Refund', { exact: true })).toBeVisible();
});

test.describe('in a browser set to another country', () => {
  test.use({ timezoneId: 'America/New_York' });

  test('the refund rule still follows Indian time', async ({ page, api }) => {
    api.on('GET /api/bookings/mine', { bookings: [booking({ startTime: '12:00', endTime: '13:00' })] });
    await page.goto('/bookings');
    await expect(page.getByText('Starts in 1 hour')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel Booking' }).click();
    await expect(page.getByRole('dialog').getByText('No Refund', { exact: true })).toBeVisible();
  });
});

test('downloads a receipt', async ({ page, api }) => {
  api.on('GET /api/bookings/mine', { bookings: [booking()] });
  await page.goto('/bookings');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download Receipt' }).click();
  expect((await download).suggestedFilename()).toBe('TurfTrack-Receipt-b1.pdf');
});

test('the policy page states the refund rule the app applies', async ({ page }) => {
  await page.goto('/cancellation-refunds');
  await expect(page.getByRole('heading', { name: '2 Hours or More Before' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Less than 2 Hours Before' })).toBeVisible();
  await expect(page.locator('main')).not.toContainText(/75%|50%|Wallet:|free resched/);
});
