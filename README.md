## Продакшен

- Сайт: https://agromarket-react-eta.vercel.app 
- API: https://agromarket-api-masstein.onrender.com/api/health
- Схема: React (Vercel) → Express (Render, Frankfurt) → PostgreSQL (Neon, Frankfurt)

### Переменные окружения 

| Переменная | Где задана | Секрет |
|---|---|---|
| DATABASE_URL | Render | да |
| JWT_SECRET | Render | да |
| CORS_ORIGIN | Render | нет |
| VITE_API_URL | Vercel | нет |
| RENDER_DEPLOY_HOOK_URL | GitHub Secrets | да |

### Как происходит деплой
1. Изменения — только через Pull Request: CI + ревью
2. Merge в main → CI: test → deploy (Render deploy hook, ref = SHA) → smoke
3. React собирается Vercel из main автоматически
4. Авария: Rollback на Render, затем git revert через PR

---------------------|---------|----------|---------|---------|-------------------
File                 | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
---------------------|---------|----------|---------|---------|-------------------
All files            |   74.03 |    83.58 |   83.33 |    74.5 |                   
 src                 |   91.83 |     93.1 |   78.57 |   91.66 |                   
  App.jsx            |   88.57 |      100 |   76.92 |   88.23 | 51-53,88          
  api.js             |     100 |    86.66 |     100 |     100 | 15,25             
 src/components      |   51.16 |       84 |   81.81 |   51.16 |                   
  AddProductForm.jsx |   18.18 |       50 |      50 |   18.18 | 8-22              
  ContactForm.jsx    |    7.69 |        0 |      50 |    7.69 | 5-27              
  Footer.jsx         |     100 |      100 |     100 |     100 |                   
  Header.jsx         |     100 |      100 |     100 |     100 |                   
  LoginForm.jsx      |     100 |    92.85 |     100 |     100 | 45                
  ProductCard.jsx    |     100 |      100 |     100 |     100 |                   
 src/test            |   83.33 |    61.53 |     100 |    90.9 |                   
  helpers.js         |   83.33 |    61.53 |     100 |    90.9 | 24                
---------------------|---------|----------|---------|---------|-------------------