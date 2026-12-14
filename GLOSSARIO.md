# Glossário do marketplace (rascunho)

Rascunho para revisão. Os termos saem de [`docs/CHALLENGE.md`](docs/CHALLENGE.md), o enunciado. A linguagem oficial do projeto continua em [`docs/DOMINIOS.md`](docs/DOMINIOS.md).

## Contexto 1: Catálogo

- **Pasta:** `src/modules/catalog/`
- **Responsabilidade:** o que existe à venda e como o colecionador encontra.

| Termo    | Definição neste contexto                                        | Fonte no enunciado    |
| -------- | --------------------------------------------------------------- | --------------------- |
| NFT      | Obra digital listada no marketplace, com id, nome e categorias. | §3 Catálogo e detalhe |
| Edição   | Variante comprável de um NFT, com preço próprio e quantidade.   | §3 Detalhe            |
| Consulta | Busca, filtros, ordenação e página, que vivem na URL.           | §3 Catálogo e detalhe |

## Contexto 2: Compra

- **Pasta:** `src/modules/checkout/`
- **Responsabilidade:** transformar o carrinho em pedido confirmado ou recusado.

| Termo   | Definição neste contexto                                                                                                 | Fonte no enunciado         |
| ------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------- |
| Pedido  | Compra criada a partir de uma cotação. Passa de pendente para confirmado ou recusado, e nunca sai desses estados finais. | §3 Pagamento e confirmação |
| Cotação | Valores que o servidor aceita para fechar o pedido: subtotal, desconto, taxa e total.                                    | §3 Carrinho, §5 Cotação    |
| Cupom   | Código de desconto aplicado antes do pedido. Pode estar inválido ou expirado.                                            | §3 Carrinho                |

## Palavra que muda de sentido: disponibilidade

Aparece nos dois contextos com sentidos diferentes.

- **No Catálogo:** quantas unidades de uma edição estão à venda agora. É um dado de vitrine e pode estar um pouco defasado.
- **Na Compra:** a quantidade que o servidor confirma no instante de pagar. Se a confirmação falhar, o pedido não pode ser criado, mesmo que a vitrine ainda mostre unidades.

O mesmo número muda de regra conforme o contexto: no Catálogo ele informa, na Compra ele bloqueia.
