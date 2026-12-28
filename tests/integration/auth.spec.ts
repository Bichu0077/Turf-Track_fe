import { test, expect, USER } from '../support/app';

const login = async (page) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(USER.email);
  await page.getByLabel('Password').fill('secret123');
  await page.locator('form').getByRole('button', { name: 'Login' }).click();
};

test('signs in and loads the user', async ({ page, api }) => {
  api.on('POST /api/auth/login', { token: 'new-token', user: USER });
  api.on('GET /api/auth/me', { user: USER });
  await login(page);
  await expect(page).toHaveURL('/');
  expect(api.sent('POST /api/auth/login')).toEqual([{ email: USER.email, password: 'secret123' }]);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('tms_auth')).token)).toBe('new-token');
});

for (const [status, message] of [[401, 'Invalid credentials'], [429, 'Too many attempts. Please try again in 15 minutes.']] as const) {
  test(`shows the server's reason when signing in fails with ${status}`, async ({ page, api }) => {
    api.fail('POST /api/auth/login', status, message);
    await login(page);
    await expect(page.getByText(message).first()).toBeVisible();
    await expect(page).toHaveURL('/login');
  });
}

test('checks the form before sending it', async ({ page, api }) => {
  await page.goto('/register');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.locator('form p.text-destructive')).toHaveCount(4);
  expect(api.sent('POST /api/auth/register/start')).toEqual([]);
});

test('signs up with an emailed code, without keeping the password in the browser', async ({ page, api }) => {
  api.on('GET /api/auth/email-available', { available: true });
  api.on('POST /api/auth/register/start', { transactionId: 'tx1', email: USER.email }, 201);
  api.on('POST /api/auth/register/resend', { expiresInSeconds: 600 });
  api.on('POST /api/auth/register/verify', ({ code }) => (code === '123456'
    ? { status: 201, body: { token: 'new-token', user: USER } }
    : { status: 400, body: { message: 'Invalid code' } }));
  api.on('GET /api/auth/me', { user: USER });

  await page.goto('/register');
  await page.getByLabel('Name').fill(USER.name);
  await page.locator('#email').fill(USER.email);
  await page.getByLabel('Phone').fill(USER.phone);
  await page.getByLabel('Password').fill('secret123');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL('/verify-otp');
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain('secret123');

  await page.getByRole('button', { name: 'Resend' }).click();
  await expect(page.getByText('OTP resent').first()).toBeVisible();
  expect(api.sent('POST /api/auth/register/resend')).toEqual([{ transactionId: 'tx1' }]);

  await page.getByLabel('OTP').fill('000000');
  await page.getByRole('button', { name: 'Verify OTP' }).click();
  await expect(page.getByText('Invalid code').first()).toBeVisible();

  await page.getByLabel('OTP').fill('123456');
  await page.getByRole('button', { name: 'Verify OTP' }).click();
  await expect(page).toHaveURL('/');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('tms_auth')).token)).toBe('new-token');
});

test('a failed email check does not claim the address is registered', async ({ page, api }) => {
  api.fail('GET /api/auth/email-available', 500, 'Something went wrong');
  await page.goto('/register');
  await page.locator('#email').fill(USER.email);
  await expect.poll(() => api.sent('GET /api/auth/email-available').length).toBe(1);
  await expect(page.getByText('Account is already registered')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Create account' })).toBeEnabled();
});

test('resets a forgotten password', async ({ page, api }) => {
  api.on('POST /api/auth/forgot-password', { transactionId: 'tx2', email: USER.email });
  api.on('POST /api/auth/forgot-password/verify', { resetToken: 'rt1', email: USER.email });
  api.on('POST /api/auth/reset-password', { message: 'Password reset' });
  await page.goto('/forgot-password');
  await page.getByLabel('Email').fill(USER.email);
  await page.getByRole('button', { name: 'Send Reset Code' }).click();
  await page.getByLabel('Reset Code').fill('123456');
  await page.getByRole('button', { name: 'Verify Code' }).click();
  await page.getByLabel('New Password').fill('newsecret');
  await page.getByLabel('Confirm Password').fill('different');
  await page.getByRole('button', { name: 'Reset Password' }).click();
  await expect(page.getByText("Passwords don't match")).toBeVisible();
  await page.getByLabel('Confirm Password').fill('newsecret');
  await page.getByRole('button', { name: 'Reset Password' }).click();
  await expect(page).toHaveURL('/login');
  expect(api.sent('POST /api/auth/forgot-password/verify')).toEqual([{ transactionId: 'tx2', code: '123456' }]);
  expect(api.sent('POST /api/auth/reset-password')).toEqual([{ resetToken: 'rt1', newPassword: 'newsecret' }]);
});

test('an expired session signs the user out, but a server problem does not', async ({ page, api }) => {
  await api.signIn();
  api.on('GET /api/bookings/mine', { bookings: [] });
  api.fail('GET /api/auth/me', 503, 'Unavailable');
  await page.goto('/bookings');
  await expect(page.getByRole('heading', { name: 'My Bookings' })).toBeVisible();

  api.fail('GET /api/auth/me', 401, 'Invalid token');
  await page.goto('/bookings');
  await expect(page).toHaveURL('/login');
});

test('pages are limited by role', async ({ page, api }) => {
  await page.goto('/profile');
  await expect(page).toHaveURL('/login');
  await api.signIn();
  for (const path of ['/admin', '/admin/turfs', '/admin/bookings', '/superadmin']) {
    await page.goto(path);
    await expect(page).toHaveURL('/');
  }
});

test('an unknown address shows the not found page', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(page.locator('h1')).toContainText('404');
});
