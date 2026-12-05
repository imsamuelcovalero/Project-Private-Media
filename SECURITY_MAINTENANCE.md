# Manutenção de dependências — 5 de dezembro de 2026

Estado final local: `npm audit` completo, incluindo desenvolvimento, informa **0 vulnerabilidades conhecidas** no frontend e no backend. Os lockfiles finais são a referência; isso não constitui uma auditoria de segurança de toda a aplicação nem garante ausência de falhas desconhecidas.

## Local e publicação

Alterações somente em `/mnt/dados-linux/outros/Freelances/Project-Private-Media-security`, clone do remoto oficial no commit `8cde22ca9bdabbb778f27ce56011d1dc35692bdc` (main). Os checkouts normal e v1 foram preservados. As correções foram registradas em commit local após revisão do diff. Nenhum push, PR, merge ou deploy foi feito. O repositório público e seus alertas não foram alterados.

## Mudanças finais

- Mantida a correção React Router/DOM 7.18.5 para GHSA-x8j4-g9rr-8j87 e advisories posteriores.
- Substituído Create React App/Webpack por Vite 8.4.1 + plugin React 6.3.1. `npm start` continua disponível na porta 3000; `npm run build` continua gerando `frontend/build`. `npm run start:prod` agora serve o build existente via Vite preview para conferência local, sem deploy. A entrada HTML fica em frontend/index.html.
- Variáveis públicas REACT_APP_* preservadas pelo envPrefix do Vite, acessadas por import.meta.env. Só configurações públicas devem usar esse prefixo. Nunca incluir credenciais administrativas no frontend.
- Removidos do frontend Firebase Admin, serviceworker, browserify-fs e outras dependências/polyfills e ferramentas sem uso encontrado. Firebase cliente em 12.10.0, compatível com Node 22; versões mais novas examinadas exigiam Node 24.12. Override específico de @firebase/firestore → @grpc/grpc-js ^1.13.6 resolve 1.14.7 e corrige os advisories de gRPC sem downgrade para Firebase 9 sugerido pelo audit. Validado carregamento do SDK e construção de referências locais; a integração com emulador/nuvem não foi executada.
- Firebase Admin atualizado para 14.5.1 no backend; todos os usos de admin.auth()/admin.firestore()/admin.credential.cert foram convertidos para as APIs modulares de firebase-admin/auth, firestore e app. Carregamento e referências locais foram testados com o SDK real.
- Mercado Pago backend 1.5.17 → 3.7.0 e SDK React → 1.2.0. Serviço adaptado a MercadoPagoConfig/Payment, create/get/cancel e respostas diretas (sem .body). Credencial só é exigida quando há operação. Removidos logs de payloads e respostas de pagamento desse serviço.
- Removido bcrypt e outras dependências backend sem uso encontrado. Nodemon e ferramentas antigas de teste/lint foram substituídos pelo watch/test nativos do Node e ESLint 10 com configuração flat. Mantidos Express 4, Multer 2 e Socket.IO 4 com versões corrigidas, sem overrides globais.
- Lockfiles regenerados e conferidos com npm ci. Node **>=22.12.0** agora é requisito dos dois projetos.
- Testes adicionados: 6 de migração de pagamento e 11 de rotas. O teste de rotas usa Content real e substitui as páginas por marcadores, sem carregar serviços externos.

## Evidências finais

Arquivos em maintenance/. Os JSONs finais e scripts são versionados; logs de execução permanecem locais e podem ser reproduzidos pelos comandos abaixo:

| Verificação | Resultado | Evidência |
|---|---|---|
| npm ci --ignore-scripts --no-audit, ambos | Passou | backend-final-ci.log, frontend-final-ci.log |
| npm audit completo, backend | 0 em todas as severidades | backend-expanded-audit.json |
| npm audit completo, frontend | 0 em todas as severidades | frontend-expanded-audit.json |
| npm run build --prefix frontend | Passou; aviso de chunk grande | frontend-vite-build.log |
| npm test --prefix backend | 6 passaram | backend-final-test.log |
| npm test --prefix frontend | 11 passaram | frontend-final-test.log |
| npm run lint, ambos | 0 erros; 9 warnings backend e 30 frontend | *-final-lint.log |
| node maintenance/smoke.cjs | Passou: rotas, app /coffee, 404, CORS, upload em memória e handshake Socket.IO | smoke-final.log |
| node maintenance/firebase-sdk-smoke.cjs | Passou: APIs modulares reais Admin, Firebase cliente e gRPC sem chamadas externas | firebase-sdk-smoke.log |
| npm start frontend, navegador Chrome | Login renderizado; botão de cadastro navegou para /register e exibiu formulário | frontend-start.log; observação de navegador desta sessão |
| git diff --check | Passou | verificação terminal |

O servidor de teste foi encerrado. Os comandos de instalação usaram --ignore-scripts; os builds e testes necessários foram invocados explicitamente. Todas as entradas de teste foram sintéticas. Não houve exploração de vulnerabilidades nem uso de credenciais/dados reais.

## Reprodução

Com Node >=22.12 e npm:

```sh
npm ci --prefix backend --ignore-scripts
npm ci --prefix frontend --ignore-scripts
npm audit --prefix backend
npm audit --prefix frontend
npm test --prefix backend
npm test --prefix frontend
npm run lint --prefix backend
npm run lint --prefix frontend
npm run build --prefix frontend
node maintenance/smoke.cjs
node maintenance/firebase-sdk-smoke.cjs
```

Para desenvolvimento frontend, configurar frontend/.env a partir de .env.example e executar `npm start --prefix frontend`. A variável REACT_APP_API_URL mantém o fallback http://localhost:3001. O backend mantém a entrada `npm start --prefix backend`, que depende da configuração Firebase privada existente; essa inicialização completa e os fluxos autenticados não foram executados com credenciais reais.

## Limites e histórico

Não foram confirmados autenticação, regras Firestore, persistência, mídia e pagamento ponta a ponta com emuladores ou nuvem. Os testes de pagamento usam o SDK real com métodos de rede substituídos; não criam, consultam nem cancelam pagamentos reais. A visualização no navegador cobriu login e navegação para cadastro, sem enviar formulários.

Os JSONs e relatórios anteriores em maintenance são históricos e podem conter contagens maiores. As simulações antigas não representam o estado final. Os materiais históricos e logs foram excluídos do versionamento pelo maintenance/.gitignore; somente scripts, instruções atuais e auditorias finais entram no commit.

Fontes de manutenção: https://vite.dev/guide/ e https://github.com/mercadopago/sdk-nodejs . O relatório histórico local maintenance/critical-review/REVIEW.md foi mantido fora do commit; o estado atual descrito aqui substitui as pendências anteriores.
