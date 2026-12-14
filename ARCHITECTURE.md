# Arquitetura

Este documento cobre o que o desafio pede: contratos, política de sessão, estado do carrinho, estratégia de cache, reconciliação REST × Socket.IO, limitações, decisões de UX e desvios do Figma. O desenho estrutural (camadas, anatomia dos módulos, seams) está em [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md). O modelo de domínio está em [`docs/DOMINIOS.md`](docs/DOMINIOS.md).

Legenda: **[implementado]** já roda no código; **[planejado]** é a decisão tomada que a fatia correspondente vai implementar.

## Visão geral

- **DDD:** oito bounded contexts (`identity`, `catalog`, `favorites`, `cart`, `pricing`, `checkout`, `collector`, `wallets`), cada um em `src/modules/<ctx>` com uma interface pública (`index.ts`). Os contratos em `src/contracts` são a _published language_ entre o cliente e o backend simulado.
- **Módulos profundos:** pouca superfície e muito comportamento por trás (`EthAmount`, `CatalogQuery`, `RealtimeClient`, `MockDb`, `purchaseAttempt`).
- **Colocation:** UI de uso único fica junto da rota (`routes/-home/`), features agrupam componente, hook e skeleton, e testes unitários ficam ao lado do código.
- **A rede é o seam principal:** o app só conhece axios e socket.io-client reais. O MSW substitui o backend _na rede_ em dev, na demo e nos testes ([ADR-0002](docs/adr/0002-rede-como-seam.md)).

## Contratos REST e eventos

- REST: [`docs/contracts/rest.md`](docs/contracts/rest.md). Fonte de verdade: schemas zod em `src/contracts/*.ts`.
- Eventos: [`docs/contracts/events.md`](docs/contracts/events.md). Fonte de verdade: `src/contracts/events.ts`.

O cliente valida toda resposta na entrada (`apiRequest(schema, …)`), e o mock monta toda resposta com o mesmo schema (`contractJson`). Um desvio de contrato vira `ApiError('CONTRACT_VIOLATION')` em vez de um `undefined` silencioso na UI. **[implementado]**

## Política de sessão

- **[implementado]** `GET /auth/session` define o estado da sessão. Um 401 (`UNAUTHENTICATED`/`SESSION_EXPIRED`) vira `session = null`, que é estado normal de visitante.
- **[implementado]** O token bearer fica em `localStorage` e o interceptor do axios o anexa ([ADR-0004](docs/adr/0004-sessao-bearer-localstorage.md)).
- **[implementado]** Qualquer `401 SESSION_EXPIRED` em qualquer requisição dispara `onSessionExpired`, que remove o token e as queries `['private', …]`, zera a sessão no cache e redireciona para `/login?redirect=<href atual>&reason=expired`.
- **[implementado]** `/_authenticated` (layout sem path) protege checkout, pedidos, perfil e carteiras via `beforeLoad` e redireciona com `redirect`. O `redirect` do login só aceita paths da mesma origem, o que evita open redirect.
- **[implementado]** O socket se reconecta com as novas credenciais quando o usuário muda. Eventos com `scope.userId` diferente da sessão atual são descartados.
- **[planejado]** Login, cadastro e logout. Logout e troca de usuário vão limpar `['private']`, desconectar o socket e resetar o ledger de eventos.
- **[implementado]** A tentativa de compra (chave de idempotência, cotação usada e pedido) fica em `localStorage`, e o conteúdo que a identifica inclui o `userId`: outro colecionador no mesmo navegador nunca retoma o pedido de quem comprou antes.

## Estado do carrinho **[planejado]**

- O carrinho é recurso do servidor (simulado). Visitantes têm um carrinho identificado por `guestCartToken`, enviado em header pelo interceptor.
- No login, o servidor faz o merge do carrinho de visitante de forma atômica, respeitando disponibilidade e `maxPerOrder`, e o cliente descarta o token.
- O cupom é parte do carrinho (`PUT/DELETE /cart/coupon`), validado pelo servidor (`COUPON_INVALID`/`COUPON_EXPIRED`).
- Subtotal, desconto, taxa e total vêm sempre da cotação (`POST /quotes`). O cliente não recalcula total; só formata. `EthAmount` é usado para exibir subtotais de linha e diferenças.
- `nft.updated` invalida carrinho e cotação. O checkout confirma o total exibido: mudança de preço aparece destacada e não bloqueia a compra, porque o colecionador vê o novo total antes de confirmar. Esgotado ou estoque insuficiente bloqueiam. Se a cotação mudou entre a tela e o envio, o servidor recusa com `QUOTE_STALE` e a tela pede nova confirmação.

## Estratégia de cache, retries e sincronização **[implementado]**

