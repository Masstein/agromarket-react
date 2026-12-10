import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse, delay } from 'msw';
import { server } from '../test/server';
import OrdersPage from './OrdersPage';

const orders = [
  {
    id: 5, status: 'new', total: 7000, address: 'Астана, ул. Женис, 62',
    created_at: '2026-12-01T10:00:00Z',
    items: [{ productId: 1, name: 'Мёд гречишный', quantity: 2, price: 3500 }],
  },
  {
    id: 4, status: 'shipped', total: 250, address: 'Астана, ул. Женис, 62',
    created_at: '2026-11-30T10:00:00Z',
    items: [{ productId: 2, name: 'Картофель', quantity: 1, price: 250 }],
  },
];

describe('OrdersPage (MSW)', () => {
  beforeEach(() => localStorage.setItem('token', 'test-token'));

  test('пока данные грузятся — «Загрузка», потом заказы', async () => {
    server.use(http.get('*/purchases/my', async () => {
      await delay(100);
      return HttpResponse.json(orders);
    }));
    render(<OrdersPage />);
    expect(screen.getByText(/загрузка/i)).toBeInTheDocument();
    expect(await screen.findAllByTestId('order')).toHaveLength(2);
    expect(screen.getByText(/заказ №5 · новый/i)).toBeInTheDocument();
  });

  test('заказов нет — понятное сообщение', async () => {
    server.use(http.get('*/purchases/my', () => HttpResponse.json([])));
    render(<OrdersPage />);
    expect(await screen.findByText(/заказов пока нет/i)).toBeInTheDocument();
  });

  test('сервер упал (500) — сообщение об ошибке с role="alert"', async () => {
    server.use(http.get('*/purchases/my', () => HttpResponse.json({ error: 'x' }, { status: 500 })));
    render(<OrdersPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/не удалось загрузить/i);
  });

  test('?created: после оформления показывает «Заказ №N оформлен»', async () => {
    server.use(http.get('*/purchases/my', () => HttpResponse.json(orders)));
    render(<OrdersPage createdId={5} />);
    expect(await screen.findByRole('status')).toHaveTextContent('Заказ №5 оформлен');
  });

  test('«Отменить» есть только у нового заказа и меняет статус', async () => {
    server.use(
      http.get('*/purchases/my', () => HttpResponse.json(orders)),
      http.post('*/purchases/5/cancel', () => HttpResponse.json({ id: 5, status: 'cancelled' })),
    );
    const onChanged = vi.fn();
    const user = userEvent.setup();
    render(<OrdersPage onChanged={onChanged} />);
    await screen.findAllByTestId('order');

    expect(screen.getAllByRole('button', { name: /отменить заказ/i })).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Отменить заказ №5' }));

    expect(await screen.findByText(/заказ №5 · отменён/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /отменить заказ/i })).not.toBeInTheDocument();
    expect(onChanged).toHaveBeenCalled();
  });

  test('отмена не удалась (409) — текст ошибки сервера', async () => {
    server.use(
      http.get('*/purchases/my', () => HttpResponse.json(orders)),
      http.post('*/purchases/5/cancel', () =>
        HttpResponse.json({ error: 'Заказ уже нельзя отменить' }, { status: 409 })),
    );
    const user = userEvent.setup();
    render(<OrdersPage />);
    await screen.findAllByTestId('order');
    await user.click(screen.getByRole('button', { name: 'Отменить заказ №5' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Заказ уже нельзя отменить');
  });
});
