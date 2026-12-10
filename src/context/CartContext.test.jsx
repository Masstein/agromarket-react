import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useCart } from './CartContext';
import { renderWithCart } from '../test/utils';
import { render } from '@testing-library/react';

const honey = { id: 1, name: 'Мёд гречишный', price: 3500, stock: 5 };

function Probe() {
  const { items, add, setQuantity, total, count } = useCart();
  return (
    <div>
      <button onClick={() => add(honey)}>добавить</button>
      <button onClick={() => setQuantity(1, 0)}>убрать</button>
      <output data-testid="count">{count}</output>
      <output data-testid="total">{total}</output>
      <output data-testid="lines">{items.length}</output>
    </div>
  );
}

describe('CartContext', () => {
  test('добавить дважды — одна позиция, количество 2, сохранено в localStorage', async () => {
    const user = userEvent.setup();
    renderWithCart(<Probe />);
    await user.click(screen.getByRole('button', { name: 'добавить' }));
    await user.click(screen.getByRole('button', { name: 'добавить' }));

    expect(screen.getByTestId('lines')).toHaveTextContent('1');
    expect(screen.getByTestId('count')).toHaveTextContent('2');
    expect(screen.getByTestId('total')).toHaveTextContent('7000');
    expect(JSON.parse(localStorage.getItem('cart'))).toEqual([
      { productId: 1, name: 'Мёд гречишный', price: 3500, quantity: 2 },
    ]);
  });

  test('количество 0 удаляет позицию', async () => {
    const user = userEvent.setup();
    renderWithCart(<Probe />);
    await user.click(screen.getByRole('button', { name: 'добавить' }));
    await user.click(screen.getByRole('button', { name: 'убрать' }));
    expect(screen.getByTestId('lines')).toHaveTextContent('0');
  });

  test('корзина переживает перезагрузку страницы', () => {
    localStorage.setItem('cart', JSON.stringify([{ productId: 1, name: 'Мёд гречишный', price: 3500, quantity: 3 }]));
    renderWithCart(<Probe />);
    expect(screen.getByTestId('count')).toHaveTextContent('3');
  });

  test('мусор в localStorage — пустая корзина, а не падение', () => {
    localStorage.setItem('cart', '{не json');
    renderWithCart(<Probe />);
    expect(screen.getByTestId('count')).toHaveTextContent('0');
  });

  test('useCart вне провайдера — понятная ошибка', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/CartProvider/);
  });
});
