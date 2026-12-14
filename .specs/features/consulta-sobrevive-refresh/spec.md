# Consulta sobrevive a refresh Specification

**Approved**: [pendente - aguarda aprovação do colecionador/dono do projeto]

## Problem Statement

O colecionador monta uma Consulta no Catálogo (busca, filtros, ordenação e página) e perde tudo ao recarregar a página ou voltar pelo histórico. O enunciado exige que a Consulta viva na URL e sobreviva a refresh e navegação (CHALLENGE §3, "Catálogo e detalhe"). Contexto do glossário: **Catálogo**.

## Goals

- [ ] Recarregar a página mantém busca, filtros, ordenação e página, com os mesmos NFTs na lista.
- [ ] Voltar/avançar pelo histórico restaura a Consulta exata daquela entrada.

## Out of Scope

| Feature                             | Reason                                                                        |
| ----------------------------------- | ----------------------------------------------------------------------------- |
| Favoritos, carrinho e cotação       | Outros contextos; não são Consulta                                            |
| Detalhe do NFT (edição, quantidade) | Fora do Catálogo nesta fatia                                                  |
| Estado de Consulta em localStorage  | Não cobre link compartilhado nem histórico (ADR a registrar se virar decisão) |

---

## Must never

| #   | Must never                                             | Criterion |
| --- | ------------------------------------------------------ | --------- |
| N1  | Uma Consulta aparecer com filtros que não estão na URL | CAT-01    |
| N2  | Mudar filtro manter uma página maior que a 1           | CAT-03    |

## External behavior

None - a feature não chama terceiros; usa a API simulada (MSW) já existente.

## Assumptions & Open Questions

| Assumption / decision                                           | Chosen default                                                    | Rationale                                                    | Confirmed? |
| --------------------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------ | ---------- |
| Nomes dos parâmetros de URL (`q`, `sort`, `page`, filtros)      | Seguir o contrato REST já documentado em `docs/contracts/rest.md` | O código deve ler o contrato, não inventar                   | n          |
| Filtro "disponível" usa a disponibilidade de vitrine (Catálogo) | Vitrine, não confirmação de compra                                | GLOSSARIO: disponibilidade no Catálogo informa, não bloqueia | n          |
| Lista de categorias de filtro                                   | Vem da API, não é fixa no código                                  | Evita duplicar dado de domínio                               | n          |

**Open questions:** pendentes: (1) a Consulta vazia deve oferecer "limpar filtros" ou "voltar ao início"? (default: "limpar filtros", CAT-04); (2) confirmar que o filtro "disponível" usa a vitrine e não a confirmação de compra (default: vitrine); (3) confirmar que a lista de categorias vem da API (default: sim). Aguardam resposta antes da aprovação.

## Answers

none - no question was asked yet

## User Stories

### P1: Consulta mantida na URL ⭐ MVP

**User Story**: As a colecionador, I want a minha busca e meus filtros preservados na URL so that eu recupere a mesma lista ao recarregar ou voltar.

**Why P1**: sem isso o Catálogo não cumpre a exigência de refresh e histórico do enunciado.

**Acceptance Criteria** (each line is one EARS pattern, and starts with its requirement ID):

1. **CAT-01** The system SHALL manter busca, filtros, ordenação e página exclusivamente nos parâmetros da URL.
2. **CAT-02** WHEN o colecionador recarrega a página THEN o sistema SHALL exibir os mesmos NFTs, na mesma ordenação e página, com busca e filtros preenchidos.
3. **CAT-03** WHEN a busca, um filtro ou a ordenação muda THEN o sistema SHALL voltar para a página 1 na mesma navegação.
4. **CAT-04** IF a Consulta não retorna NFTs THEN o sistema SHALL exibir o estado vazio com a ação "limpar filtros" e manter na URL só os parâmetros aplicados.
5. **CAT-05** WHEN o colecionador usa voltar do navegador após abrir um NFT THEN o sistema SHALL restaurar a Consulta daquela entrada do histórico.

**Independent Test**: aplicar busca "azul" + categoria "arte" + ordenação, recarregar, e voltar pelo histórico após abrir um NFT.

---

## Differences from the source

None - sem captura binding para esta fatia.

## Sources

- `docs/CHALLENGE.md` §3 "Catálogo e detalhe" - Consulta na URL, refresh, histórico, reinício da paginação
- `docs/contracts/rest.md` - listagem com busca, filtros, ordenação e paginação
- `GLOSSARIO.md` - termos Consulta, NFT, Edição e a palavra disponibilidade
