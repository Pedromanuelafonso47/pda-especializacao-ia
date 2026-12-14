## Por quê

O colecionador monta uma Consulta (busca, filtros, ordenação e página) e perde tudo ao recarregar a página ou voltar pelo histórico. Hoje ele precisa refazer a busca do zero para chegar de novo à mesma lista de NFTs. O enunciado exige que a Consulta componha o estado da URL e sobreviva a refresh e navegação pelo histórico (CHALLENGE §3, "Catálogo e detalhe").

## O que muda

- A Consulta do Catálogo passa a viver inteiramente nos parâmetros da URL: termo de busca, filtros, ordenação e página.
- Recarregar a página ou usar voltar/avançar do navegador restaura exatamente a mesma Consulta e a mesma página de resultados.
- Filtros são combináveis entre si.
- Mudar um filtro ou a busca reinicia a paginação na página 1.
- Os parâmetros da URL são os mesmos enviados à API de listagem de NFTs; não há estado de Consulta fora da URL.

**Fora de escopo:** favoritos, carrinho, cotação, disponibilidade em tempo real e qualquer alteração no Detalhe do NFT. Nenhum contexto além do Catálogo é tocado.

## Capacidades

### Novas capacidades

- `catalog-query-url`: a Consulta do Catálogo como estado da URL (busca, filtros combináveis, ordenação, página, reinício da paginação ao mudar filtro).

### Capacidades modificadas

- Nenhuma. `openspec/specs/` está vazio neste projeto, então não há requisito existente a alterar.

## Impacto

- Código: `src/modules/catalog/` (rotas e parâmetros de busca do TanStack Router, hook de consulta do TanStack Query).
- Contrato: `docs/contracts/rest.md` já define a listagem com busca, filtros, ordenação e paginação; nenhum endpoint novo.
- Testes: testes unitários das regras de Consulta e E2E de refresh e histórico em `e2e/specs/`.
- Dependências: nenhuma nova.
