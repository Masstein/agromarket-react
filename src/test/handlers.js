import { http, HttpResponse } from 'msw';

export const products = [
  { id: 1, name: 'Мёд гречишный', price: 3500, image: '/honey.jpg' },
  { id: 2, name: 'Пшеница 3 класса', price: 120, image: '/wheat.jpg' },
  { id: 3, name: 'Картофель', price: 200, image: '/potato.jpg' },
];

// '*' в начале — подходит любой хост (localhost:3000, Render ...)
export const handlers = [
  http.get('*/products', () => HttpResponse.json(products)),

  http.post('*/auth/login', async ({ request }) => {
    const { email, password } = await request.json();
    if (password === 'secret123') {
      return HttpResponse.json({
        token: 'test-token',
        user: { id: 7, name: 'Айгерим', email, role: 'user' },
      });
    }
    return HttpResponse.json({ error: 'Неверный e-mail или пароль' }, { status: 401 });
  }),
];