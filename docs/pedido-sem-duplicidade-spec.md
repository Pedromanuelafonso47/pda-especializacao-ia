# Spec: pedido sem duplicidade

Decisão associada: [`ADR-0008`](adr/0008-pedido-sem-duplicidade.md). Origem do problema: [`RESEARCH.md`](../RESEARCH.md). Termos: [`GLOSSARIO.md`](../GLOSSARIO.md), contexto **Compra**.

## Critérios EARS

| #   | Padrão EARS | Critério                                                                                                                                         | Origem (RESEARCH / enunciado)                                                                                                   |
| --- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Evento      | QUANDO o colecionador confirmar o pagamento, o sistema DEVE criar no máximo um pedido para a mesma tentativa de compra.                          | RESEARCH, "Clique repetido". CHALLENGE §3: "Impedir pedidos duplicados em cliques repetidos".                                   |
| 2   | Indesejado  | SE a resposta do pedido não chegar dentro do prazo, ENTÃO o sistema DEVE reenviar a mesma tentativa e recuperar o mesmo pedido, sem criar outro. | RESEARCH, "Espera longa". CHALLENGE §3: "reenvios após timeout".                                                                |
| 3   | Estado      | ENQUANTO um pedido estiver pendente, a interface DEVE mostrar o estado pendente e NÃO DEVE aceitar nova confirmação.                             | RESEARCH, "O que o colecionador precisa ver". CHALLENGE §3: "Representar pedido pendente".                                      |
| 4   | Universal   | O sistema DEVE informar a compra como confirmada somente quando o servidor confirmar o pedido.                                                   | CHALLENGE §3: "Exibir a confirmação somente para pedido efetivamente confirmado".                                               |
| 5   | Opcional    | ONDE a mesma tentativa for enviada com conteúdo diferente, o sistema DEVE recusar com conflito, sem criar pedido, e DEVE manter o carrinho.      | RESEARCH, "Que o carrinho continua como estava". CHALLENGE §5: "reutilizar a chave com conteúdo diferente deve gerar conflito". |

## Cenários BDD

```gherkin
# language: pt
Funcionalidade: Pedido sem duplicidade

  Cenário: Clique repetido não cria dois pedidos
    Dado um colecionador logado com 1 unidade da edição "Standard" no carrinho
    Quando ele toca duas vezes em "Confirmar pagamento" em menos de 300 ms
    Então existe exatamente 1 pedido criado para essa tentativa
    E a tela mostra o pedido como "pendente"
    E o botão "Confirmar pagamento" fica desabilitado até o pedido ser confirmado ou recusado

  Cenário: Resposta atrasada é recuperada sem novo pedido
    Dado um colecionador que confirmou o pagamento e não recebeu resposta em 10 segundos
    Quando ele recarrega a página e vê o pedido pendente
    Então a tela consulta o mesmo pedido e não cria outro
    E ao final o pedido aparece como "confirmado" uma única vez no histórico

  Cenário: Tentativa reenviada com quantidade diferente é recusada
    Dado uma tentativa de compra de 1 unidade já enviada e ainda sem resposta
    Quando a mesma tentativa é reenviada com 2 unidades
    Então a compra é recusada com conflito
    E nenhum pedido novo é criado
    E o carrinho continua com 1 unidade
```
