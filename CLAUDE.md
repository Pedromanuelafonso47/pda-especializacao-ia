# NFT Marketplace

Marketplace de NFTs (React + TypeScript) com backend simulado em `src/mock-server` (MSW REST + Socket.IO) e testes E2E em `e2e/`.

`AGENTS.md` traz as regras rígidas (imports entre contextos, mocks, `EthAmount`). Este arquivo define o fluxo de trabalho.

## Stack

- React 19, TypeScript, Vite, TanStack Router/Query, Tailwind + shadcn/ui, Zod
- Vitest (unit), Playwright (E2E), MSW 2 + Socket.IO (mock-server)
- pnpm 10, Node 24 (`.nvmrc`)

## Comandos

- Instalar: `pnpm install`
- Dev: `pnpm dev`
- Typecheck: `pnpm typecheck`
- Lint: `pnpm lint`
- Testes unit: `pnpm test:unit`
- Testes E2E: `pnpm test:e2e`
- Build: `pnpm build`

## Fluxo de trabalho (obrigatório)

1. Ler `AGENTS.md` e os docs relevantes antes de mexer em código: `docs/GUIDELINES.md`, `docs/DOMINIOS.md`, `docs/ARQUITETURA.md`, `ARCHITECTURE.md` e os ADRs em `docs/adr/`.
2. Tarefa não trivial: apresentar um plano e esperar aprovação (`/plan`).
3. Escrever o teste primeiro (TDD) quando houver regra de negócio.
4. Mudanças pequenas. Um commit = uma intenção.
5. Antes de finalizar: `pnpm typecheck && pnpm lint && pnpm test:unit && pnpm test:e2e`. Não declarar "pronto" sem rodar.

## Arquitetura e domínio

- Usar os termos de `docs/DOMINIOS.md` (linguagem ubíqua). Nunca inventar nomes de domínio.
- Decisões de arquitetura ficam em `docs/adr/` (template em `0000-template.md`). Não desfazer uma decisão sem um novo ADR.

## Regras

- NÃO instalar dependência nova sem justificar e pedir aprovação (verificar se o pacote existe).
- NÃO ler, imprimir ou commitar segredos (`.env*`).
- NÃO alterar testes só para fazê-los passar.
- NÃO refatorar código fora do escopo da tarefa.
- Se algo estiver ambíguo, perguntar em vez de assumir.

## Convenções

- Respostas e docs em português (pt-BR); código, identificadores e commits em inglês.
- Commits: Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`).
- Formatação: Prettier (`pnpm format`).

## Glossário do marketplace (semana 5)

Termos do enunciado, para o TLC e o OpenSpec. Fonte completa: `GLOSSARIO.md`.

- Catálogo (`src/modules/catalog/`): NFT, Edição, Consulta (busca, filtros, ordenação e página, na URL).
- Compra (`src/modules/checkout/`): Pedido (pendente → confirmado ou recusado), Cotação, Cupom.
- Palavra que muda de sentido: disponibilidade. No Catálogo informa a vitrine; na Compra é confirmada pelo servidor no instante de pagar.
