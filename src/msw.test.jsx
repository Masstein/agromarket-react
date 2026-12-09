import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fireEvent } from '@testing-library/react';
import { http, HttpResponse, delay } from 'msw';
import { server } from './test/server';
import App from './App';
import LoginForm from './components/LoginForm';
import AddProductForm from './components/AddProductForm';

describe('Каталог (MSW)', () => {
  test('показывает товары из API', async () => {
    render(<App />);
    expect(await screen.findByText('Мёд гречишный')).toBeInTheDocument();
    expect(screen.getAllByTestId('product-card')).toHaveLength(3);
  });

  test('пока данные грузятся — «Загрузка»', async () => {
    server.use(http.get('*/products', async () => {
      await delay(100);
      return HttpResponse.json([]);
    }));
    render(<App />);
    expect(screen.getByText(/загрузка/i)).toBeInTheDocument();
    await screen.findByText(/товаров пока нет/i);
  });

  test('пустой каталог — понятное сообщение', async () => {
    server.use(http.get('*/products', () => HttpResponse.json([])));
    render(<App />);
    expect(await screen.findByText(/товаров пока нет/i)).toBeInTheDocument();
  });

  test('сервер упал (500) — сообщение об ошибке с role="alert"', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    server.use(http.get('*/products', () =>
      HttpResponse.json({ error: 'Internal' }, { status: 500 })));
    render(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/не удалось загрузить/i);
  });
});

describe('Форма входа (MSW)', () => {
  async function fillAndSubmit(user, password) {
    await user.type(screen.getByLabelText(/email/i), 'farmer@agro.kz');
    await user.type(screen.getByLabelText(/пароль/i), password);
    await user.click(screen.getByRole('button', { name: 'Войти' }));
  }

  test('успешный вход: onLogin получает пользователя и токен', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();
    render(<LoginForm onLogin={onLogin} />);
    await fillAndSubmit(user, 'secret123');

    await screen.findByRole('button', { name: 'Войти' }); // запрос завершён
    expect(onLogin).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Айгерим' }),
      'test-token'
    );
  });

  test('неверный пароль (401) — текст ошибки с сервера', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();
    render(<LoginForm onLogin={onLogin} />);
    await fillAndSubmit(user, 'wrong-password');

    expect(await screen.findByText('Неверный e-mail или пароль')).toBeInTheDocument();
    expect(onLogin).not.toHaveBeenCalled();
  });

  test('слишком много попыток (429) — сообщение из ответа', async () => {
    server.use(http.post('*/auth/login', () => HttpResponse.json(
      { error: 'Слишком много попыток входа. Попробуйте через 15 минут' },
      { status: 429 })));
    const user = userEvent.setup();
    render(<LoginForm onLogin={vi.fn()} />);
    await fillAndSubmit(user, 'secret123');

    expect(await screen.findByText(/слишком много попыток/i)).toBeInTheDocument();
  });

  test('пока запрос идёт — кнопка заблокирована', async () => {
    server.use(http.post('*/auth/login', async () => {
      await delay(200);
      return HttpResponse.json({ token: 't', user: { id: 1, name: 'A' } });
    }));
    const user = userEvent.setup();
    render(<LoginForm onLogin={vi.fn()} />);
    await fillAndSubmit(user, 'secret123');

    expect(screen.getByRole('button', { name: 'Подождите…' })).toBeDisabled();
    await screen.findByRole('button', { name: 'Войти' });
  });

  test('регистрация: 400 с details — текст ошибки на странице', async () => {
    server.use(http.post('*/auth/register', () => HttpResponse.json(
      { error: 'Ошибка валидации', details: [{ field: 'email', message: 'Некорректный e-mail' }] },
      { status: 400 })));
    const user = userEvent.setup();
    render(<LoginForm onLogin={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Нет аккаунта? Регистрация' }));
    await user.type(screen.getByLabelText('Имя'), 'Тест');
    await user.type(screen.getByLabelText(/email/i), 'x@x.kz');
    await user.type(screen.getByLabelText(/пароль/i), 'password123');
    await user.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));

    expect(await screen.findByText('Некорректный e-mail')).toBeInTheDocument();
  });
});

describe('Форма добавления товара (MSW)', () => {
  test('цена -500: сервер отвечает 400 — видно сообщение', async () => {
    server.use(http.post('*/products', () => HttpResponse.json(
      { error: 'Ошибка валидации', details: [{ field: 'price', message: 'Цена должна быть больше 0' }] },
      { status: 400 })));
    const user = userEvent.setup();
    const onAdded = vi.fn();
    render(<AddProductForm onAdded={onAdded} />);

    await user.type(screen.getByLabelText('Название'), 'Мёд');
    await user.type(screen.getByLabelText('Цена'), '-500');
    // submit напрямую: имитируем запрос в обход проверки min в браузере
    fireEvent.submit(screen.getByRole('button', { name: 'Добавить' }).form);

    expect(await screen.findByText('Цена должна быть больше 0')).toBeInTheDocument();
    expect(onAdded).not.toHaveBeenCalled();
  });
});