## Contexto

A Consulta do Catálogo hoje não tem fonte única de verdade: parte do estado fica em componentes e parte na URL, o que faz a busca se perder no refresh. O enunciado pede que a URL seja a fonte (CHALLENGE §3). O TanStack Router já é a stack obrigatória para parâmetros de busca (CHALLENGE §2 e §4).

## Decisões

- **URL como única fonte:** os parâmetros de busca do TanStack Router (`q`, filtros, `sort`, `page`) são lidos e escritos pela rota do Catálogo. Componentes recebem a Consulta por props, sem estado local duplicado.
- **Validação dos parâmetros com Zod:** parâmetros desconhecidos ou inválidos são descartados e substituídos pelos valores padrão, sem erro de tela.
- **Paginação reiniciada na mudança:** qualquer mudança de `q`, filtro ou `sort` remove `page` (volta à 1) na mesma navegação.
- **Query do TanStack Query com chave = Consulta:** a chave de cache inclui todos os parâmetros, para que respostas fora de ordem não sobrescrevam outra Consulta.

## Alternativas consideradas

- **Estado em `localStorage`:** descartado. Não sobrevive a um link compartilhado nem a voltar pelo histórico, e o enunciado pede URL.
- **Estado global em Zustand ou Context:** descartado. Duplica a fonte de verdade e não fica na URL.

## Riscos

- Parâmetros antigos de URL podem não bater com o schema novo. Mitigação: o schema Zod descarta o que não reconhece (decisão acima).
- Mudança em `src/modules/catalog/` precisa respeitar as regras de dependência entre contextos do ESLint (AGENTS.md).

## Fora deste desenho

- Favoritos, carrinho e cotação: não entram nesta change.
