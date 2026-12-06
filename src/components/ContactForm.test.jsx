import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ContactForm from './ContactForm';
import { jsonResponse } from '../test/helpers';

async function fillForm(user) {
  await user.type(screen.getByLabelText(/имя/i), 'КХ Береке');
  await user.type(screen.getByLabelText(/email/i), 'farmer@mail.kz');
  await user.type(screen.getByLabelText(/объём/i), '50');
  await user.click(screen.getByRole('button', { name: /отправить заявку/i }));
}

describe('ContactForm', () => {
  test('успех: шлёт POST /orders, показывает номер заявки и очищает форму', async () => {
    const user = userEvent.setup();
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ id: 7 }, 201));
    render(<ContactForm />);

    await fillForm(user);

    const [url, options] = spy.mock.calls[0];
    expect(String(url)).toMatch(/\/orders$/);
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toMatchObject({
      name: 'КХ Береке',
      email: 'farmer@mail.kz',
      quantity: '50',
    });
    expect(alertSpy).toHaveBeenCalledWith('Заявка №7 принята!');
    expect(screen.getByLabelText(/имя/i)).toHaveValue('');
  });

  test('ошибка сервера: alert с текстом ошибки, форма не очищается', async () => {
    const user = userEvent.setup();
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ error: 'Минимальный объём заказа — 10 кг' }, 400),
    );
    render(<ContactForm />);

    await fillForm(user);

    expect(alertSpy).toHaveBeenCalledWith('Ошибка: Минимальный объём заказа — 10 кг');
    expect(screen.getByLabelText(/имя/i)).toHaveValue('КХ Береке');
  });

  test('сеть недоступна: alert «Сервер недоступен»', async () => {
    const user = userEvent.setup();
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    render(<ContactForm />);

    await fillForm(user);

    expect(alertSpy).toHaveBeenCalledWith(expect.stringMatching(/сервер недоступен/i));
  });

  test('без обязательных полей запрос не уходит', async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(globalThis, 'fetch');
    render(<ContactForm />);

    await user.click(screen.getByRole('button', { name: /отправить заявку/i }));

    expect(spy).not.toHaveBeenCalled();
  });
});