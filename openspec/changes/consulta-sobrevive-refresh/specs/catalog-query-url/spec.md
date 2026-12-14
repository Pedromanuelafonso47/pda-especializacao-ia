## ADDED Requirements

### Requirement: Consulta vive na URL

A Consulta do Catálogo (busca, filtros, ordenação e página) SHALL ser representada exclusivamente nos parâmetros da URL. O sistema MUST NOT manter a Consulta apenas em estado de memória ou de sessão.

#### Scenario: Recarregar a página mantém a Consulta

- **WHEN** o colecionador aplica a busca "azul" com o filtro de categoria "arte" e ordena por preço crescente, e recarrega a página
- **THEN** a lista exibe os mesmos NFTs, na mesma ordenação, com os mesmos filtros e a busca "azul" preenchida

#### Scenario: Voltar pelo histórico restaura a Consulta anterior

- **WHEN** o colecionador aplica um filtro, abre um NFT e usa o botão voltar do navegador
- **THEN** o Catálogo volta com o filtro aplicado antes de abrir o NFT

### Requirement: Filtros combináveis

O sistema SHALL aceitar a combinação de busca, filtros e ordenação na mesma Consulta. Cada combinação MUST gerar uma única consulta à API de listagem, com os mesmos parâmetros presentes na URL.

#### Scenario: Dois filtros aplicados juntos

- **WHEN** o colecionador seleciona a categoria "arte" e o filtro "disponível"
- **THEN** a API é chamada com os dois parâmetros, e nenhum NFT fora dos dois critérios aparece na lista

### Requirement: Mudança de filtro reinicia a paginação

Quando a busca, um filtro ou a ordenação mudar, o sistema MUST voltar para a página 1 da Consulta. A página atual SHALL permanecer na URL apenas enquanto a Consulta não mudar.

#### Scenario: Filtro aplicado na página três

- **WHEN** o colecionador está na página 3 de resultados e aplica o filtro "disponível"
- **THEN** a URL passa a indicar a página 1 e a lista mostra o primeiro bloco de resultados do filtro novo

### Requirement: Consulta sem resultados

Quando a Consulta não retornar NFTs, o sistema SHALL exibir o estado vazio com a opção de limpar a busca e os filtros, sem alterar a URL além dos parâmetros já aplicados.

#### Scenario: Busca sem resultados

- **WHEN** o colecionador busca "zzzz" e a API retorna uma lista vazia
- **THEN** a tela mostra o estado vazio com a ação "limpar filtros", e a URL mantém `q=zzzz`
