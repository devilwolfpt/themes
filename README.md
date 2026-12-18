# Temas — site + API estática

Galeria minimalista e API para usar os temas e as ilustrações de posição do browser na tua app.
Funciona como a API do Google Fonts: cada ilustração tem um URL fixo, sem chave e com CORS aberto.

## Testar localmente
```
python serve.py
```
Abre http://localhost:8099 (ou a porta indicada). Não abras o `index.html` com duplo clique: o browser bloqueia os pedidos aos JSON.

## Publicar no GitHub (GitHub Pages)
1. Cria um repositório novo no GitHub (público) e envia **todo o conteúdo desta pasta** para a raiz, incluindo os ficheiros que começam por ponto (`.nojekyll`, `.gitignore`).
   O envio tem de ser feito com `git` ou GitHub Desktop; o upload pelo site do GitHub só aceita 100 ficheiros de cada vez e esta pasta tem cerca de 690.
   ```
   git init -b main
   git add .
   git commit -m "API de temas"
   git remote add origin https://github.com/O-TEU-UTILIZADOR/O-TEU-REPO.git
   git push -u origin main
   ```
   A pasta tem cerca de 480 MB. Se o `push` falhar por tamanho ou tempo, envia por partes: `git add v1/svg/wallpaper/ad*` … ou faz um `git add`/`commit`/`push` para `v1/svg/posicao` e `v1/svg/tema` e outro para `v1/svg/wallpaper`.
2. No repositório: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
3. Após um ou dois minutos o site fica em `https://O-TEU-UTILIZADOR.github.io/O-TEU-REPO/` e a API em `https://O-TEU-UTILIZADOR.github.io/O-TEU-REPO/v1/`.
   O separador **API** do site mostra o endereço base real, já com o nome do repositório.

Notas sobre o GitHub Pages:
- O GitHub Pages já envia `Access-Control-Allow-Origin: *`, por isso o CORS funciona sem configuração. O ficheiro `_headers` é ignorado (serve só para Netlify e Cloudflare Pages) e pode ficar.
- O `.nojekyll` impede o GitHub de processar a pasta com Jekyll.
- A cache é definida pelo GitHub (cerca de 10 minutos). Quando atualizares ficheiros, a alteração pode demorar alguns minutos a aparecer.
- Limites do GitHub: ficheiros até 100 MB (os wallpapers têm no máximo 2,5 MB), site publicado até 1 GB, cerca de 100 GB de tráfego por mês. Para uso intenso, usa o CDN abaixo ou outro alojamento.
- Não uses `raw.githubusercontent.com` para os SVG: serve-os como texto e o `<img>` não os mostra.

### Alternativa: jsDelivr (CDN gratuito sobre o GitHub)
Sem ativar o Pages, os ficheiros também ficam em `https://cdn.jsdelivr.net/gh/O-TEU-UTILIZADOR/O-TEU-REPO@main/v1/…`. O jsDelivr só serve ficheiros até 50 MB (todos servem) e guarda cache própria, por isso prefere uma etiqueta de versão (`@v1.0.0`) a `@main`. Com o SDK:
```js
const temas = new Temas("https://cdn.jsdelivr.net/gh/O-TEU-UTILIZADOR/O-TEU-REPO@main/v1/");
```

### Outros alojamentos
Netlify e Cloudflare Pages também funcionam: publica a pasta inteira e o `_headers` ativa CORS e cache.

## Usar na app
| O quê | URL |
|---|---|
| Ilustração de posição | `/v1/svg/posicao/{modo}/{familia}-{modo}-{estado}-{layout}.svg` |
| Ilustração de tema | `/v1/svg/tema/{cor}-{colecao}-{modo}-{estado}.svg` |
| Wallpaper do tema | `/v1/svg/wallpaper/{cor}-{colecao}-{modo}-{dispositivo}.svg` |
| Edições especiais | `/v1/especial.json` |
| Experiência de Natal | `/v1/especial/natal/index.html` |
| Lista de todas (672) | `/v1/index.json` |
| Paletas e pares tema → posição | `/v1/catalog.json` |
| Variáveis CSS | `/v1/temas.css` |
| Cliente JS opcional | `/sdk.js` |

