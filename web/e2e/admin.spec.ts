import { expect, test } from '@playwright/test';

test('admin occupancy requires a key', async ({ request }) => {
  const anonymous = await request.get('/api/admin/occupancy');
  expect(anonymous.status()).toBe(401);
  const invalid = await request.get('/api/admin/occupancy', {
    headers: { Authorization: 'Bearer invalid' }
  });
  expect(invalid.status()).toBe(401);
});

test('the admin map follows a visitor between rooms', async ({ browser, page }) => {
  const key = process.env['MUSEUM_ADMIN_KEY'];
  if (!key) throw new Error('Playwright did not set a test admin key');

  const visitor = await browser.newPage();
  try {
    await visitor.goto('/');
    const visitorMap = visitor.getByRole('region', { name: 'Museum map' });
    await visitorMap.getByRole('button', { name: 'Street Gallery' }).click();

    await page.goto('/');
    await page.getByRole('button', { name: 'Admin view' }).click();
    await page.getByLabel('Admin key').fill(key);
    await page.getByRole('button', { name: 'Show occupancy' }).click();

    const map = page.getByRole('region', { name: 'Museum map' });
    const street = map.getByRole('button', { name: /Street Gallery/ });
    const print = map.getByRole('button', { name: /Print Shop/ });
    await expect(street).toContainText('1 active', { timeout: 10_000 });

    await visitorMap.getByRole('button', { name: 'Print Shop' }).click();
    await expect(print).toContainText('1 active', { timeout: 10_000 });
    await expect(street).toContainText('0 active');
    await page.getByRole('button', { name: 'Lock admin view' }).click();
    await expect(street).not.toContainText('active');
  } finally {
    await visitor.close();
  }
});
