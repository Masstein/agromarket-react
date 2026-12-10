import { useState } from 'react';
import { apiFetch } from '../api.js';

export default function AddProductForm({ onAdded }) {
  const [error, setError] = useState('');
  const [details, setDetails] = useState([]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setDetails([]);
    const form = e.target;
    const data = Object.fromEntries(new FormData(form));

    try {
      const product = await apiFetch('/products', {
        method: 'POST',
        body: JSON.stringify({
          ...data,
          price: Number(data.price),
          stock: data.stock === '' ? 0 : Number(data.stock),
        }),
      });

      onAdded(product); // сообщаем App о новом товаре
      form.reset();
    } catch (err) {
      setError(err.message);
      setDetails(err.details || []);
    }
  }

  return (
    <form className="admin-form" onSubmit={handleSubmit}>
      <h3>Новый товар</h3>
      <input name="name" aria-label="Название" placeholder="Название" required />
      <input name="category" aria-label="Категория" placeholder="Категория" />
      <input name="price" type="number" min="0" aria-label="Цена" placeholder="Цена, ₸" required />
      <input name="unit" aria-label="Единица" placeholder="Единица (кг, л)" defaultValue="кг" />
      <input name="stock" type="number" min="0" aria-label="Остаток" placeholder="Остаток на складе" />
            {details.length > 0 ? (
        <ul className="error">
          {details.map((d, i) => <li key={i}>{d.message}</li>)}
        </ul>
      ) : (
        error && <p className="error">{error}</p>
      )}
      <button type="submit">Добавить</button>
    </form>
  );
}