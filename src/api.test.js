import { apiFetch, API_URL } from './api';
import { jsonResponse } from './test/helpers';

describe('apiFetch', () => {
  test('без токена не добавляет Authorization', async () => {
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse([]));

    await apiFetch('/products');

    const [url, options] = spy.mock.calls[0];
    expect(url).toBe(`${API_URL}/products`);
    expect(options.headers.Authorization).toBeUndefined();
  });

  test('с токеном добавляет Authorization: Bearer', async () => {
    localStorage.setItem('token', 'test-token');
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse({ ok: true }));

    await apiFetch('/auth/me');

    expect(spy.mock.calls[0][1].headers.Authorization).toBe('Bearer test-token');
  });

  test('ошибка API → исключение с текстом из поля error', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ error: 'Товар не найден' }, 404),
    );
    await expect(apiFetch('/products/999')).rejects.toThrow('Товар не найден');
  });

  test('401 при сохранённом токене: чистит localStorage и перезагружает страницу', async () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { reload }); // в jsdom настоящий reload не работает
    localStorage.setItem('token', 'expired');
    localStorage.setItem('user', '{"name":"A"}');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ error: 'Токен недействителен' }, 401),
    );

    await expect(apiFetch('/auth/me')).rejects.toThrow('Токен недействителен');

    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(reload).toHaveBeenCalledTimes(1);
  });
});