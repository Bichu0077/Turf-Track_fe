import { test, expect, TURF } from '../support/app';

test.beforeEach(async ({ page, api }) => {
  await api.signIn({ role: 'superadmin' });
  api.on('GET /api/superadmin/overview', { stats: {
    totalBookings: 12, todayBookings: 1, totalRevenue: '9000.00', todayRevenue: '800.00', activeTurfs: 7, totalUsers: 5, turfOwners: 2, regularUsers: 3,
  } });
  await page.goto('/');
});

test('starts on the overview', async ({ page }) => {
  await expect(page).toHaveURL('/superadmin');
  await expect(page.getByText('₹9000.00', { exact: true })).toBeVisible();
});

test('lists turfs with their address', async ({ page, api }) => {
  api.on('GET /api/superadmin/turfs', { turfs: [{ ...TURF, ownerName: 'Omar', ownerEmail: 'omar@example.com', createdAt: '2030-01-01' }] });
  await page.getByRole('tab', { name: 'Turfs' }).click();
  await expect(page.getByRole('cell', { name: 'Kochi' })).toBeVisible();
});

test('marks exactly the listed bookings as paid', async ({ page, api }) => {
  let status = 409;
  const transfer = { turfOwnerId: 'o1', turfOwnerName: 'Omar', turfOwnerEmail: 'omar@example.com', totalEarnings: 1600, netAmount: 1600, bookings: [{ id: 'b1' }, { id: 'b2' }] };
  api.on('GET /api/superadmin/pending-transfers', () => ({ body: { transfers: api.sent('POST /api/superadmin/mark-owner-paid').length > 1 ? [] : [transfer] } }));
  api.on('POST /api/superadmin/mark-owner-paid', () => ({ status, body: { message: 'The bookings owed have changed' } }));
  await page.getByRole('tab', { name: 'Fund Transfers' }).click();
  await page.getByRole('button', { name: 'Mark as Paid' }).click();
  await expect(page.getByText('The bookings owed have changed').first()).toBeVisible();
  status = 200;
  await page.getByRole('button', { name: 'Mark as Paid' }).click();
  await expect(page.getByText('Owner marked as paid successfully.').first()).toBeVisible();
  await expect(page.getByText('omar@example.com')).toHaveCount(0);
  expect(api.sent('POST /api/superadmin/mark-owner-paid')).toEqual(Array(2).fill({ ownerId: 'o1', bookingIds: ['b1', 'b2'] }));
});