| Aspecto              | Política                                                                                                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Query keys           | Públicas: `['catalog', 'list', params]`, `['catalog', 'detail', id]`, `['catalog', 'highlights']`. Privadas (planejado): `['private', userId, …]`. Visitante (planejado): `['guest', guestId, 'cart']` |
| `staleTime`          | 30 s (o catálogo também é empurrado por eventos)                                                                                                                                                       |
| `gcTime`             | 5 min                                                                                                                                                                                                  |
| Retries de query     | Só erros com `retryable: true` (5xx, rede, timeout), no máximo 2, backoff exponencial (500 ms → 4 s). 4xx nunca                                                                                        |
| Retries de mutation  | Nenhum automático. O pedido repete com a **mesma** `Idempotency-Key` (planejado)                                                                                                                       |
| Respostas obsoletas  | `signal` do Query repassado ao axios (cancelamento), e key por parâmetros (uma resposta antiga nunca é exibida para filtros novos)                                                                     |
| Paginação            | `placeholderData: keepPreviousData`: a página anterior fica visível (esmaecida, `aria-busy`) até a próxima chegar                                                                                      |
| Router × Query       | `defaultPreloadStaleTime: 0`: o router sempre consulta o Query, que decide o cache. Loaders fazem `prefetchQuery` (home) ou `ensureQueryData` (detalhe, que precisa de 404)                            |
| Atualização otimista | Planejado no toggle de favorito (snapshot, rollback em erro, invalidate no settle)                                                                                                                     |

## Reconciliação REST × Socket.IO **[implementado]**

1. Todo evento traz `id`, `resource {type, id}` e `version` (versão do recurso **após** a mudança).
2. `RealtimeClient` valida o envelope, descarta escopo de outro usuário e consulta o `EventLedger`:
   - id já visto → `duplicate` (descartado);
   - `version` ≤ última versão vista do recurso → `stale` (descartado).
3. Os handlers de cada contexto aplicam o evento no cache **só se** `event.version > versão no cache`. Uma resposta REST mais nova que o evento vence.
4. Na reconexão, todas as queries marcadas com `meta.realtime` são invalidadas, e as ativas refazem o fetch. Assim, eventos perdidos durante a queda são recuperados pela REST.
5. Listeners são removidos no `disconnect`/unmount. Ao trocar de sessão, o socket é recriado e o ledger zerado.

## Mocking (MSW)

- REST: `http` handlers em `src/mock-server/resources/<ctx>/handlers.ts`, com regras de negócio em `service.ts` (testadas com Vitest).
- Socket.IO: `ws.link` + `@mswjs/socket.io-binding` (`toSocketIo`). O hub roteia por usuário (token do pacote CONNECT), envia o heartbeat e guarda um log para replays.
- **Limitações do transporte** ([ADR-0001](docs/adr/0001-msw2-socketio-binding.md)):
  - só WebSocket (`transports: ['websocket']`), porque o MSW não intercepta long-polling;
  - só o namespace padrão, sem ack nem binário;
  - path `/realtime/` em vez de `/socket.io/`, porque o MSW remove esse prefixo ao casar URLs e colidiria com o WebSocket de HMR do Vite;
  - o "servidor" vive dentro da aba, então não há sincronização entre abas;
  - MSW fixo na v2, porque a binding publicada não suporta MSW 3.
- Persistência: snapshot versionado em `localStorage`. `reset(scenario)` reconstrói o estado inteiro a partir de fixtures determinísticas (seed).
- Os contadores de falhas dos cenários persistem: um refresh não "reinicia" uma falha que já aconteceu.

## Acessibilidade (decisões até aqui)

- Skip link, `<main id="main">`, navegação com `aria-label`, `aria-current` na paginação e na edição selecionada.
- Card inteiro clicável com **um** único link (pseudo-elemento), o que dá um tab stop por card. Esgotado é indicado por texto ("Sold out"), não só por opacidade.
- Filtros de categoria usam `aria-pressed`. Busca e ordenação têm `<label>` associado.
- Skeletons com shimmer têm `aria-hidden`, a lista em carregamento tem `aria-busy` e `prefers-reduced-motion` congela a animação.
- `LiveAnnouncerProvider` provê regiões `aria-live` (polite/assertive) para feedback de mutations e de tempo real. O indicador de conexão é um `role="status"`.

## Performance

Auditoria atual (Lighthouse 12.6.1, 3 execuções por página e perfil, mediana), com build otimizado e cenário `default`: [`reports/lighthouse/summary.md`](reports/lighthouse/summary.md). Metas do enunciado: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 90.

