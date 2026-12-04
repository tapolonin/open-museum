import { expect, test } from '@playwright/test';

test('a visitor can follow a connected room', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Museum of Everyday Light' })).toBeVisible();

  const currentRoom = page.getByRole('region', { name: 'Current room' });
  await expect(currentRoom.getByRole('heading', { name: 'The Window Room' })).toBeVisible();
  await currentRoom.getByRole('button', { name: 'Shadow Study' }).click();
  await expect(currentRoom.getByRole('heading', { name: 'Shadow Study' })).toBeVisible();
  await expect(currentRoom.getByText('After the Sun Moved')).toBeVisible();
});
