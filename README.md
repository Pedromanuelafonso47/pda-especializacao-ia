# NFT Marketplace

Marketplace de NFTs em React + TypeScript com APIs, sessão, carteiras, pagamentos e tempo real **simulados** (MSW + Socket.IO). O enunciado original está em [`docs/CHALLENGE.md`](docs/CHALLENGE.md).

> **Status:** fatias de identidade, favoritos, carrinho e cotação, carteiras, checkout e pedidos e perfil do colecionador prontas, com E2E em desktop e mobile. Regressão visual com baselines `win32` (os `darwin` valem só para macOS). Lighthouse: desktop cumpre as metas; mobile fica abaixo de Performance (ver [`ARCHITECTURE.md`](ARCHITECTURE.md#performance)). Deploy na Vercel ainda não publicado. Ver [`ARCHITECTURE.md`](ARCHITECTURE.md#status-das-fatias).

- Demo: _a publicar (Vercel; ainda não publicado)_
- Arquitetura: [`ARCHITECTURE.md`](ARCHITECTURE.md) · [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md)
- Domínio e linguagem ubíqua: [`docs/DOMINIOS.md`](docs/DOMINIOS.md)
- Convenções de código: [`docs/GUIDELINES.md`](docs/GUIDELINES.md)
- Contratos: [`docs/contracts/rest.md`](docs/contracts/rest.md) · [`docs/contracts/events.md`](docs/contracts/events.md)
- Decisões: [`docs/adr/`](docs/adr)

## Requisitos

- Node.js ≥ 22 (`.nvmrc` fixa a 24)
- pnpm 10 (`corepack enable` usa a versão de `packageManager`)

## Setup

```bash
corepack enable
pnpm install
pnpm exec playwright install chromium   # browsers dos testes E2E e do Lighthouse
pnpm dev                                # http://localhost:5173 (mocks ativos)
```

Nenhum serviço externo é necessário: o backend inteiro roda no browser via MSW.

## Comandos

| Comando                                        | O que faz                                                                                        |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `pnpm dev`                                     | Desenvolvimento com mocks (REST + Socket.IO)                                                     |
| `pnpm build`                                   | Verificação de tipos + build otimizado em `dist/` (mocks incluídos: é o build de demonstração)   |
| `pnpm preview`                                 | Serve `dist/` em http://localhost:4173                                                           |
| `pnpm typecheck`                               | `tsc -b`                                                                                         |
| `pnpm lint`                                    | ESLint, incluindo as regras de dependência entre camadas e contextos                             |
| `pnpm format` / `pnpm format:check`            | Prettier                                                                                         |
| `pnpm test:unit`                               | Vitest (regras de domínio puras, testes colocados `*.test.ts`)                                   |
| `pnpm test:e2e`                                | Playwright em Chromium, desktop (1440) e mobile (390), contra o build com mocks                  |
| `pnpm test:e2e:ui`                             | Playwright UI mode                                                                               |
| `pnpm test:visual` / `pnpm test:visual:update` | Regressão visual (baselines em `e2e/visual/__screenshots__`)                                     |
| `pnpm audit:lighthouse`                        | Lighthouse mobile + desktop, 3 execuções por página, medianas em `reports/lighthouse/summary.md` |
| `pnpm mocks:init`                              | Regenera `public/mockServiceWorker.js` (após atualizar o MSW)                                    |

### Hooks de git

O `pnpm install` ativa os hooks do [Husky](https://typicode.github.io/husky/) (script `prepare`), sem passo extra:

- **pre-commit**: `lint-staged` roda Prettier (`--check`) e ESLint nos arquivos staged.
- **commit-msg**: `scripts/check-commit-msg.mjs` exige [Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/) (`feat(checkout): ...`, `fix!: ...`).

Como `git commit --no-verify` pula os hooks locais, o CI roda `pnpm lint`, valida as mensagens de todos os commits do PR e procura segredos com o gitleaks.

Relatórios: `playwright-report/` (HTML, com traces das falhas em `test-results/`) e `reports/lighthouse/` (HTML/JSON por execução + resumo).

## Variáveis de ambiente

Ver [`.env.example`](.env.example). `.env.development` e `.env.production` são versionados e ativam os mocks, porque não existe backend real.

| Variável            | Padrão    | Descrição                                                              |
| ------------------- | --------- | ---------------------------------------------------------------------- |
| `VITE_API_MOCKING`  | `enabled` | `enabled` liga o MSW antes do primeiro render                          |
| `VITE_API_ORIGIN`   | _(vazio)_ | Origem da API; vazio = mesma origem (necessário para o MSW no browser) |
| `VITE_REALTIME_URL` | _(vazio)_ | Origem do Socket.IO; vazio = mesma origem                              |

## Mocks e cenários

O MSW intercepta REST (`/api/v1/*`) e o Socket.IO (path `/realtime/`, só WebSocket). O estado do backend simulado (catálogo, sessões, etc.) persiste no `localStorage` (`nft-mock:db`) para sobreviver a refresh.

**Selecionar/resetar um cenário** (o reset restaura integralmente o estado conhecido):

- Em qualquer URL: `?scenario=<id>`, por exemplo `http://localhost:5173/?scenario=slow-network`. O parâmetro é removido após aplicado.
- No botão **Mocks** (canto inferior esquerdo, presente também no build publicado).
- Via HTTP: `POST /__mock/reset` com `{ "scenario": "<id>" }`.

| Cenário                 | Comportamento                                                                                              |
| ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| `default`               | Catálogo completo (64 NFTs, 8 categorias), latência 60–180 ms                                              |
| `empty-catalog`         | Nenhum NFT: estados vazios                                                                                 |
| `slow-network`          | Toda chamada leva 2,5 s: skeletons visíveis                                                                |
| `variable-latency`      | Latência determinística (seed) entre 100 ms e 2 s                                                          |
| `out-of-order`          | Listagens alternam 1,5 s / 150 ms: respostas antigas chegam depois                                         |
| `flaky-catalog`         | 3 primeiras listagens falham com 503 (retry automático → erro → "Try again" recupera)                      |
| `server-errors`         | Catálogo sempre responde 500                                                                               |
| `offline`               | Toda requisição de API falha na rede                                                                       |
| `session-expired`       | Sessões duram 4 s: a expiração durante a navegação é reproduzível                                          |
| `payment-declined`      | Pedidos são aceitos, mas o pagamento é recusado ao liquidar; o carrinho continua como estava               |
| `order-response-lost`   | O primeiro pedido é criado mas a resposta se perde; o reenvio recupera o mesmo pedido                      |
| `wallet-rejects`        | Toda tentativa de conexão de carteira é recusada (409 `WALLET_REJECTED`); cadastro e edição seguem normais |
| `favorites-unavailable` | Alterar favoritos sempre falha com 503: a UI volta ao estado anterior e avisa                              |

Cenários de sessão expirada, cupom, preço alterado no checkout, timeout de pedido e pagamento recusado entram com as fatias correspondentes.

**Disparar eventos do "servidor"** (painel Mocks ou HTTP):

| Endpoint                                                                                                     | Efeito                                                                             |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `PATCH /__mock/nfts/:nftId` `{ "editions": [{ "id": "nft-001-standard", "price": "0.5", "available": 3 }] }` | Altera preço/estoque no banco simulado **e** emite `nft.updated`                   |
| `POST /__mock/realtime/replay` `{ "eventId": "evt-000001" }`                                                 | Reenvia um evento (duplicado/antigo)                                               |
| `POST /__mock/realtime/drop`                                                                                 | Derruba os sockets do lado do servidor (o cliente reconecta e reconcilia via REST) |
| `GET /__mock/state`                                                                                          | Cenário ativo, conexões e eventos recentes                                         |

## Reproduzir fluxos de falha

| Fluxo                           | Como                                                                                                      |
| ------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Carregamento lento + skeletons  | `/?scenario=slow-network`                                                                                 |
| Falha + nova tentativa          | `/?scenario=flaky-catalog` (erro após os retries; "Try again" recupera)                                   |
| Erro persistente                | `/?scenario=server-errors`                                                                                |
| Sem conexão                     | `/?scenario=offline`                                                                                      |
| Sessão expirada                 | `/login?scenario=session-expired`, entrar, esperar 5 s e abrir `/profile`                                 |
| Pagamento recusado              | `/login?scenario=payment-declined`, comprar um NFT e confirmar no checkout                                |
| Resposta perdida (sem duplicar) | `/login?scenario=order-response-lost`, comprar e confirmar: um só pedido, depois do reenvio automático    |
| Carteira recusada               | `/login?scenario=wallet-rejects`, entrar, abrir Carteiras e tocar em "Connect"                            |
| Favorito recusado (rollback)    | `/login?scenario=favorites-unavailable`, entrar, abrir um NFT e tocar em "Favorite"                       |
| Respostas fora de ordem         | `/?scenario=out-of-order` e troque filtros rapidamente: a UI sempre mostra o resultado dos filtros atuais |
| NFT inexistente                 | `/nfts/qualquer-coisa`                                                                                    |
| Rota inexistente                | `/nao-existe`                                                                                             |
| Preço alterado em tempo real    | Painel Mocks → "Change price" (ex.: `nft-001`)                                                            |
| Evento duplicado/antigo         | Painel Mocks → "Replay last event" (não altera a UI)                                                      |
| Queda do socket                 | Painel Mocks → "Drop socket" (indicador vai a "Reconnecting…" e volta a "Live")                           |

## Credenciais fictícias

Colecionadores de teste do backend simulado (dados fictícios, só existem no ambiente de mocks):

| E-mail               | Senha             |
| -------------------- | ----------------- |
| `ana@example.test`   | `ana-demo-2026`   |
| `bruno@example.test` | `bruno-demo-2026` |

Senhas são armazenadas apenas como hash PBKDF2-SHA256 (210 mil iterações, sal por usuário) no banco simulado. Cadastros criados na demo também ficam só no `localStorage` do navegador.

## Deploy

Vercel (`vercel.json`): instala com `pnpm install --frozen-lockfile`, roda `pnpm build`, publica `dist/` e reescreve qualquer rota para `index.html`, para que acesso direto e refresh funcionem. O `mockServiceWorker.js` é servido como arquivo estático, sem cache.

## Estrutura

```
src/
  app/            composition root (bootstrap, providers, router, query client)
  routes/         rotas finas (TanStack Router file-based); UI de uso único em pastas "-"
  modules/<ctx>/  bounded contexts: interface em index.ts, api, queries, realtime, domain/, features
  contracts/      published language (schemas zod) compartilhada com o mock server
  shared/         kernel (EthAmount, ids), http (axios), realtime (socket), ui (shadcn), a11y
  mock-server/    backend simulado (MSW): db, fixtures, cenários, rede, hub Socket.IO, controle
e2e/              Playwright: fixtures, specs, visual
lighthouse/       configuração versionada da auditoria
```
