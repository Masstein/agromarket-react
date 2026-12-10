import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProductCard from './ProductCard';
import { within } from '@testing-library/react';

const product = {
  id: 2,
  name: 'Мёд гречишный',
  price: 3500,
  image: '/honey.jpg',
};

describe('ProductCard', () => {
  test('показывает название, цену и картинку', () => {
    render(<ProductCard product={product} onAdd={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Мёд гречишный' })).toBeInTheDocument();
    expect(screen.getByText(/3500\s*тг/)).toBeInTheDocument();
    expect(screen.getByAltText('Мёд гречишный')).toHaveAttribute('src', '/honey.jpg');
  });

  test('кнопка «В корзину» вызывает onAdd с товаром', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<ProductCard product={product} onAdd={onAdd} />);

    await user.click(screen.getByRole('button', { name: /в корзину/i }));

    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd).toHaveBeenCalledWith(product);
  });

  test('featured: показывает бейдж «Товар недели»', () => {
    render(<ProductCard product={product} onAdd={vi.fn()} featured />);
    expect(screen.getByText('Товар недели')).toBeInTheDocument();
  });

  test('обычная карточка: без бейджа', () => {
    render(<ProductCard product={product} onAdd={vi.fn()} />);
    expect(screen.queryByText('Товар недели')).not.toBeInTheDocument();
  });
  
  test('внутри product-card лежат заголовок и кнопка', () => {
  render(<ProductCard product={product} onAdd={vi.fn()} />);

  const card = screen.getByTestId('product-card');
  expect(within(card).getByRole('heading', { name: 'Мёд гречишный' })).toBeInTheDocument();
  expect(within(card).getByRole('button', { name: /в корзину/i })).toBeInTheDocument();
});
});

describe('ProductCard: остаток на складе', () => {
  const withStock = (stock) => ({ ...product, stock });

  test('stock = 0 — кнопка «Нет в наличии» неактивна', () => {
    render(<ProductCard product={withStock(0)} onAdd={vi.fn()} />);
    expect(screen.getByRole('button', { name: /нет в наличии/i })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /в корзину/i })).not.toBeInTheDocument();
  });

  test('в корзине уже весь остаток — «В корзину» неактивна, счётчик виден', () => {
    render(<ProductCard product={withStock(2)} onAdd={vi.fn()} inCart={2} />);
    expect(screen.getByRole('button', { name: /в корзину/i })).toBeDisabled();
    expect(screen.getByText(/в корзине: 2/i)).toBeInTheDocument();
  });

  test('остаток не указан (старый ответ API) — кнопка работает', () => {
    render(<ProductCard product={product} onAdd={vi.fn()} inCart={5} />);
    expect(screen.getByRole('button', { name: /в корзину/i })).toBeEnabled();
  });
});
