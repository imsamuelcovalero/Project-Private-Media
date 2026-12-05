# Private Media — frontend

Requer Node >=22.12.0. O frontend usa React 18 e Vite.

```sh
npm ci --ignore-scripts
# Configure .env com as variáveis públicas do .env.example.
npm start
```

Acesse http://localhost:3000. Variáveis REACT_APP_* continuam válidas e são públicas no bundle; são lidas por import.meta.env.

- `npm run build`: gera build/.
- `npm run start:prod`: confere o build existente em localhost via Vite preview.
- `npm test`: testes de rotas com serviços/páginas isolados.
- `npm run lint`: ESLint.
- `npm audit`: auditoria de todas as dependências.

Detalhes da migração, requisitos, testes e limitações: [manutenção de segurança](../SECURITY_MAINTENANCE.md).
