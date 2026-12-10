import { test, expect } from '@playwright/test';

const email = `e2e+${Date.now()}@agromarket.test`;
const password = 'E2e-Test-Password-123';
const userName = 'E2E Покупатель';

test('@smoke каталог загружается с сервера', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/агромаркет/i);
  await expect(page.getByTestId('product-card').first()).toBeVisible();
});

test('@smoke прямая ссылка на внутренний путь не даёт 404 (rewrites)', async ({ page }) => {
  const response = await page.goto('/login');
  expect(response.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Каталог' })).toBeVisible();
});

test('@smoke поиск фильтрует каталог', async ({ page }) => {
  await page.goto('/');
  const cards = page.getByTestId('product-card');
  await expect(cards.first()).toBeVisible();
  const total = await cards.count();

  await page.getByPlaceholder(/поиск товара/i).fill('яяяяя-нет-такого');
  await expect(cards).toHaveCount(0);

  await page.getByPlaceholder(/поиск товара/i).fill('');
  await expect(cards).toHaveCount(total);
});

test('«В корзину» увеличивает счётчик', async ({ page }) => {
  await page.goto('/');
  const firstCard = page.getByTestId('product-card').first();
  await expect(firstCard).toBeVisible();
  await expect(page.getByText('Корзина: 0')).toBeVisible();

  await firstCard.getByRole('button', { name: /в корзину/i }).click();

  await expect(page.getByText('Корзина: 1')).toBeVisible();
});

test('@smoke корзина открывается', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('product-card').first()).toBeVisible();
  await page.getByRole('button', { name: /корзина/i }).click();
  await expect(page.getByRole('heading', { name: 'Корзина' })).toBeVisible();
  await expect(page.getByText(/корзина пуста/i)).toBeVisible();
});

test('@smoke гость не видит формы «Новый товар»', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('product-card').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Новый товар' })).toHaveCount(0);
});

test('покупатель регистрируется, остаётся вошедшим после перезагрузки и выходит', async ({ page }) => {
  await page.goto('/');
  const form = page.locator('.login-form');

  await form.getByRole('button', { name: /нет аккаунта/i }).click();
  await form.getByLabel('Имя').fill(userName);
  await form.getByLabel('Email').fill(email);
  await form.getByLabel('Пароль').fill(password);
  await form.getByRole('button', { name: 'Зарегистрироваться' }).click();

  await expect(page.getByText(userName)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Выйти' })).toBeVisible();

  await page.reload();
  await expect(page.getByText(userName)).toBeVisible();

  await page.getByRole('button', { name: 'Выйти' }).click();
  await expect(page.getByRole('heading', { name: 'Вход' })).toBeVisible();
});

test('оптовая заявка отправляется и получает номер', async ({ page }) => {
  await page.goto('/');

  let dialogMessage = '';
  page.on('dialog', async (dialog) => {
    dialogMessage = dialog.message();
    await dialog.accept();
  });

  const contact = page.locator('#contact');
  await contact.getByLabel(/имя/i).fill('E2E Покупатель');
  await contact.getByLabel('Email').fill(email);
  await contact.getByLabel(/объём/i).fill('50');
  await contact.getByLabel('Комментарий').fill('Автотест E2E, можно удалить');
  await contact.getByRole('button', { name: /отправить заявку/i }).click();

  await expect.poll(() => dialogMessage).toMatch(/заявка №\d+ принята/i);
});