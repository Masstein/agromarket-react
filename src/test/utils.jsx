import { render } from '@testing-library/react';
import { CartProvider } from '../context/CartContext';

// Компоненты корзины читают useCart(), поэтому в тестах рендерим их внутри CartProvider
export function renderWithCart(ui) {
  return render(<CartProvider>{ui}</CartProvider>);
}
