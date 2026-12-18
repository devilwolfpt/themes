# Temas — site + API estática

Galeria minimalista e API para usar os temas e as ilustrações de posição do browser na tua app.
Funciona como a API do Google Fonts: cada ilustração tem um URL fixo, sem chave e com CORS aberto.

## Testar localmente
```
python serve.py
```
Abre http://localhost:8099 (ou a porta indicada). Não abras o `index.html` com duplo clique: o browser bloqueia os pedidos aos JSON.

## Publicar
Publica a pasta inteira num alojamento estático (Netlify, Cloudflare Pages, GitHub Pages…).
O ficheiro `_headers` ativa CORS e cache em Netlify e Cloudflare Pages. Depois do deploy, o separador **API** do site mostra o endereço base real.

## Usar na app
| O quê | URL |
|---|---|
| Ilustração de posição | `/v1/svg/posicao/{modo}/{familia}-{modo}-{estado}-{layout}.svg` |
| Ilustração de tema | `/v1/svg/tema/{cor}-{colecao}-{modo}-{estado}.svg` |
| Edições especiais | `/v1/especial.json` |
| Experiência de Natal | `/v1/especial/natal/index.html` |
| Lista de todas (431) | `/v1/index.json` |
| Paletas e pares tema → posição | `/v1/catalog.json` |
| Variáveis CSS | `/v1/temas.css` |
| Cliente JS opcional | `/sdk.js` |

Valores: `modo` claro|escuro · `estado` nsel|sel · `layout` left|top|right|snap · `colecao` simples|natureza|animais|desenhos.

Exemplos:
```html
<img src="https://O-TEU-SITE/v1/svg/tema/azul-natureza-escuro-sel.svg">
```
```js
const temas = new Temas();                    // <script src="https://O-TEU-SITE/sdk.js">
document.body.append(temas.img({ tipo: "tema", cor: "azul", colecao: "natureza", modo: "escuro", estado: "selecionado" }));

// Experiência animada da edição especial
document.querySelector("#natal").src = temas.especial("natal"); // usar num <iframe>
```
```csharp
var svg = await new HttpClient().GetStringAsync("https://O-TEU-SITE/v1/index.json");
```

## Regenerar a API
Se alterares os SVG ou os JSON originais:
```
python tools/build.py --src caminho/para/temas-browser --out .
```

## Conteúdo
- 192 ilustrações de posição (12 famílias × claro/escuro × normal/selecionado × 4 layouts, conforme existem)
- 239 ilustrações de tema (15 cores × 4 coleções × claro/escuro × normal/selecionado)
- Os SVG são os originais, sem qualquer alteração.
- Em falta: `menta-simples-claro-sel`.

## Nomes e posicionamento
- Azul = Neon e Cinzento = Glass. O que se chamava `neon` é agora `azul` e o que se chamava `glass` é agora `cinzento` (no escuro). Azul e Cinzento existem no claro e no escuro.
- Branco e Preto: o tema existe, mas não há posicionamento (`posicionamento` vazio no `catalog.json`).
- Castanho usa o posicionamento Laranja (`aproximado`).
