import { test, expect } from '@playwright/test';

const API = process.env.E2E_API_URL || 'http://localhost:3000/api';
const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;

test.skip(!email || !password, 'нужны E2E_ADMIN_EMAIL и E2E_ADMIN_PASSWORD');

test('неверный пароль — ошибка, остаёмся без входа', async ({ page }) => {
  await page.goto('/');
  const form = page.locator('.login-form');
  await form.getByLabel('Email').fill('nobody@test.kz');
  await form.getByLabel('Пароль').fill('wrong-password');
  await form.getByRole('button', { name: 'Войти' }).click();

  await expect(page.getByText(/неверный/i)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Выйти' })).toHaveCount(0);
});

test('админ добавляет товар, он виден в каталоге (и удаляется после теста)', async ({ page, request }) => {
  const name = `Тестовый мёд ${Date.now()}`;

  await page.goto('/');
  const login = page.locator('.login-form');
  await login.getByLabel('Email').fill(email);
  await login.getByLabel('Пароль').fill(password);
  await login.getByRole('button', { name: 'Войти' }).click();
  await expect(page.getByRole('button', { name: 'Выйти' })).toBeVisible();

  const form = page.locator('.admin-form');
  await form.getByLabel('Название').fill(name);
  await form.getByLabel('Категория').fill('Мёд');
  await form.getByLabel('Цена').fill('1234');
  await form.getByRole('button', { name: 'Добавить' }).click();

  await expect(page.getByText(name)).toBeVisible();

  // уборка через API: в интерфейсе удаления нет
  const auth = await request.post(`${API}/auth/login`, { data: { email, password } });
  const { token } = await auth.json();
  const list = await (await request.get(`${API}/products`)).json();
  const created = list.find((p) => p.name === name);
  if (created) {
    await request.delete(`${API}/products/${created.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  }
});

test('цена -500: ошибку показывает сервер (браузер блокирует min=0 раньше)', async ({ page }) => {
  await page.goto('/');
  const login = page.locator('.login-form');
  await login.getByLabel('Email').fill(email);
  await login.getByLabel('Пароль').fill(password);
  await login.getByRole('button', { name: 'Войти' }).click();
  await expect(page.getByRole('button', { name: 'Выйти' })).toBeVisible();

  const form = page.locator('.admin-form');
  await form.getByLabel('Название').fill('Мёд');
  await form.getByLabel('Цена').fill('-500');
  // убираем min, как это сделал бы пользователь в DevTools
  await form.getByLabel('Цена').evaluate((el) => el.removeAttribute('min'));
  await form.getByRole('button', { name: 'Добавить' }).click();

  await expect(form.locator('.error')).toContainText(/цена должна быть больше 0/i);
});