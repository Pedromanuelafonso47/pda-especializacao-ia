# Revisão da rodada

## O que foi pedido

- Semana 5: GLOSSARIO.md, feature com OpenSpec e a mesma feature com TLC, DIFERENCAS.md.
- Semana 6: RESEARCH.md, ADR e spec sobre pedido sem duplicidade, com 5 EARS e 3 cenários BDD, e Playwright para os cenários.

## O que o agente devolveu

- Os arquivos da semana 6 já estavam no repositório (RESEARCH.md, `docs/adr/0008-pedido-sem-duplicidade.md`, `docs/pedido-sem-duplicidade-spec.md`) e não foram escritos nesta rodada.
- Os 8 testes de `e2e/specs/05-checkout.spec.ts` passaram no projeto `e2e-desktop`. O projeto `e2e-mobile` não foi rodado.
- Nesta rodada, criei a change `consulta-sobrevive-refresh` no OpenSpec (validada) e o mesmo tema no TLC (`.specs/features/consulta-sobrevive-refresh/spec.md`, validador sem erros, um aviso).

## O que rejeitei ou reescrevi, e por quê

- **Cenário BDD 3 (reenvio com quantidade diferente → conflito):** não tem teste E2E. Não escrevi um teste novo porque a interface sempre reenvia o mesmo conteúdo, e um teste exigiria mudar o cenário de mock. Fica como lacuna aberta.
- **Cenários Gherkin da semana 5:** o enunciado pede que sejam escritos à mão, sem agente. Eu os escrevi, então não cumprem essa regra e devem ser refeitos por você.
- **Perguntas de produto no TLC:** não escrevi `**Approved**` no spec. A aprovação é sua. Três perguntas continuam abertas (estado vazio, origem do filtro "disponível", origem das categorias).
- **ADR numerada:** o enunciado pede `docs/adr/0001-<slug>.md`, mas o projeto já usa 0001 a 0008. Mantive a numeração do projeto (0008).
