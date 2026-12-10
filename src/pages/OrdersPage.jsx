// src/pages/OrdersPage.jsx — «Мои заказы»
import { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';
import { money } from './CartPage.jsx';

const STATUS = { new: 'Новый', confirmed: 'Подтверждён', shipped: 'Отправлен', cancelled: 'Отменён' };

export default function OrdersPage({ createdId = null, onChanged = () => {} }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancelError, setCancelError] = useState(null);

  useEffect(() => {
    apiFetch('/purchases/my')
      .then(setOrders)
      .catch(() => setError('Не удалось загрузить заказы.'))
      .finally(() => setLoading(false));
  }, []);

  async function cancel(id) {
    setCancelError(null);
    try {
      await apiFetch(`/purchases/${id}/cancel`, { method: 'POST' });
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: 'cancelled' } : o)));
      onChanged(); // остатки вернулись — каталог надо обновить
    } catch (err) {
      setCancelError(err.message);
    }
  }

  return (
    <section className="page-section">
      <h2>Мои заказы</h2>
      {createdId && <p className="success" role="status">Заказ №{createdId} оформлен</p>}
      {loading && <p>Загрузка...</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {cancelError && <p className="error" role="alert">{cancelError}</p>}
      {!loading && !error && orders.length === 0 && <p>Заказов пока нет</p>}

      {orders.map((o) => (
        <article key={o.id} className="order" data-testid="order">
          <h3>Заказ №{o.id} · {STATUS[o.status] ?? o.status}</h3>
          <p>{new Date(o.created_at).toLocaleDateString('ru-RU')} · {o.address}</p>
          <ul>
            {o.items.map((i) => (
              <li key={i.productId}>{i.name} — {i.quantity} × {money(i.price)}</li>
            ))}
          </ul>
          <p>Итого: <strong>{money(o.total)}</strong></p>
          {o.status === 'new' && (
            <button type="button" onClick={() => cancel(o.id)}>Отменить заказ №{o.id}</button>
          )}
        </article>
      ))}
    </section>
  );
}
