# Contratos REST

Prefixo: `/api/v1` (mesma origem). Fonte de verdade: schemas zod em `src/contracts/*.ts`. O cliente valida cada resposta e o mock gera cada resposta com o mesmo schema.

Legenda: ✅ implementado (cliente + mock) · ⏳ definido aqui, implementado com a fatia.

## Convenções

- JSON em UTF-8. Datas em ISO-8601 (UTC).
- **Valores em ETH são strings decimais** (`"1.25"`), com até 18 casas e sem notação exponencial. Quantidades são inteiros.
- Arrays em query string usam chaves repetidas: `?category=art&category=music`.
- Autenticação: `Authorization: Bearer <accessToken>`.
- Listas paginadas: `{ items, page, pageSize, totalItems, totalPages }`.
- Recursos com tempo real carregam `version` (inteiro crescente).

## Erros

Todas as respostas de erro usam o envelope:

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "…",
    "retryable": false,
    "fieldErrors": { "email": ["Invalid email"] }
  }
}
```

| HTTP | `code`                              | Quando                                              | `retryable` |
| ---- | ----------------------------------- | --------------------------------------------------- | ----------- |
| 422  | `VALIDATION_FAILED`                 | Corpo/query inválidos; `fieldErrors` por campo      | não         |
| 401  | `UNAUTHENTICATED`                   | Sem token ou token desconhecido                     | não         |
| 401  | `SESSION_EXPIRED`                   | Token válido, porém expirado                        | não         |
| 403  | `FORBIDDEN`                         | Recurso de outro usuário                            | não         |
| 404  | `NOT_FOUND`                         | Recurso inexistente                                 | não         |
| 409  | `EMAIL_TAKEN`                       | Cadastro com e-mail já usado                        | não         |
| 409  | `AVAILABILITY_CONFLICT`             | Quantidade acima da disponibilidade/limite          | não         |
| 409  | `QUOTE_STALE`                       | Preço, taxa, cupom ou estoque mudou desde a cotação | não         |
| 409  | `IDEMPOTENCY_CONFLICT`              | Mesma `Idempotency-Key` com conteúdo diferente      | não         |
| 422  | `COUPON_INVALID` / `COUPON_EXPIRED` | Cupom inexistente / vencido                         | não         |
| 409  | `WALLET_DUPLICATE`                  | Endereço já cadastrado para este colecionador       | não         |
| 409  | `WALLET_LIMIT_REACHED`              | Já há duas carteiras (principal e secundária)       | não         |
| 409  | `WALLET_REJECTED`                   | A carteira recusou a conexão (simulado)             | não         |
| 5xx  | `TRANSIENT`                         | Falha temporária                                    | **sim**     |

Falhas sem resposta viram, no cliente, `NETWORK` ou `TIMEOUT` (`retryable`), `CANCELLED` ou `CONTRACT_VIOLATION`.

## Sessão e conta

| Método | Path            | Requisição                                              | Resposta                                                                          | Status |
| ------ | --------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------- | ------ |
| GET    | `/auth/session` | —                                                       | `200 { session: { user, expiresAt } }` · `401 UNAUTHENTICATED \| SESSION_EXPIRED` | ✅     |
| POST   | `/auth/signup`  | `{ name, email, password }`                             | `201 { session, accessToken }` · `409 EMAIL_TAKEN` · `422`                        | ✅     |
| POST   | `/auth/login`   | `{ email, password }` + header do carrinho de visitante | `200 { session, accessToken }` (carrinho de visitante mesclado) · `401` · `422`   | ✅     |
| POST   | `/auth/logout`  | —                                                       | `204`                                                                             | ✅     |

`user = { id, name, email, avatar: ImageRef | null }`

## NFTs

| Método | Path               | Requisição                                                                         | Resposta                                                  | Status |
| ------ | ------------------ | ---------------------------------------------------------------------------------- | --------------------------------------------------------- | ------ |
| GET    | `/nfts`            | `q?, category*?, onlyAvailable?, priceMin?, priceMax?, sort, page, pageSize (≤48)` | `200 Page<NftSummary>` · `422`                            | ✅     |
| GET    | `/nfts/highlights` | —                                                                                  | `200 { items: NftSummary[] }` (até 6, por `featuredRank`) | ✅     |
| GET    | `/nfts/:nftId`     | —                                                                                  | `200 { nft: NftDetail }` · `404 NOT_FOUND`                | ✅     |

- `sort`: `featured | newest | price-asc | price-desc | name-asc` (desempate estável por id).
- `q` busca no nome do NFT e no nome do criador (case-insensitive). Filtros são combinados com E; categorias entre si com OU.
- Faixa de preço aplicada sobre `priceFrom`.

```ts
NftSummary = { id, name, image: ImageRef, creator: { id, name, avatar }, category,
               priceFrom: EthDecimal, available: int, version: int }
NftDetail  = NftSummary & { description, gallery: ImageRef[], tags: string[], mintedAt,
               editions: { id, name, price: EthDecimal, supply, available, maxPerOrder }[] }
