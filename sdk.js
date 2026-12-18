/*! Temas SDK v1 — cliente mínimo para a API estática de temas e ilustrações de posição.
 *  Sem dependências. Funciona no browser, Electron, Node 18+ e WebView.
 *
 *    <script src="https://O-TEU-SITE/sdk.js"></script>
 *    const temas = new Temas();                       // usa o site de onde o sdk.js foi carregado
 *    temas.img({ tipo: "tema", cor: "azul", colecao: "natureza", modo: "escuro", estado: "selecionado" })
 *    temas.img({ tipo: "wallpaper", cor: "azul", colecao: "natureza", modo: "escuro", dispositivo: "pc" })
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Temas = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var SCRIPT = typeof document !== "undefined" && document.currentScript ? document.currentScript.src : "";
  var COD = { normal: "nsel", selecionado: "sel", nsel: "nsel", sel: "sel" };
  var LAYOUTS = ["left", "top", "right", "snap"];
  var MODOS = ["claro", "escuro"];
  var COLECOES = ["simples", "natureza", "animais", "desenhos"];
  var DISPOSITIVOS = ["pc", "telemovel"];
  var ESPECIAIS = ["natal"];

  function norm(s) {
    return String(s == null ? "" : s)
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .trim().toLowerCase();
  }
  function pick(v, lista, nome, def) {
    v = norm(v || def);
    if (lista.indexOf(v) < 0) throw new Error("Temas: " + nome + " inválido (\"" + v + "\"). Valores: " + lista.join(", "));
    return v;
  }

  function Temas(opcoes) {
    opcoes = typeof opcoes === "string" ? { base: opcoes } : opcoes || {};
    var base = opcoes.base;
    if (!base) {
      if (!SCRIPT) throw new Error("Temas: indica a base, ex.: new Temas('https://o-teu-site/v1/')");
      base = SCRIPT.replace(/[^\/]*$/, "") + "v1/";
    }
    this.base = base.replace(/\/?$/, "/");
    this._f = opcoes.fetch || (typeof fetch === "function" ? fetch.bind(globalThis) : null);
    this._cache = {};
  }
  var P = Temas.prototype;

  /** Constrói o URL absoluto de um SVG ou de uma experiência especial. */
  P.url = function (p) {
    p = p || {};
    var tipo = norm(p.tipo || (p.familia || p.layout ? "posicao" : p.dispositivo ? "wallpaper" : "tema"));
    if (tipo === "especial") {
      var especial = norm(p.nome || p.edicao);
      if (ESPECIAIS.indexOf(especial) < 0) throw new Error("Temas: edição especial inválida (\"" + especial + "\"). Valores: " + ESPECIAIS.join(", "));
      return this.base + "especial/" + especial + "/index.html";
    }
    var modo = pick(p.modo, MODOS, "modo", "claro");
    if (tipo === "wallpaper") {
      var wcor = norm(p.cor);
      if (!wcor) throw new Error("Temas: falta 'cor'");
      var wcol = pick(p.colecao, COLECOES, "colecao", "simples");
      var disp = pick(p.dispositivo, DISPOSITIVOS, "dispositivo", "pc");
      return this.base + "svg/wallpaper/" + wcor + "-" + wcol + "-" + modo + "-" + disp + ".svg";
    }
    var estado = COD[norm(p.estado || "normal")];
    if (!estado) throw new Error("Temas: estado inválido. Valores: normal, selecionado");
    if (tipo === "posicao") {
      var fam = norm(p.familia || p.cor);
      if (!fam) throw new Error("Temas: falta 'familia'");
      var lay = pick(p.layout, LAYOUTS, "layout", "left");
      return this.base + "svg/posicao/" + modo + "/" + fam + "-" + modo + "-" + estado + "-" + lay + ".svg";
    }
    if (tipo === "tema") {
      var cor = norm(p.cor);
      if (!cor) throw new Error("Temas: falta 'cor'");
      var col = pick(p.colecao, COLECOES, "colecao", "simples");
      return this.base + "svg/tema/" + cor + "-" + col + "-" + modo + "-" + estado + ".svg";
    }
    throw new Error("Temas: tipo inválido (posicao | tema | wallpaper | especial)");
  };

  P._json = function (nome) {
    var self = this;
    if (!this._f) return Promise.reject(new Error("Temas: fetch não disponível"));
    return (this._cache[nome] = this._cache[nome] || this._f(this.base + nome).then(function (r) {
      if (!r.ok) throw new Error("Temas: " + nome + " → HTTP " + r.status);
      return r.json();
    }).catch(function (e) { delete self._cache[nome]; throw e; }));
  };

  /** catalog.json: paletas, pares tema→posição, títulos, padrões de URL. */
  P.catalogo = function () { return this._json("catalog.json"); };
  /** especial.json: metadados das experiências interativas da edição especial. */
  P.edicoesEspeciais = function () { return this._json("especial.json").then(function (d) { return d.edicoes_especiais; }); };
  /** URL da experiência HTML especial, para abrir ou usar num iframe. */
  P.especial = function (nome) { return this.url({ tipo: "especial", nome: nome }); };
  /** index.json (lista plana): devolve o array de itens. */
  P.indice = function () { return this._json("index.json").then(function (d) { return d.itens; }); };

  /** Lista itens do índice. Filtros: tipo, modo, estado, layout, cor/familia, colecao, q (texto livre). */
  P.listar = function (f) {
    f = f || {};
    return this.indice().then(function (itens) {
      var q = norm(f.q).split(/\s+/).filter(Boolean);
      return itens.filter(function (i) {
        if (f.tipo && i.tipo !== norm(f.tipo)) return false;
        if (f.modo && i.modo !== norm(f.modo)) return false;
        if (f.estado && i.estado !== (norm(f.estado) === "sel" ? "selecionado" : norm(f.estado) === "nsel" ? "normal" : norm(f.estado))) return false;
        if (f.layout && i.layout !== norm(f.layout)) return false;
        if (f.colecao && i.colecao !== norm(f.colecao)) return false;
        if (f.dispositivo && i.dispositivo !== norm(f.dispositivo)) return false;
        var c = norm(f.cor || f.familia);
        if (c && (i.cor || i.familia) !== c) return false;
        if (q.length) {
          var h = norm([i.nome, i.cor, i.familia, i.colecao, i.titulo, i.modo, i.estado, i.layout, i.dispositivo].join(" "));
          for (var k = 0; k < q.length; k++) if (h.indexOf(q[k]) < 0) return false;
        }
        return true;
      });
    });
  };

  /** Wallpapers de um tema: devolve { pc, telemovel } com os URLs. Ex.: temas.wallpapers({ cor: "azul", colecao: "natureza", modo: "escuro" }) */
  P.wallpapers = function (p) {
    p = p || {};
    var self = this, r = {};
    DISPOSITIVOS.forEach(function (d) { r[d] = self.url({ tipo: "wallpaper", cor: p.cor, colecao: p.colecao, modo: p.modo, dispositivo: d }); });
    return r;
  };

  /** Posicionamento associado a uma cor de tema, ex.: ("azul","escuro") → { familia:"azul", confianca:"exato" }. Branco e Preto não têm posicionamento (devolve null). */
  P.posicaoDe = function (cor, modo) {
    cor = norm(cor); modo = pick(modo, MODOS, "modo", "claro");
    return this.catalogo().then(function (c) {
      var t = c.temas[cor];
      if (!t) throw new Error("Temas: cor desconhecida (" + cor + ")");
      return t.posicionamento[modo] || null;
    });
  };

  /** Texto do SVG (para guardar em cache local, inline, etc.). */
  P.svg = function (p) {
    if (p && typeof p !== "string" && norm(p.tipo) === "especial") return Promise.reject(new Error("Temas.svg não suporta experiências HTML; usa temas.especial() num iframe"));
    if (!this._f) return Promise.reject(new Error("Temas: fetch não disponível"));
    return this._f(typeof p === "string" ? p : this.url(p)).then(function (r) {
      if (!r.ok) throw new Error("Temas: HTTP " + r.status);
      return r.text();
    });
  };

  /** Cria um <img> pronto a usar (recomendado: os SVG têm ids internos e não devem ir inline). */
  P.img = function (p, atributos) {
    if (typeof document === "undefined") throw new Error("Temas.img só existe no browser");
    if (p && typeof p !== "string" && norm(p.tipo) === "especial") throw new Error("Temas.img não suporta experiências HTML; usa temas.especial() num iframe");
    var el = document.createElement("img");
    el.src = this.url(p);
    el.alt = (atributos && atributos.alt) || "";
    el.loading = "lazy";
    for (var k in atributos || {}) el.setAttribute(k, atributos[k]);
    return el;
  };

  /** Injeta temas.css (variáveis --t-* por data-posicao / data-modo / data-estado). */
  P.css = function () {
    if (typeof document === "undefined") return null;
    var l = document.createElement("link");
    l.rel = "stylesheet"; l.href = this.base + "temas.css";
    document.head.appendChild(l);
    return l;
  };

  Temas.versao = 1;
  return Temas;
});
