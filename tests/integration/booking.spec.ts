import { test, expect, TODAY, TURF, USER } from '../support/app';

const slot = (page, hour: number) => page.getByRole('button', { name: `${hour}:00 - ${hour + 1}:00` });

test.beforeEach(({ api }) => {
  api.on('GET /api/turfs/t1', { turf: TURF });
  api.on('GET /api/turfs/t1/availability', { bookedTimes: ['16:00'] });
});

test('the home page lists turfs at every price and searches them', async ({ page, api }) => {
  api.on('GET /api/turfs/public', { turfs: [
    TURF, { ...TURF, id: 't2', _id: 't2', name: 'Budget Turf', pricePerHour: 300 }, { ...TURF, id: 't3', _id: 't3', name: 'Premium Arena', pricePerHour: 2500 },
  ] });
  await page.goto('/');
  await expect(page.getByText('(3 found)')).toBeVisible();
  await page.getByPlaceholder('Search by name, location or amenity').fill('premium');
  await expect(page.getByText('(1 found)')).toBeVisible();
  await expect(page.getByText('Premium Arena')).toBeVisible();
});

test('past and booked slots cannot be chosen', async ({ page }) => {
  await page.goto('/turfs/t1');
  await expect(slot(page, 10)).toBeDisabled();
  await expect(slot(page, 11)).toBeEnabled();
  await expect(slot(page, 16)).toBeDisabled();
});

test('a visitor must sign in to book', async ({ page }) => {
  await page.goto('/turfs/t1');
  await slot(page, 13).click();
  await page.getByRole('button', { name: 'Proceed to Checkout' }).click();
  await expect(page).toHaveURL('/login');
});

test('clicking inside a selection books only what is highlighted', async ({ page, api }) => {
  await api.signIn();
  await page.goto('/turfs/t1');
  await slot(page, 12).click();
  await slot(page, 14).click();
  await expect(page.getByText('Total: ₹2400')).toBeVisible();
  await slot(page, 13).click();
  await expect(page.getByText('Total: ₹800')).toBeVisible();
  await page.getByRole('button', { name: 'Proceed to Checkout' }).click();
  await expect(page.getByText('13:00 - 14:00')).toBeVisible();
});

test.describe('checkout', () => {
  test.beforeEach(async ({ page, api }) => {
    await api.signIn();
    api.on('GET /api/bookings/mine', { bookings: [] });
    api.on('POST /api/payments/create-booking-with-payment', {
      orderId: 'order_1', amount: 160000, currency: 'INR', key: 'rzp_test_dummy', name: 'TurfTrack', description: '', prefill: {}, theme: {},
    });
    await page.goto('/turfs/t1');
    await slot(page, 13).click();
    await slot(page, 14).click();
    await page.getByRole('button', { name: 'Proceed to Checkout' }).click();
    await page.getByLabel('Name').fill(USER.name);
    await page.getByLabel(/Use registered email/).check();
    await page.getByLabel(/Use registered mobile/).check();
  });

  const details = {
    turfId: 't1', date: TODAY, startTime: '13:00', endTime: '15:00', userName: USER.name, userEmail: USER.email, userPhone: USER.phone,
  };
  const payOnline = async (page) => {
    await page.getByRole('button', { name: 'Continue to Payment' }).click();
    await page.getByRole('button', { name: /^Pay .* Now$/ }).click();
  };

  test('books with cash', async ({ page, api }) => {
    api.on('POST /api/bookings', { booking: {} }, 201);
    await page.getByRole('button', { name: 'Continue to Payment' }).click();
    await page.getByRole('radio', { name: /Pay at Turf/ }).click();
    await page.getByRole('button', { name: 'Confirm Booking' }).click();
    await expect(page).toHaveURL('/bookings');
    expect(api.sent('POST /api/bookings')).toEqual([{ ...details, paymentMethod: 'cash' }]);
  });

  test('pays online and confirms the payment with the server', async ({ page, api }) => {
    await api.razorpay('pays');
    api.on('POST /api/payments/verify', { booking: {} });
    await payOnline(page);
    await expect(page).toHaveURL('/bookings');
    expect(api.sent('POST /api/payments/create-booking-with-payment')).toEqual([details]);
    expect(api.sent('POST /api/payments/verify')).toEqual([{
      razorpayResponse: { razorpay_order_id: 'order_1', razorpay_payment_id: 'pay_1', razorpay_signature: 'sig' },
    }]);
  });

  test('closing the payment window books nothing', async ({ page, api }) => {
    await api.razorpay('closes');
    await payOnline(page);
    await expect(page.getByText('You have not been charged')).toBeVisible();
    await expect(page).toHaveURL('/checkout');
    expect(api.sent('POST /api/payments/verify')).toEqual([]);
  });

  test('says the money is being refunded when the slot was taken during payment', async ({ page, api }) => {
    await api.razorpay('pays');
    api.fail('POST /api/payments/verify', 409, 'This slot was just taken. Your payment is being refunded.');
    await payOnline(page);
    await expect(page.getByText('Your payment is being refunded.')).toBeVisible();
  });

  test('reports that Razorpay could not be loaded', async ({ page }) => {
    await payOnline(page);
    await expect(page.getByText('Failed to load Razorpay SDK')).toBeVisible();
  });

  test('shows why a booking was refused', async ({ page, api }) => {
    api.fail('POST /api/payments/create-booking-with-payment', 409, 'Time slot already booked');
    await payOnline(page);
    await expect(page.getByText('Time slot already booked')).toBeVisible();
  });

  test('opening the terms does not submit the booking', async ({ page, context }) => {
    const popup = context.waitForEvent('page');
    await page.getByRole('button', { name: 'Terms & Conditions' }).click();
    await popup;
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});
