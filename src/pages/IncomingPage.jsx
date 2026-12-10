// src/pages/IncomingPage.jsx — админ: что и кому заказали
import { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';
import { money } from './CartPage.jsx';

export default function IncomingPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    apiFetch('/purchases/incoming')
      .then(setRows)
      .catch(() => setError('Не удалось загрузить заказы.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="page-section">
      <h2>Заказы покупателей</h2>
      {loading && <p>Загрузка...</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {!loading && !error && rows.length === 0 && <p>Заказов пока нет</p>}
      {rows.length > 0 && (
        <table className="cart-table">
          <thead>
            <tr><th>№</th><th>Покупатель</th><th>Товар</th><th>Кол-во</th><th>Сумма</th><th>Адрес</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.purchaseId}-${r.product}`}>
                <td>{r.purchaseId}</td><td>{r.buyerName}</td><td>{r.product}</td>
                <td>{r.quantity}</td><td>{money(r.price * r.quantity)}</td><td>{r.address}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