ImageRef   = { src, alt, width, height }
```

## Favoritos ✅

| Método | Path                   | Resposta                      |
| ------ | ---------------------- | ----------------------------- |
| GET    | `/me/favorites`        | `200 { items: NftSummary[] }` |
| PUT    | `/me/favorites/:nftId` | `204` (idempotente)           |
| DELETE | `/me/favorites/:nftId` | `204` (idempotente)           |

## Carrinho ✅

| Método | Path                  | Requisição                       | Resposta                                            |
| ------ | --------------------- | -------------------------------- | --------------------------------------------------- |
| GET    | `/cart`               | —                                | `200 Cart`                                          |
| POST   | `/cart/items`         | `{ nftId, editionId, quantity }` | `200 Cart` · `409 AVAILABILITY_CONFLICT`            |
| PATCH  | `/cart/items/:lineId` | `{ quantity }`                   | `200 Cart` · `409`                                  |
| DELETE | `/cart/items/:lineId` | —                                | `200 Cart`                                          |
| PUT    | `/cart/coupon`        | `{ code }`                       | `200 Cart` · `422 COUPON_INVALID \| COUPON_EXPIRED` |
| DELETE | `/cart/coupon`        | —                                | `200 Cart`                                          |

Visitante: header `X-Guest-Cart` com um UUID gerado pelo cliente e guardado no `localStorage`. O header vai em toda chamada feita sem sessão, inclusive o login, que mescla o carrinho do visitante no carrinho do colecionador e apaga o do visitante. Sem o header, uma mutação responde `422 VALIDATION_FAILED`.

`PATCH` com quantidade acima do limite (estoque ou `maxPerOrder`) responde `409 AVAILABILITY_CONFLICT`. Cada linha traz `purchaseLimit`, o máximo que o colecionador pode comprar agora.

## Cotação ✅

`POST /quotes` com `{}` (usa o carrinho atual) responde `200 Quote`:

```ts
Quote = { id, version, lines: { lineId, nftId, editionId, quantity, unitPrice, lineTotal, available }[],
          subtotal, discount, networkFee, total, couponCode: string | null,
          issues: { lineId, kind: 'price-changed' | 'insufficient-stock' | 'sold-out' | 'coupon-expired' }[],
          expiresAt }
```

## Pedidos ✅

| Método | Path               | Requisição                                                                          | Resposta                                                                                                                                                                                |
| ------ | ------------------ | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/orders`          | header `Idempotency-Key`; `{ quoteId, quoteVersion, walletId, network, collector }` | `201 Order` (novo) · `200 Order` (mesma tentativa) · `409 QUOTE_STALE \| IDEMPOTENCY_CONFLICT \| AVAILABILITY_CONFLICT` · `422` (carteira não conectada, carrinho vazio, chave ausente) |
| GET    | `/orders/:orderId` | —                                                                                   | `200 Order` · `403` · `404`                                                                                                                                                             |

`Order = { id, status: 'pending' | 'confirmed' | 'rejected', version, receipt: Receipt | null, rejectionReason }`. O `Receipt` é um snapshot (itens, preços, desconto, taxa, total, `txHash`, `explorerUrl`) e nunca é recalculado.

Regras:

- A chave identifica uma **tentativa**: mesma chave e mesmo conteúdo devolvem o mesmo pedido; mesma chave com conteúdo diferente gera `IDEMPOTENCY_CONFLICT` e nenhum pedido.
- A cotação precisa ser a última emitida: se preço, taxa, cupom ou estoque mudaram, `QUOTE_STALE`. Esgotado ou quantidade acima do estoque: `AVAILABILITY_CONFLICT`.
- O pedido nasce `pending`. Depois do prazo da liquidação simulada (lida ao consultar o pedido), vira `confirmed` (recibo, estoque reduzido, itens comprados saem do carrinho) ou `rejected` (carrinho intacto). Estados terminais não mudam mais.
- Eventos: `order.updated` a cada mudança de estado.

## Perfil ✅

| Método | Path           | Requisição                         | Resposta                                                         |
| ------ | -------------- | ---------------------------------- | ---------------------------------------------------------------- |
| GET    | `/me/profile`  | —                                  | `200 Profile`                                                    |
| PATCH  | `/me/profile`  | `{ name?, bio? }`                  | `200 Profile` · `422`                                            |
| PUT    | `/me/avatar`   | `{ dataUrl }` (imagem ≤ 1 MB)      | `200 Profile` · `422` (tipo não aceito ou tamanho acima de 1 MB) |
| PUT    | `/me/password` | `{ currentPassword, newPassword }` | `204` · `422` (senha atual incorreta, ou nova igual à atual)     |

`Profile = { name, email, bio, avatar: ImageRef | null }`. O e-mail não muda pelo perfil. Nome e avatar aparecem também na sessão (cabeçalho). A senha nova é gravada com PBKDF2; a sessão continua ativa depois da troca.

## Carteiras ✅

| Método | Path                            | Requisição                                                    | Resposta                                                                                                  |
| ------ | ------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| GET    | `/me/wallets`                   | —                                                             | `200 { items: Wallet[] }`                                                                                 |
| POST   | `/me/wallets`                   | `{ label, address, network, role: 'primary' \| 'secondary' }` | `201 Wallet` · `422` · `409 WALLET_DUPLICATE \| WALLET_LIMIT_REACHED`                                     |
| PATCH  | `/me/wallets/:walletId`         | campos parciais                                               | `200 Wallet` · `422` · `404` · `409 WALLET_DUPLICATE`                                                     |
| POST   | `/me/wallets/:walletId/connect` | `{ network }`                                                 | `200 { connection: 'connected' }` · `422` (rede diferente da carteira) · `409 WALLET_REJECTED` (simulado) |
| DELETE | `/me/wallets/:walletId/connect` | —                                                             | `204` (idempotente)                                                                                       |

`Wallet = { id, label, address, network, role, connection: 'connected' | 'disconnected' }`. Regras: no máximo duas carteiras por colecionador; uma só principal (escolher outra principal rebaixa a atual para secundária); endereço único por colecionador; trocar a rede desconecta a carteira. Redes simuladas: `ethereum`, `polygon`, `base`.

## Controle do mock (fora do produto)

`/__mock/state`, `/__mock/reset`, `/__mock/nfts/:nftId`, `/__mock/realtime/drop`, `/__mock/realtime/replay`. Ver o [README](../../README.md#mocks-e-cenários).
