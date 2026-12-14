# Diferenças: OpenSpec x TLC na mesma feature

Feature: **Consulta do Catálogo sobrevive a refresh** (contexto Catálogo, `GLOSSARIO.md`).
OpenSpec: `openspec/changes/consulta-sobrevive-refresh/` (validado: 4/4 artefatos).
TLC: `.specs/features/consulta-sobrevive-refresh/spec.md` (`validate_spec.py`: 0 erros, 1 aviso de perguntas abertas).

- **Acrescentou:** o OpenSpec criou `design.md` com alternativas descartadas (estado em localStorage e estado global); o TLC acrescentou a seção `Must never` e a seção `External behavior`, que o OpenSpec não tem.
- **Mudou nos cenários:** nos dois, o cenário de busca sem resultados (CAT-04 no TLC, "Consulta sem resultados" no OpenSpec) foi criado por mim, sem vir do enunciado; no TLC ele aparece como edge case com ID próprio, no OpenSpec como um requisito à parte.
- **Perguntas:** nenhuma pergunta foi feita ao colecionador durante a sessão. O TLC pede que as perguntas de produto sejam feitas antes da aprovação, então registrei três como `Open questions` no spec (estado vazio, origem do filtro "disponível", origem das categorias) e deixei `Confirmed? n`, sem decidir por você.

## Qual perguntou mais, qual inventou mais, qual eu usaria

O TLC perguntou mais, mas só no papel: ele tem um lugar obrigatório para pergunta de produto e aprovação humana, e a ferramenta não me deixou marcar nada como aprovado. Isso trava a feature até você responder. O OpenSpec não tem esse gate, então não obriga a pergunta, e por isso a pergunta ficou só no texto.

O OpenSpec inventou mais: o `design.md` escolhe Zod, chave de cache do TanStack Query e o comportamento do reinício de paginação sem que o enunciado peça esses detalhes. O TLC também inventou, mas registrou cada escolha como `Assumption` com um `Confirmed? n`, então dá para ver o que foi decidido por mim.

Eu usaria o TLC neste projeto, porque o gate de aprovação e a seção `Must never` combinam com um enunciado que lista cenários de avaliação, e porque o validador impede aprovar sem resposta. Para uma mudança pequena, eu usaria o OpenSpec, pela estrutura de delta por capacidade, que ficou mais simples de ler.
