## 1. Estado na URL

- [ ] 1.1 Definir o schema Zod dos parâmetros de busca do Catálogo (`q`, filtros, `sort`, `page`) com valores padrão
- [ ] 1.2 Ligar a rota do Catálogo aos parâmetros de busca do TanStack Router
- [ ] 1.3 Testes unitários: parâmetros inválidos caem nos padrões

## 2. Regras da Consulta

- [ ] 2.1 Teste primeiro: mudar busca, filtro ou ordenação remove `page`
- [ ] 2.2 Implementar o reinício da paginação na mudança de Consulta
- [ ] 2.3 Chave de cache do TanStack Query inclui todos os parâmetros da Consulta

## 3. Interface

- [ ] 3.1 Componentes de busca, filtro e ordenação leem e escrevem só pela URL
- [ ] 3.2 Estado vazio com ação "limpar filtros"

## 4. Verificação

- [ ] 4.1 E2E: recarregar a página mantém Consulta, ordenação e página
- [ ] 4.2 E2E: voltar pelo histórico restaura a Consulta anterior
- [ ] 4.3 `pnpm typecheck && pnpm lint && pnpm test:unit && pnpm test:e2e`
