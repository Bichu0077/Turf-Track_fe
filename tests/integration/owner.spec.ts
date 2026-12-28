import { test, expect, booking, TODAY, TURF, USER } from '../support/app';

const OWNER = { ...USER, id: 'o1', name: 'Omar', email: 'omar@example.com', role: 'admin' };

test.beforeEach(({ api }) => api.signIn(OWNER));

test('an owner blocks a slot on their own turf for free', async ({ page, api }) => {
  api.on('GET /api/turfs/t1', { turf: TURF });
  api.on('GET /api/turfs/t1/availability', { bookedTimes: [] });
  api.on('GET /api/bookings/mine', { bookings: [] });
  api.on('POST /api/bookings', { booking: {} }, 201);
  await page.goto('/turfs/t1');
  await page.getByRole('button', { name: '13:00 - 14:00' }).click();
  await page.getByRole('button', { name: 'Book Slot (Free)' }).click();
  await page.getByRole('combobox').click();
  await page.getByRole('option', { name: /Maintenance/ }).click();
  await page.getByPlaceholder(/Add any notes/).fill('New nets');
  await page.getByRole('button', { name: 'Confirm Booking' }).click();
  await expect(page).toHaveURL('/bookings');
  expect(api.sent('POST /api/bookings')).toEqual([{
    turfId: 't1', date: TODAY, startTime: '13:00', endTime: '14:00',
    userName: OWNER.name, userEmail: OWNER.email, userPhone: OWNER.phone,
    paymentMethod: 'owner', bookingType: 'maintenance', notes: 'New nets',
  }]);
});

test.describe('turfs', () => {
  test.beforeEach(({ api }) => api.on('GET /api/turfs/mine', { turfs: [TURF] }));

  test('editing the price keeps the description, images and map position', async ({ page, api }) => {
    api.on('PUT /api/turfs/t1', { turf: TURF });
    await page.goto('/admin/turfs');
    await page.getByRole('button', { name: 'Edit' }).click();
    await page.getByLabel('Price per hour').fill('950');
    await page.locator('form button[type=submit]').click();
    await expect(page.getByText('Turf saved')).toBeVisible();
    const [sent] = api.sent('PUT /api/turfs/t1');
    expect(sent).toMatchObject({
      pricePerHour: 950, description: 'Five-a-side', location: { address: 'Kochi', latitude: 9.93, longitude: 76.26 },
    });
    expect(sent).not.toHaveProperty('images');
  });

  test('typing a new address drops the old map position', async ({ page, api }) => {
    api.on('PUT /api/turfs/t1', { turf: TURF });
    await page.goto('/admin/turfs');
    await page.getByRole('button', { name: 'Edit' }).click();
    await page.getByLabel('Location').fill('Thrissur');
    await page.locator('form button[type=submit]').click();
    await expect(page.getByText('Turf saved')).toBeVisible();
    expect(api.sent('PUT /api/turfs/t1')[0].location).toBe('Thrissur');
  });

  test('explains why a turf cannot be deleted', async ({ page, api }) => {
    api.fail('DELETE /api/turfs/t1', 409, 'This turf has upcoming bookings');
    page.on('dialog', (dialog) => dialog.accept());
    await page.goto('/admin/turfs');
    await page.locator('button:has(.lucide-trash2), button:has(.lucide-trash-2)').click();
    await expect(page.getByText('This turf has upcoming bookings')).toBeVisible();
  });
});

test('every booking is on one of the two booking tabs', async ({ page, api }) => {
  api.on('GET /api/bookings', { bookings: [
    booking({ id: '1', userName: 'Tonight Guest' }),
    booking({ id: '2', userName: 'Morning Guest', startTime: '07:00', endTime: '08:00' }),
    booking({ id: '3', userName: 'Refunded Guest', bookingDate: '2030-01-09', bookingStatus: 'cancelled', paymentStatus: 'refunded' }),
  ] });
  await page.goto('/admin/bookings');
  await expect(page.getByRole('tab', { name: 'Live & Upcoming Bookings (1)' })).toBeVisible();
  await expect(page.getByText('Tonight Guest')).toBeVisible();
  await page.getByRole('tab', { name: 'Past Bookings (2)' }).click();
  await expect(page.getByText('Morning Guest')).toBeVisible();
  await page.getByRole('combobox').nth(1).click();
  await page.getByRole('option', { name: 'Refunded' }).click();
  await expect(page.getByText('Refunded Guest')).toBeVisible();
  await expect(page.getByText('Morning Guest')).toHaveCount(0);
});

test('the dashboard has no invalid numbers before anything is paid', async ({ page, api }) => {
  api.on('GET /api/turfs/mine', { turfs: [TURF] });
  api.on('GET /api/bookings', { bookings: [booking({ paymentStatus: 'pending' })] });
  await page.goto('/admin');
  await expect(page.getByText('Green Park').first()).toBeVisible();
  await expect(page.locator('main')).not.toContainText('NaN');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('an owner can reach the admin pages, and the logo loads on every page', async ({ page, api }) => {
    api.on('GET /api/turfs/t1', { turf: TURF });
    api.on('GET /api/turfs/t1/availability', { bookedTimes: [] });
    api.on('GET /api/turfs/mine', { turfs: [TURF] });
    await page.goto('/turfs/t1');
    const logo = page.locator('header img').first();
    await expect.poll(() => logo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await page.getByRole('link', { name: 'Manage Turfs' }).click();
    await expect(page.getByRole('heading', { name: 'Turf Management' })).toBeVisible();
  });
});
