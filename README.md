# TRIVEX — loja oficial de Roblox UGC

Site em **Cloudflare Pages + Pages Functions** (JavaScript puro, sem build). O catálogo, os grupos e a equipe vêm da API pública do Roblox, passando por uma API própria com cache.

## Estrutura

```
index.html  styles.css  main.js  api.js  util.js     Frontend (tudo na raiz)
hero.js  catalog.js  groups.js  creators.js
productCard.js  productModal.js  skeleton.js
logo.png  logo-original.png  _headers
functions/                 Cloudflare Pages Functions (única pasta)
  api/
    products.js  groups.js  creators.js  health.js
    roblox/profile/[username].js
  _lib/                    Código compartilhado (não vira rota)
    config.js  roblox.js  cache.js  http.js
api.test.js                Testes da API com o Roblox simulado
package.json  wrangler.jsonc  README.md  .dev.vars.example
```

## Endpoints

| Rota | O que devolve |
|---|---|
| `GET /api/products` | Todos os itens à venda do grupo TriveX UGC: id, nome, preço em Robux, imagem, categoria, link do item |
| `GET /api/groups` | Os 3 grupos: nome, descrição, membros, ícone, link |
| `GET /api/creators` | Equipe com avatar real, cargo e perfil |
| `GET /api/roblox/profile/:username` | Perfil público de qualquer usuário (usuário, nome, descrição, avatar) |
| `GET /api/health` | `{ ok: true }` |

APIs do Roblox usadas (todas públicas, sem chave):
`catalog.roblox.com/v1/search/items/details` (CreatorType=2 + CreatorTargetId), `thumbnails.roblox.com` (assets, bundles, groups/icons, users/avatar-bust), `groups.roblox.com/v1/groups/{id}`, `users.roblox.com` (`/v1/users`, `/v1/usernames/users`, `/v1/users/{id}`).

### Como o catálogo funciona
- Busca os itens do grupo **931469259** (TriveX UGC) com paginação (até 10 páginas × 120 itens).
- Cada produto leva a **imagem oficial** do Roblox, o preço e o link `https://www.roblox.com/catalog/<id>/`. A compra acontece na página do item no Roblox (não existe link de compra direta).
- **Atualização automática**: o cache dura 5 min (`CATALOG_TTL_SECONDS`) e o site recarrega sozinho a cada 5 min. Item novo ou fora de venda aparece sem novo deploy.
- Se o Roblox falhar, a API devolve a última cópia válida (até 24 h). Sem cópia, devolve erro JSON e o site mostra "Try again".
- Só aparecem itens **à venda**. Itens fora de venda não entram.

## Rodar localmente

```bash
npm install
npm run dev          # http://localhost:8788
npm test             # testes da API (Node 20+)
```

Variáveis opcionais: copie `.dev.vars.example` para `.dev.vars`.

## Variáveis de ambiente

Públicas (já em `wrangler.jsonc`): `UGC_GROUP_ID`, `CATALOG_TTL_SECONDS`, `PROFILE_TTL_SECONDS`, `THUMBNAIL_SIZE`.

Secretas e opcionais (Cloudflare → Settings → Variables and Secrets, tipo *Secret*; nunca vão para o frontend):
- `ROBLOX_PROXY_DOMAIN` — só se o Roblox passar a bloquear IPs da Cloudflare. Aponta para um proxy seu que espelhe `catalog.<domínio>`, `thumbnails.<domínio>`, `groups.<domínio>`, `users.<domínio>`.
- `ROBLOX_OPEN_CLOUD_KEY` — reservada. O projeto atual não precisa de chave.

## Publicar no GitHub

```bash
git init && git add . && git commit -m "TRIVEX store"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/trivex-store.git
git push -u origin main
```

## Deploy na Cloudflare

**Pelo painel (recomendado):** Workers & Pages → Create → Pages → Connect to Git → escolha o repositório.
- Framework preset: `None`
- Build command: *(vazio)*
- Build output directory: `/` (raiz do repositório)
- Root directory: `/`

A pasta `functions/` é detectada automaticamente. Cada push na `main` gera um novo deploy.

**Pela linha de comando:** `npx wrangler login` e depois `npm run deploy`.

> Como o site fica na raiz, arquivos como `package.json` e `README.md` também ficam acessíveis por URL. Não há segredos neles (as chaves ficam só nas variáveis da Cloudflare).

## Trocar o logo
Substitua `logo.png` (PNG com fundo transparente, ideal 600×600) e `logo-original.png` (usado só na pré-visualização de links). O logo enviado tinha 150×150 px; uma versão maior deixa o topo e o loading mais nítidos.

## Problemas comuns
- **Catálogo vazio:** abra `/api/products`. Se vier `count: 0`, o grupo não tem itens à venda no momento. Se vier erro 502, veja os logs em Pages → Functions → Real-time logs.
- **Imagem "pendente":** o Roblox ainda está gerando a miniatura; a API usa cache curto (30 s) nesses casos e ela aparece sozinha.
- **Erro 429:** o Roblox limitou as requisições; a API tenta de novo e usa a cópia em cache.
