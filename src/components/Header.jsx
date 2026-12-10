function Header({ cartCount = 0, user = null, onNavigate = () => {} }) {
  return (
    <header className="site-header">
      <a href="#" className="logo" onClick={() => onNavigate('catalog')}>🌾 АгроМаркет</a>

      <nav>
        <ul className="nav-links">
          <li><a href="#catalog" onClick={() => onNavigate('catalog')}>Каталог</a></li>
          <li><a href="#delivery" onClick={() => onNavigate('catalog')}>Доставка</a></li>
          <li><a href="#contact" onClick={() => onNavigate('catalog')}>Контакты</a></li>
          {user && (
            <li><button type="button" className="link-btn" onClick={() => onNavigate('orders')}>Мои заказы</button></li>
          )}
          {user?.role === 'admin' && (
            <li><button type="button" className="link-btn" onClick={() => onNavigate('incoming')}>Заказы покупателей</button></li>
          )}
        </ul>
      </nav>

      <button type="button" className="cart" onClick={() => onNavigate('cart')}>🛒 Корзина: {cartCount}</button>
    </header>
  );
}

export default Header;
