import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, delay } from 'msw';
import { server } from '../test/server';
import { renderWithCart } from '../test/utils';
import CartPage from './CartPage';

const cart = [
  { productId: 1, name: 'Мёд гречишный', price: 3500, quantity: 2 },
  { productId: 2, name: 'Картофель молодой', price: 250, quantity: 4 },
];
const me = { id: 7, name: 'Айгерим', role: 'user' };

function renderCart(props = {}) {
  localStorage.setItem('cart', JSON.stringify(cart));
  localStorage.setItem('token', 'test-token');
  return renderWithCart(<CartPage user={me} {...props} />);
}

async function checkout(user) {
  await user.type(screen.getByLabelText(/адрес доставки/i), 'Астана, ул. Женис, 62');
  await user.click(screen.getByRole('button', { name: /оформить заказ/i }));
}

describe('CartPage', () => {
  test('пустая корзина — сообщение и кнопка «В каталог»', async () => {
    const user = userEvent.setup();
    const onCatalog = vi.fn();
    renderWithCart(<CartPage user={me} onCatalog={onCatalog} />);
    expect(screen.getByText(/корзина пуста/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /в каталог/i }));
    expect(onCatalog).toHaveBeenCalled();
  });

  test('показывает позиции и итог', () => {
    renderCart();
    expect(screen.getByText('Мёд гречишный')).toBeInTheDocument();
    expect(screen.getByTestId('cart-total')).toHaveTextContent(/8\s?000/); // 2×3500 + 4×250
  });

  test('«+» и «−» меняют количество и пересчитывают итог', async () => {
    const user = userEvent.setup();
    renderCart();
    await user.click(screen.getByRole('button', { name: 'Больше: Картофель молодой' }));
    expect(screen.getByTestId('cart-total')).toHaveTextContent(/8\s?250/);
    await user.click(screen.getByRole('button', { name: 'Меньше: Мёд гречишный' }));
    expect(screen.getByTestId('cart-total')).toHaveTextContent(/4\s?750/);
    expect(screen.getByRole('button', { name: 'Меньше: Мёд гречишный' })).toBeDisabled();
  });

  test('«Удалить» убирает позицию', async () => {
    const user = userEvent.setup();
    renderCart();
    await user.click(screen.getByRole('button', { name: /удалить мёд гречишный/i }));
    expect(screen.queryByText('Мёд гречишный')).not.toBeInTheDocument();
    expect(screen.getByTestId('cart-total')).toHaveTextContent(/1\s?000/);
  });

  test('успешный заказ: в запросе нет цен, корзина очищается, вызван onPurchased', async () => {
    let sent;
    server.use(http.post('*/purchases', async ({ request }) => {
      sent = await request.json();
      return HttpResponse.json({ id: 42, status: 'new', total: 8000 }, { status: 201 });
    }));
    const onPurchased = vi.fn();
    const user = userEvent.setup();
    renderCart({ onPurchased });
    await checkout(user);

    await waitFor(() => expect(onPurchased).toHaveBeenCalledWith(42));
    expect(sent.items).toEqual([{ productId: 1, quantity: 2 }, { productId: 2, quantity: 4 }]);
    expect(sent.address).toBe('Астана, ул. Женис, 62');
    expect(JSON.stringify(sent)).not.toMatch(/price|total/);
    expect(JSON.parse(localStorage.getItem('cart'))).toEqual([]);
  });

  test('товара не хватило (409) — понятное сообщение, корзина не очищается', async () => {
    server.use(http.post('*/purchases', () => HttpResponse.json(
      { error: 'Недостаточно товара', details: [{ productId: 2, name: 'Картофель молодой', available: 1 }] },
      { status: 409 })));
    const user = userEvent.setup();
    renderCart();
    await checkout(user);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Недостаточно товара');
    expect(alert).toHaveTextContent('Картофель молодой: в наличии 1 шт.');
    expect(JSON.parse(localStorage.getItem('cart'))).toHaveLength(2);
  });

  test('пока заказ отправляется, кнопка неактивна', async () => {
    server.use(http.post('*/purchases', async () => {
      await delay(200);
      return HttpResponse.json({ id: 1 }, { status: 201 });
    }));
    const user = userEvent.setup();
    renderCart();
    await checkout(user);
    expect(screen.getByRole('button', { name: /отправляем/i })).toBeDisabled();
    await waitFor(() => expect(screen.getByText(/корзина пуста/i)).toBeInTheDocument());
  });

  test('не вошёл — вместо формы подсказка войти', () => {
    renderCart({ user: null });
    expect(screen.queryByRole('button', { name: /оформить заказ/i })).not.toBeInTheDocument();
    expect(screen.getByText(/войдите или зарегистрируйтесь/i)).toBeInTheDocument();
  });
});
