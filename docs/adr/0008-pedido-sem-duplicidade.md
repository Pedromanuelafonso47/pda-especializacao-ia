# ADR-0008 — Pedido sem duplicidade por tentativa de compra

**Status:** aceito · 2026-12-14 (implementado em `641c71e` e `360712d`, coberto por E2E em `e2e/specs/05-checkout.spec.ts`)

Numeração 0008 porque `0001` a `0007` já existem neste projeto.

## Contexto

O colecionador pode tocar duas vezes em "confirmar" ou perder a resposta do servidor e tentar de novo. Sem uma regra clara, isso pode gerar dois pedidos para a mesma compra (ver [`RESEARCH.md`](../../RESEARCH.md)). O enunciado exige que o cliente impeça pedidos duplicados em cliques repetidos e reenvios após timeout (CHALLENGE §3, "Pagamento e confirmação").

## Decisão

Cada tentativa de compra recebe um identificador próprio, criado uma vez por tentativa e reenviado em todo reenvio daquela tentativa. Regras:

- Mesmo identificador e mesmo conteúdo devolvem o mesmo pedido.
- Mesmo identificador com conteúdo diferente é recusado com conflito e não cria pedido.
- A interface não envia nova tentativa enquanto o pedido estiver pendente.

O servidor simulado guarda a relação entre identificador e pedido.

## Alternativas consideradas

- **A: desabilitar o botão no primeiro clique.** Não basta: a espera longa e o recarregamento da página continuam criando risco.
- **B: consultar pedidos recentes antes de criar.** Funciona só se a consulta for confiável, e não cobre a perda da resposta do servidor.
- **C: deixar o servidor decidir sem identificador do cliente.** Não distingue um novo pedido de um reenvio.

## Consequências

- Ganho: reenvios e cliques repetidos não cobram duas vezes.
- Custo: o servidor precisa guardar o identificador da tentativa e a relação com o pedido.
- Risco aceito: se o colecionador trocar de conteúdo e reenviar com o mesmo identificador, a compra é recusada e ele precisa iniciar outra tentativa.