| Perfil  | Página          | Perf | A11y |  BP | SEO |    LCP |   CLS |    TBT |
| ------- | --------------- | ---: | ---: | --: | --: | -----: | ----: | -----: |
| mobile  | `/`             |   80 |   97 |  96 |  92 | 3,89 s | 0,002 | 229 ms |
| mobile  | `/nfts/nft-001` |   79 |   96 |  96 |  92 | 4,02 s | 0,003 | 253 ms |
| desktop | `/`             |   94 |   97 |  96 |  92 | 1,41 s | 0,001 |   9 ms |
| desktop | `/nfts/nft-001` |   99 |   96 |  96 |  92 | 0,91 s | 0,002 |   2 ms |

**Status frente às metas:** desktop cumpre todas as metas (home 94, detalhe 99). Mobile **não** cumpre Performance (79–80 contra 90). O shell estático da home (opção escolhida: "shell só na home") subiu o mobile de 78 para 80, mas o LCP continua sendo o `<h1>` que o React renderiza depois que o worker do MSW inicia, então o ganho é pequeno. Para passar de 90 no mobile é preciso a opção (b): mudar a ordem de boot para renderizar antes do MSW, o que exige um ADR novo. Accessibility, Best Practices e SEO cumprem nos quatro casos. A linha de base do scaffold dava 89 no mobile; a queda acompanha o crescimento dos chunks (o chunk de render passou de ~284 KB sem gzip) e precisa ser investigada antes de declarar a meta atingida.

**Causa do LCP mobile:** a cadeia é `main` → chunk do MSW (≈167 KB gzip) → registro e ativação do service worker → render → dados → imagem. O MSW precisa estar ativo antes da primeira requisição e faz parte da entrega auditada. Mitigações previstas para a fatia de UI:

- shell estático da home no `index.html` (feito; ganho pequeno, ver Status acima) e skeleton;
- `preload` da imagem de destaque;
- dividir o chunk do mock (zod/fixtures);
- trocar SVGs placeholder pelos assets otimizados do Figma.

## Limitações

- Backend, blockchain, carteiras e pagamentos são simulados. Referências de transação e links de explorer serão fictícios.
- O estado do mock é por navegador: duas abas compartilham `localStorage` mas não eventos.
- A sessão bearer em `localStorage` é aceitável apenas no ambiente simulado ([ADR-0004](docs/adr/0004-sessao-bearer-localstorage.md)).

## Decisões de UX

- O estado do catálogo vive na URL. Digitar na busca **substitui** a entrada do histórico (debounce de 300 ms), enquanto filtros e ordenação **empilham** entradas, então "Voltar" desfaz o último filtro.
- Qualquer mudança de busca, filtro ou ordenação volta para a página 1.
- Falha de destaques: a seção some, porque é decorativa e o catálogo continua utilizável. Falha do catálogo: painel com "Try again". Falha em refetch com dados em tela: banner, mantendo os resultados anteriores.
- Rotas ainda não implementadas dizem explicitamente que não estão disponíveis (nenhum sucesso falso).

## Desvios do Figma e substituições de assets

- **Tokens visuais provisórios.** As cores (`#2b2b2b`, `#3b3b3b`, `#a259ff`…), as fontes (Work Sans + Space Mono, self-hosted via Fontsource) e os raios são placeholders até a extração dos tokens do Figma. Todos estão centralizados em `src/app/styles/globals.css`.
- **Imagens provisórias.** As artes dos NFTs e os avatares são SVGs gerados (`scripts/generate-placeholder-art.mjs`) até a exportação dos assets do Figma.
- **Idioma.** Os textos da UI estão em inglês e `lang="en"`, presumindo um layout em inglês. Isso precisa ser confirmado no Figma.
- **Filtro de preço.** A faixa de preço é suportada pela URL e pela API, mas ainda não tem controle na UI.

## Status das fatias

| Fatia                                                                       | Status                                                |
| --------------------------------------------------------------------------- | ----------------------------------------------------- |
| Fundação (tooling, contratos, http, realtime, mock server, E2E, Lighthouse) | ✅                                                    |
| Catálogo (busca, filtros, ordenação, paginação, destaques)                  | ✅ funcional, visual provisório                       |
| Detalhe (galeria, edições)                                                  | 🟡 parcial (quantidade, favoritos e compra pendentes) |
| Identidade (cadastro, login, logout, expiração)                             | ✅ funcional, visual provisório                       |
| Favoritos (otimista + rollback)                                             | ✅ funcional, visual provisório                       |
| Carrinho + cotação + cupom                                                  | ✅ funcional, visual provisório                       |
| Carteiras + perfil                                                          | ✅ funcional, visual provisório                       |
| Checkout + pedidos (idempotência, pendente/confirmado/recusado)             | ✅ funcional, visual provisório                       |
| Fidelidade ao Figma, regressão visual, ajustes de performance               | ⏳                                                    |
