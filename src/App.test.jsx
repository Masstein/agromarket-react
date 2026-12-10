import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { mockFetch, mockRoutes, products } from './test/helpers';

describe('App: каталог (загрузка / данные / ошибка)', () => {
  test('сначала «Загрузка…», потом товары', async () => {
    mockFetch(products);
    render(<App />);

    expect(screen.getByText(/загрузка/i)).toBeInTheDocument();
    expect(await screen.findByText('Мёд гречишный')).toBeInTheDocument();
    expect(screen.getByText('Пшеница 3 класса')).toBeInTheDocument();
    expect(screen.getAllByTestId('product-card')).toHaveLength(3);
    expect(screen.queryByText(/загрузка/i)).not.toBeInTheDocument();
  });

  test('запрашивает правильный адрес один раз', async () => {
    const spy = mockFetch(products);
    render(<App />);
    await screen.findByText('Мёд гречишный');

    expect(spy).toHaveBeenCalledTimes(1);
    expect(String(spy.mock.calls[0][0])).toMatch(/\/products$/);
  });

  test('ошибка сервера (500): сообщение вместо каталога', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mockFetch({ error: 'Внутренняя ошибка сервера' }, 500);
    render(<App />);

    expect(await screen.findByText(/не удалось загрузить товары/i)).toBeInTheDocument();
    expect(screen.queryByTestId('product-card')).not.toBeInTheDocument();
  });

  test('сеть недоступна: то же сообщение об ошибке', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    render(<App />);

    expect(await screen.findByText(/не удалось загрузить товары/i)).toBeInTheDocument();
  });

  test('сервер вернул []: карточек нет, ошибки нет', async () => {
    mockFetch([]);
    render(<App />);

    await waitFor(() => expect(screen.queryByText(/загрузка/i)).not.toBeInTheDocument());
    expect(screen.queryByTestId('product-card')).not.toBeInTheDocument();
    expect(screen.queryByText(/не удалось/i)).not.toBeInTheDocument();
  });
});

describe('App: поиск и корзина', () => {
  test('поиск фильтрует товары без учёта регистра', async () => {
    const user = userEvent.setup();
    mockFetch(products);
    render(<App />);
    await screen.findByText('Мёд гречишный');

    await user.type(screen.getByPlaceholderText(/поиск товара/i), 'ПШЕН');

    expect(screen.getByText('Пшеница 3 класса')).toBeInTheDocument();
    expect(screen.queryByText('Мёд гречишный')).not.toBeInTheDocument();
  });

  test('«В корзину» увеличивает счётчик в шапке', async () => {
    const user = userEvent.setup();
    mockFetch(products);
    render(<App />);
    await screen.findByText('Мёд гречишный');

    expect(screen.getByText(/корзина: 0/i)).toBeInTheDocument();
    const buttons = screen.getAllByRole('button', { name: /в корзину/i });
    await user.click(buttons[0]);
    await user.click(buttons[1]);

    expect(screen.getByText(/корзина: 2/i)).toBeInTheDocument();
  });
});

describe('App: пользователь и роли', () => {
  test('гость видит форму входа, но не форму добавления товара', async () => {
    mockFetch(products);
    render(<App />);
    await screen.findByText('Мёд гречишный');

    expect(screen.getByRole('heading', { name: 'Вход' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Новый товар' })).not.toBeInTheDocument();
  });

  test('администратор видит форму «Новый товар»', async () => {
    const admin = { id: 1, name: 'Админ', role: 'admin' };
    localStorage.setItem('token', 'admin-token');
    localStorage.setItem('user', JSON.stringify(admin));
    mockRoutes({ '/products': products, '/auth/me': admin });
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Новый товар' })).toBeInTheDocument();
  });

  test('«Выйти» чистит localStorage и возвращает форму входа', async () => {
    const user = userEvent.setup();
    const me = { id: 5, name: 'Айгерим', role: 'user' };
    localStorage.setItem('token', 'test-token');
    localStorage.setItem('user', JSON.stringify(me));
    mockRoutes({ '/products': products, '/auth/me': me });
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Выйти' }));

    expect(screen.getByRole('heading', { name: 'Вход' })).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBeNull();
  });
});

describe('App: остатки и разделы заказов', () => {
  const stocked = [{ id: 1, name: 'Мёд гречишный', price: 3500, image: '/h.jpg', stock: 2 }];

  test('нельзя положить в корзину больше, чем есть на складе', async () => {
    const user = userEvent.setup();
    mockFetch(stocked);
    render(<App />);
    await screen.findByText('Мёд гречишный');

    const button = screen.getByRole('button', { name: /в корзину/i });
    await user.click(button);
    await user.click(button);

    expect(screen.getByText(/корзина: 2/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /в корзину/i })).toBeDisabled();
  });

  test('корзина сохраняется: после «перезагрузки» счётчик на месте', async () => {
    localStorage.setItem('cart', JSON.stringify([{ productId: 1, name: 'Мёд гречишный', price: 3500, quantity: 1 }]));
    mockFetch(stocked);
    render(<App />);
    expect(await screen.findByText(/корзина: 1/i)).toBeInTheDocument();
  });

  test('«Мои заказы» видны вошедшему, «Заказы покупателей» — только админу', async () => {
    const me = { id: 5, name: 'Айгерим', role: 'user' };
    localStorage.setItem('token', 't');
    localStorage.setItem('user', JSON.stringify(me));
    mockRoutes({ '/products': stocked, '/auth/me': me });
    render(<App />);
    await screen.findByText('Мёд гречишный');

    expect(screen.getByRole('button', { name: 'Мои заказы' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Заказы покупателей' })).not.toBeInTheDocument();
  });

  test('гость: открывает корзину и видит подсказку войти', async () => {
    const user = userEvent.setup();
    localStorage.setItem('cart', JSON.stringify([{ productId: 1, name: 'Мёд гречишный', price: 3500, quantity: 1 }]));
    mockFetch(stocked);
    render(<App />);
    await screen.findByText('Мёд гречишный');
    await user.click(screen.getByRole('button', { name: /корзина: 1/i }));
    expect(screen.getByRole('heading', { name: 'Корзина' })).toBeInTheDocument();
    expect(screen.getByText(/войдите или зарегистрируйтесь/i)).toBeInTheDocument();
  });
});
