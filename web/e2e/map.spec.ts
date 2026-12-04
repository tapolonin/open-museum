import { expect, test } from '@playwright/test';

test('the map shows the entire museum and updates the current room', async ({ page }) => {
  await page.goto('/');
  const map = page.getByRole('region', { name: 'Museum map' });
  await expect(map.getByRole('button')).toHaveCount(28);
  const entrance = map.getByRole('button', { name: /Entrance Hall/ });
  const windowRoom = map.getByRole('button', { name: /The Window Room/ });
  const balcony = map.getByRole('button', { name: /Dawn Balcony/ });
  await expect(entrance).toHaveAttribute('aria-current', 'location');
  await expect(windowRoom).toHaveClass(/connected/);
  await expect(balcony).not.toHaveClass(/connected/);

  await balcony.click();
  await expect(balcony).toHaveAttribute('aria-current', 'location');
  await expect(entrance).not.toHaveAttribute('aria-current', 'location');
  await expect(map.getByRole('button', { name: 'Roof Terrace' })).toHaveClass(/connected/);
  await expect(page.getByRole('region', { name: 'Current room' })
    .getByRole('heading', { name: 'Dawn Balcony' })).toBeVisible();
});
