# Research: pedido duplicado no pagamento

Escala M. Fonte: [`docs/CHALLENGE.md`](docs/CHALLENGE.md), §3 "Pagamento e confirmação", e §7 "Tempo real".

## Quem sente a dor

O colecionador que está comprando um NFT, geralmente pelo celular, em uma rede instável.

## Quando acontece

Na última etapa da compra, depois de revisar o pedido e confirmar o pagamento. Dois momentos são os mais comuns:

1. **Clique repetido:** a tela demora a responder e o colecionador toca de novo em "confirmar".
2. **Espera longa:** a confirmação não chega a tempo, ele recarrega a página ou tenta de novo.

## O que acontece hoje, sem a solução

O colecionador não sabe se o primeiro toque funcionou. Se tentar de novo, pode pagar duas vezes pela mesma peça ou ficar com dois pedidos para cancelar. Se o pedido for criado mas a resposta se perder, ele vê a tela de erro e acha que não comprou, mesmo tendo comprado.

## Custo

- **Dinheiro:** cobrança em dobro ou estorno manual.
- **Confiança:** o colecionador deixa de comprar no marketplace.
- **Estoque:** uma unidade rara vendida duas vezes vira uma promessa que não pode ser cumprida.

## O que o colecionador precisa ver

- Que a compra foi feita uma única vez, mesmo com clique repetido ou espera longa.
- Se o pedido está pendente, confirmado ou recusado, e a tela não deixa enviar de novo enquanto ele está pendente.
- Que o carrinho continua como estava se a compra falhar.

## Fora deste problema

- Mudança de preço com o NFT no carrinho (outro problema, outra fatia).
- Sessão expirada no meio do checkout.
- Detalhes de implementação, que não entram aqui.
