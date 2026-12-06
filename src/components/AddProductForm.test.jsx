import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AddProductForm from './AddProductForm';
import { jsonResponse } from '../test/helpers';

describe('AddProductForm', () => {
  test('отправляет товар с токеном, price числом, и вызывает onAdded', async () => {
    const user = userEvent.setup();
    localStorage.setItem('token', 'test-token');
    const created = { id: 10, name: 'Лук', category: 'Овощи', price: 150, unit: 'кг' };
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(created, 201));
    const onAdded = vi.fn();
    render(<AddProductForm onAdded={onAdded} />);

    await user.type(screen.getByLabelText('Название'), 'Лук');
    await user.type(screen.getByLabelText('Категория'), 'Овощи');
    await user.type(screen.getByLabelText('Цена'), '150');
    await user.click(screen.getByRole('button', { name: 'Добавить' }));

    const [url, options] = spy.mock.calls[0];
    expect(String(url)).toMatch(/\/products$/);
    expect(options.method).toBe('POST');
    expect(options.headers.Authorization).toBe('Bearer test-token');
    expect(JSON.parse(options.body)).toMatchObject({ name: 'Лук', price: 150, unit: 'кг' });

    expect(onAdded).toHaveBeenCalledWith(created);
    expect(screen.getByLabelText('Название')).toHaveValue('');
  });

  test('ошибка сервера показывается под формой, onAdded не вызывается', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ error: 'Доступ только для администратора' }, 403),
    );
    const onAdded = vi.fn();
    render(<AddProductForm onAdded={onAdded} />);

    await user.type(screen.getByLabelText('Название'), 'Лук');
    await user.type(screen.getByLabelText('Цена'), '150');
    await user.click(screen.getByRole('button', { name: 'Добавить' }));

    expect(await screen.findByText('Доступ только для администратора')).toBeInTheDocument();
    expect(onAdded).not.toHaveBeenCalled();
  });
});