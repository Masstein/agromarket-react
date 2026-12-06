import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginForm from './LoginForm';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const authOk = {
  user: { id: 5, name: 'Айгерим', email: 'farmer@agromarket.kz', role: 'user' },
  token: 'jwt-token',
};

describe('LoginForm', () => {
  test('вход: отправляет e-mail и пароль и вызывает onLogin', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(authOk));
    render(<LoginForm onLogin={onLogin} />);

    await user.type(screen.getByLabelText(/email/i), 'farmer@agromarket.kz');
    await user.type(screen.getByLabelText(/пароль/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /войти/i }));

    const [url, options] = spy.mock.calls[0];
    expect(String(url)).toMatch(/\/auth\/login$/);
    expect(JSON.parse(options.body)).toEqual({
      email: 'farmer@agromarket.kz',
      password: 'secret123',
    });
    expect(onLogin).toHaveBeenCalledWith(authOk.user, 'jwt-token');
  });

  test('пустая форма не отправляется', async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(globalThis, 'fetch');
    render(<LoginForm onLogin={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /войти/i }));

    expect(spy).not.toHaveBeenCalled();
  });

  test('e-mail без @ не отправляется', async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(globalThis, 'fetch');
    render(<LoginForm onLogin={vi.fn()} />);

    await user.type(screen.getByLabelText(/email/i), 'farmer.agromarket.kz');
    await user.type(screen.getByLabelText(/пароль/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /войти/i }));

    expect(spy).not.toHaveBeenCalled();
  });

  test('неверный пароль: показывает ошибку сервера', async () => {
    const user = userEvent.setup();
    const onLogin = vi.fn();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ error: 'Неверный email или пароль' }, 401),
    );
    render(<LoginForm onLogin={onLogin} />);

    await user.type(screen.getByLabelText(/email/i), 'farmer@agromarket.kz');
    await user.type(screen.getByLabelText(/пароль/i), 'wrong-password');
    await user.click(screen.getByRole('button', { name: /войти/i }));

    expect(await screen.findByText('Неверный email или пароль')).toBeInTheDocument();
    expect(onLogin).not.toHaveBeenCalled();
  });

  test('переключение на регистрацию добавляет поле «Имя»', async () => {
    const user = userEvent.setup();
    render(<LoginForm onLogin={vi.fn()} />);

    expect(screen.queryByLabelText('Имя')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /нет аккаунта/i }));

    expect(screen.getByRole('heading', { name: 'Регистрация' })).toBeInTheDocument();
    expect(screen.getByLabelText('Имя')).toBeInTheDocument();
  });
});