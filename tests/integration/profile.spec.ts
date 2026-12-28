import { test, expect, USER } from '../support/app';

test.beforeEach(async ({ page, api }) => {
  await api.signIn();
  await page.goto('/profile');
});

test('saves profile changes', async ({ page, api }) => {
  api.on('PUT /api/auth/me', (body) => ({ body: { profile: { ...USER, ...body } } }));
  await page.getByRole('button', { name: /Edit/ }).first().click();
  await expect(page.locator('#profile-email')).not.toBeEditable();
  await page.locator('#profile-name').fill('Asha K');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.getByText('Profile updated successfully!')).toBeVisible();
  const [sent] = api.sent('PUT /api/auth/me');
  expect(sent.name).toBe('Asha K');
  expect(sent).not.toHaveProperty('email');
});

test('changes the email with the password and a code', async ({ page, api }) => {
  api.on('POST /api/auth/me/email', ({ currentPassword }) => (currentPassword === 'secret123'
    ? { status: 201, body: { transactionId: 'tx3' } }
    : { status: 400, body: { message: 'Current password is incorrect' } }));
  api.on('POST /api/auth/me/email/verify', { message: 'Email changed' });
  await page.getByRole('button', { name: /Edit/ }).first().click();
  await page.getByRole('button', { name: 'Change email' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('New email').fill('new@example.com');
  await dialog.getByLabel('Current password').fill('wrong');
  await dialog.getByRole('button', { name: 'Send code' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Current password is incorrect');
  await dialog.getByLabel('Current password').fill('secret123');
  await dialog.getByRole('button', { name: 'Send code' }).click();
  await dialog.getByLabel('Code').fill('123456');
  await dialog.getByRole('button', { name: 'Confirm new email' }).click();
  await expect(page.getByText('Email changed successfully!')).toBeVisible();
  expect(api.sent('POST /api/auth/me/email/verify')).toEqual([{ transactionId: 'tx3', code: '123456' }]);
});

test('shows recent activity', async ({ page, api }) => {
  api.on('GET /api/auth/activity', { activities: [
    { id: 'a1', type: 'profile_update', message: 'Updated profile information', details: { fields: ['phone'] }, createdAt: '2030-01-06T00:00:00Z' },
  ] });
  await page.getByRole('button', { name: 'View Activity' }).click();
  await expect(page.getByRole('dialog').getByText('Phone Number')).toBeVisible();
});

test('deletes the account, or explains why it cannot', async ({ page, api }) => {
  api.fail('DELETE /api/auth/me', 409, 'Please cancel your upcoming bookings first');
  const remove = async () => {
    await page.getByRole('button', { name: 'Security' }).click();
    await page.getByRole('button', { name: 'Delete Account' }).click();
    await page.getByRole('button', { name: 'Delete Account' }).last().click();
  };
  await remove();
  await expect(page.getByText('Please cancel your upcoming bookings first')).toBeVisible();
  api.on('DELETE /api/auth/me', { message: 'Deleted' });
  await remove();
  await expect(page).toHaveURL('/login');
});
