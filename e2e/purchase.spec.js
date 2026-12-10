import { test, expect } from '@playwright/test';

// Только на ЛОКАЛЬНОМ API: тест создаёт пользователя и покупку, списывает остаток.
// В конце покупка отменяется — остаток возвращается.
const email = `buyer+${Date.now()}@agromarket.test`;
const password = 'E2e-Test-Password-123';

test('покупатель кладёт товар в корзину, оформляет заказ и отменяет его', async ({ page }) => {
  await page.goto('/');

  // регистрация
  const form = page.locator('.login-form');
  await form.getByRole('button', { name: /нет аккаунта/i }).click();
  await form.getByLabel('Имя').fill('E2E Покупатель');
  await form.getByLabel('Email').fill(email);
  await form.getByLabel('Пароль').fill(password);
  await form.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await expect(page.getByText('E2E Покупатель')).toBeVisible();

  // первая карточка, товар которой есть в наличии
  const card = page.getByTestId('product-card')
    .filter({ has: page.getByRole('button', { name: 'В корзину' }) })
    .first();
  const name = await card.getByRole('heading').innerText();
  await card.getByRole('button', { name: 'В корзину' }).click();

  // корзина
  await page.getByRole('button', { name: /корзина: 1/i }).click();
  await expect(page.getByRole('cell', { name, exact: true })).toBeVisible();
  await page.getByLabel(/адрес доставки/i).fill('Астана, ул. Женис, 62');
  await page.getByRole('button', { name: /оформить заказ/i }).click();

  // «Мои заказы»: сообщение и заказ в списке
  await expect(page.getByRole('status')).toContainText(/заказ №\d+ оформлен/i);
  const order = page.getByTestId('order').first();
  await expect(order).toContainText(name);
  await expect(order).toContainText(/новый/i);

  // уборка: отмена возвращает остаток на склад
  await order.getByRole('button', { name: /отменить заказ/i }).click();
  await expect(order).toContainText(/отменён/i);
});
