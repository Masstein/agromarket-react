import { useState, useEffect } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import ProductCard from './components/ProductCard';
import ContactForm from './components/ContactForm';
import LoginForm from './components/LoginForm';
import AddProductForm from './components/AddProductForm';
import CartPage from './pages/CartPage';
import OrdersPage from './pages/OrdersPage';
import IncomingPage from './pages/IncomingPage';
import { CartProvider, useCart } from './context/CartContext';
import { API_URL, apiFetch } from './api.js';

function AppContent() {
  const { items, add, count } = useCart();
  const [view, setView] = useState('catalog'); // 'catalog' | 'cart' | 'orders' | 'incoming'
  const [createdId, setCreatedId] = useState(null);
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Пользователь читается из localStorage один раз при первом рендере
  const [user, setUser] = useState(
    () => JSON.parse(localStorage.getItem('user') || 'null')
  );

  // Загрузка каталога
  async function loadProducts() {
    try {
      const response = await fetch(`${API_URL}/products`);
      if (!response.ok) {
        throw new Error('Ошибка сервера: ' + response.status);
      }
      const data = await response.json();
      setProducts(data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError('Не удалось загрузить товары. Проверьте, запущен ли сервер.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  // При открытии страницы спрашиваем сервер, действителен ли сохранённый токен
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    apiFetch('/auth/me')
      .then(setUser)
      .catch(() => {}); // при 401 apiFetch сам выполнит выход
  }, []);

  function handleLogin(user, token) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setUser(user);
  }

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setView('catalog');
  }

  // после покупки или отмены остатки изменились — перечитываем каталог
  function handlePurchased(id) {
    setCreatedId(id);
    setView('orders');
    loadProducts();
  }

  function goTo(next) {
    if (next !== 'orders') setCreatedId(null);
    setView(next);
  }

  const inCart = (id) => items.find((i) => i.productId === id)?.quantity ?? 0;

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      <Header cartCount={count} user={user} onNavigate={goTo} />

      <div className="auth-bar">
        {user ? (
          <>
            <span>Вы вошли как <b>{user.name}</b> ({user.role})</span>
            <button onClick={handleLogout}>Выйти</button>
          </>
        ) : (
          <LoginForm onLogin={handleLogin} />
        )}
      </div>

      {view === 'cart' && (
        <main className="page page--single">
          <CartPage user={user} onPurchased={handlePurchased} onCatalog={() => goTo('catalog')} />
        </main>
      )}
      {view === 'orders' && (
        <main className="page page--single">
          <OrdersPage createdId={createdId} onChanged={loadProducts} />
        </main>
      )}
      {view === 'incoming' && (
        <main className="page page--single">
          <IncomingPage />
        </main>
      )}

      {view === 'catalog' && (
      <main className="page">
        <section id="catalog" className="catalog">
          {user?.role === 'admin' && (
            <AddProductForm onAdded={(p) => setProducts([...products, p])} />
          )}

          <div className="catalog-toolbar">
            <h2>Каталог</h2>
            <input
              type="search"
              placeholder="Поиск товара..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

                    {loading && <p>Загрузка...</p>}
          {error && <p className="error" role="alert">{error}</p>}
          {!loading && !error && products.length === 0 && <p>Товаров пока нет</p>}

          <div className="product-grid">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAdd={add}
                inCart={inCart(product.id)}
                featured={product.id === 1}
              />
            ))}
          </div>
        </section>

        <aside id="delivery" className="sidebar">
          <h3>Доставка</h3>
          <ul>
            <li>Астана — на следующий день</li>
            <li>Акмолинская область — 2–3 дня</li>
            <li>Бесплатно от 20 000 тг</li>
          </ul>
        </aside>

        <ContactForm />
      </main>
      )}

      <Footer />
    </>
  );
}

// Корзина нужна и шапке, и карточкам, и странице корзины — провайдер оборачивает всё приложение
function App() {
  return (
    <CartProvider>
      <AppContent />
    </CartProvider>
  );
}

export default App;