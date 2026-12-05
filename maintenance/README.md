# Validação da manutenção de segurança

Estado final, alterações e limites: [SECURITY_MAINTENANCE.md](../SECURITY_MAINTENANCE.md).

Executar a partir da raiz do checkout, após instalar as dependências dos dois projetos:

```sh
node maintenance/smoke.cjs
node maintenance/firebase-sdk-smoke.cjs
npm test --prefix backend
npm test --prefix frontend
npm run build --prefix frontend
npm run lint --prefix backend
npm run lint --prefix frontend
npm audit --prefix backend
npm audit --prefix frontend
```

Os scripts usam apenas dados sintéticos. O smoke HTTP cria servidores temporários em 127.0.0.1 e substitui os serviços de usuário e pagamento. As rotas usam páginas locais substitutas. O smoke Firebase verifica APIs reais e referências locais sem credenciais nem operações de nuvem.

Os arquivos *-expanded-audit.json registram a auditoria completa final em 2026-12-05. Logs de execução e materiais históricos permanecem locais e são ignorados pelo Git. As auditorias devem ser renovadas antes de uma futura publicação.
