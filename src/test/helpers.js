import { vi } from 'vitest';

export function jsonResponse(body, status = 200) {
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

// Один и тот же ответ на любой запрос
export function mockFetch(body, status = 200) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => jsonResponse(body, status));
}

// Разные ответы по адресу: { '/products': [...], '/auth/me': {...} }
export function mockRoutes(routes) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    const path = String(url).replace(/^https?:\/\/[^/]+\/api/, '');
    const route = routes[path];
    if (route === undefined) return jsonResponse({ error: 'Not found' }, 404);
    if (route && typeof route === 'object' && 'body' in route) {
      return jsonResponse(route.body, route.status ?? 200);
    }
    return jsonResponse(route);
  });
}

export const products = [
  { id: 1, name: 'Мёд гречишный', price: 3500, image: '/honey.jpg' },
  { id: 2, name: 'Пшеница 3 класса', price: 120, image: '/wheat.jpg' },
  { id: 3, name: 'Картофель', price: 200, image: '/potato.jpg' },
];