Valores: `modo` claro|escuro · `estado` nsel|sel · `layout` left|top|right|snap · `colecao` simples|natureza|animais|desenhos · `dispositivo` pc|telemovel (só wallpapers).

Cada tema tem um wallpaper por modo e por dispositivo (PC 1920×1080, telemóvel 1080×2400). O mesmo wallpaper serve o estado normal e o selecionado. Em `index.json`, cada item de tema traz o campo `wallpapers` com os dois caminhos; em `catalog.json` estão em `temas[cor].colecoes[colecao].wallpaper[modo]`.

Exemplos:
```html
<img src="https://O-TEU-UTILIZADOR.github.io/O-TEU-REPO/v1/svg/tema/azul-natureza-escuro-sel.svg">
<img src="https://O-TEU-UTILIZADOR.github.io/O-TEU-REPO/v1/svg/wallpaper/azul-natureza-escuro-telemovel.svg">
```
```js
const temas = new Temas();                    // <script src="https://O-TEU-UTILIZADOR.github.io/O-TEU-REPO/sdk.js">
document.body.append(temas.img({ tipo: "tema", cor: "azul", colecao: "natureza", modo: "escuro", estado: "selecionado" }));

// wallpaper do mesmo tema
document.body.append(temas.img({ tipo: "wallpaper", cor: "azul", colecao: "natureza", modo: "escuro", dispositivo: "pc" }));
const { pc, telemovel } = temas.wallpapers({ cor: "azul", colecao: "natureza", modo: "escuro" });   // só os URLs

// Experiência animada da edição especial
document.querySelector("#natal").src = temas.especial("natal"); // usar num <iframe>
```
```csharp
var svg = await new HttpClient().GetStringAsync("https://O-TEU-UTILIZADOR.github.io/O-TEU-REPO/v1/index.json");
```

## Regenerar a API
Se alterares os SVG ou os JSON originais:
```
python tools/build.py --src caminho/para/temas-browser --out . --wall caminho/para/wallpepars
```
Para só (re)juntar os wallpapers a uma API já gerada:
```
python tools/wallpapers.py --src caminho/para/wallpepars --out .
```
O script aceita os SVG com o nome original («Tema Cor · Coleção · Modo · Título · PC · 1920×1080.svg»), mesmo que o ZIP tenha estragado os acentos (`#U00f3`).

## Conteúdo
- 192 ilustrações de posição (12 famílias × claro/escuro × normal/selecionado × 4 layouts, conforme existem)
- 240 ilustrações de tema (15 cores × 4 coleções × claro/escuro × normal/selecionado)
- 240 wallpapers (15 cores × 4 coleções × claro/escuro × PC/telemóvel), com título próprio (ex.: «Beija-flor rubi», «Abstrato»)
- Os SVG são os originais, sem qualquer alteração. Os wallpapers são pesados (1,3 a 2,5 MB cada, cerca de 450 MB no total): pede só os que vais mostrar e guarda-os em cache.


## Nomes e posicionamento
- Azul = Neon e Cinzento = Glass. O que se chamava `neon` é agora `azul` e o que se chamava `glass` é agora `cinzento` (no escuro). Azul e Cinzento existem no claro e no escuro.
- O posicionamento Azul serve os temas e wallpapers azuis, e o Cinzento os cinzentos.
- Branco e Preto: o tema e o wallpaper existem, mas não há posicionamento (`posicionamento` vazio no `catalog.json`).
- Castanho usa o posicionamento Laranja (`aproximado`).


## Quem usar está API tem obrigatoriamente de mencionar a sua fonte. Neste caso este repositório. No seu projeto incluia o nome do criador, devilwolf, o link do repositório e a data de adesão ao serviço.
