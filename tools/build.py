#!/usr/bin/env python3
"""Gera a pasta v1/ (API estática) a partir da pasta original temas-browser/.

Uso:  python tools/build.py --src ../temas-browser --out .. [--wall ../wallpepars]
Copia os SVG sem os alterar e cria catalog.json, index.json e temas.css.
Com --wall, junta também os wallpapers (ver tools/wallpapers.py).
"""
import argparse, json, re, shutil, datetime
from pathlib import Path

ap = argparse.ArgumentParser()
ap.add_argument("--src", required=True, help="pasta temas-browser/ original")
ap.add_argument("--out", required=True, help="raiz do site (onde fica v1/)")
ap.add_argument("--wall", help="pasta com os SVG de wallpapers (opcional)")
a = ap.parse_args()
SRC, OUT = Path(a.src), Path(a.out)
V1 = OUT / "v1"

temas = json.loads((SRC / "temas.json").read_text("utf8"))
comb = json.loads((SRC / "combinacoes.json").read_text("utf8"))

# Azul = Neon e Cinzento = Glass (no escuro). Os ficheiros originais usam neon/glass.
RENOMEAR = {"neon": "azul", "glass": "cinzento"}
SEM_POSICIONAMENTO = ("branco", "preto")   # o tema existe, o posicionamento não
for velho, novo in RENOMEAR.items():
    if velho in temas["temas"]:
        temas["temas"].setdefault(novo, {})
        for modo, estados in temas["temas"].pop(velho).items():
            temas["temas"][novo][modo] = estados
for cor in ("azul", "cinzento"):
    comb["temas"][cor]["posicionamento"]["escuro"] = {"familia": cor, "confianca": "exato"}
for cor in SEM_POSICIONAMENTO:
    comb["temas"][cor]["posicionamento"] = {}

NOMES = {"ambar": "Âmbar"}
nome = lambda k: NOMES.get(k) or comb["temas"].get(k, {}).get("nome") or k.capitalize()
COD = {"normal": "nsel", "selecionado": "sel"}
LAYOUTS = {
    "left": ("Left Sidebar", temas["layouts"]["left"]),
    "top": ("All on top", temas["layouts"]["top"]),
    "right": ("Right Sidebar", temas["layouts"]["right"]),
    "snap": ("Snap Look", temas["layouts"]["snap"]),
}
TAM_POS = temas["tamanho"]["tela"]
TAM_TEMA = [456, 151]

# ---------- copiar SVG (inalterados) ----------
for pasta in ("svg/posicao/claro", "svg/posicao/escuro", "svg/tema"):
    (V1 / pasta).mkdir(parents=True, exist_ok=True)
for modo in ("claro", "escuro"):
    for f in (SRC / f"svg-{modo}").glob("*.svg"):
        nome_f = f.name
        for velho, novo in RENOMEAR.items():
            if nome_f.startswith(velho + "-"): nome_f = novo + nome_f[len(velho):]
        shutil.copy2(f, V1 / "svg/posicao" / modo / nome_f)
for f in (SRC / "temas").glob("*.svg"):
    shutil.copy2(f, V1 / "svg/tema" / f.name)

# ---------- famílias de posicionamento ----------
familias, indice, css = {}, [], []
for fam, modos in temas["temas"].items():
    destaque = None
    for m in modos.values():
        d = m.get("selecionado", {}).get("cor_de_destaque")
        if d: destaque = d
    f = {"nome": nome(fam), "destaque": destaque, "modos": {}}
    for modo, estados in modos.items():
        f["modos"][modo] = {}
        for estado, x in estados.items():
            f["modos"][modo][estado] = {
                "tom": x["tom_principal"]["descricao"],
                "contraste": x["contraste_texto_fundo"],
                "cores": x["cores"],
                "destaque": x["cor_de_destaque"],
            }
            vars_ = "".join(
                f"--t-{k.replace('_','-')}:{v};" for k, v in x["cores"].items()
            )
            if x["cor_de_destaque"]:
                vars_ += f"--t-destaque:{x['cor_de_destaque']};"
            css.append(
                f'[data-posicao="{fam}"][data-modo="{modo}"][data-estado="{estado}"]{{{vars_}}}'
            )
            for lay in LAYOUTS:
                fn = f"{fam}-{modo}-{COD[estado]}-{lay}.svg"
                assert (V1 / "svg/posicao" / modo / fn).exists(), fn
                indice.append({
                    "id": fn[:-4], "tipo": "posicao", "familia": fam, "nome": nome(fam),
                    "modo": modo, "estado": estado, "layout": lay,
                    "caminho": f"svg/posicao/{modo}/{fn}",
                    "largura": TAM_POS[0], "altura": TAM_POS[1], "destaque": destaque,
                })
    familias[fam] = f

# ---------- temas (cor × coleção) ----------
colecoes = comb["colecoes"]
catalogo_temas, em_falta = {}, []
for cor, t in comb["temas"].items():
    catalogo_temas[cor] = {
        "nome": t["nome"], "destaque": t["cor_destaque"],
        "posicionamento": {
            m: {"familia": p["familia"], "confianca": p["confianca"]}
            for m, p in t["posicionamento"].items()
        },
        "colecoes": {k: {"titulo": v["titulo"]} for k, v in t["colecoes"].items()},
    }
    for col, v in t["colecoes"].items():
        for modo in ("claro", "escuro"):
            for estado in ("normal", "selecionado"):
                fn = f"{cor}-{col}-{modo}-{COD[estado]}.svg"
                if not (V1 / "svg/tema" / fn).exists():
                    em_falta.append(fn[:-4]); continue
                indice.append({
                    "id": fn[:-4], "tipo": "tema", "cor": cor, "nome": t["nome"],
                    "colecao": col, "titulo": v["titulo"], "modo": modo, "estado": estado,
                    "posicao": (t["posicionamento"].get(modo) or {}).get("familia"),
                    "caminho": f"svg/tema/{fn}",
                    "largura": TAM_TEMA[0], "altura": TAM_TEMA[1],
                    "destaque": t["cor_destaque"],
                })

hoje = datetime.date.today().isoformat()
catalogo = {
    "versao": 1, "gerado": hoje,
    "modos": ["claro", "escuro"], "estados": ["normal", "selecionado"],
    "layouts": {k: {"nome": n, "descricao": d} for k, (n, d) in LAYOUTS.items()},
    "colecoes": colecoes,
    "tamanhos": {"posicao": TAM_POS, "tema": TAM_TEMA, "cartao_posicao": temas["tamanho"]["cartao"]},
    "padroes": {
        "posicao": "svg/posicao/{modo}/{familia}-{modo}-{estado}-{layout}.svg",
        "tema": "svg/tema/{cor}-{colecao}-{modo}-{estado}.svg",
        "estado": {"normal": "nsel", "selecionado": "sel"},
    },
    "familias": familias, "temas": catalogo_temas,
    "em_falta": em_falta,
    "avisos": [a for a in comb["avisos"] + temas["avisos"] if not any(x in a for x in ("Branco, Preto", "Azul/Cinzento", "Nomes corrigidos", "Cinzento e Azul"))] + [
        "Azul = Neon e Cinzento = Glass: já não existem as famílias neon e glass.",
        "Branco e Preto não têm posicionamento (posicionamento = {}), mas os temas e os wallpapers existem.",
        "Castanho não tem posicionamento próprio: usei o mais próximo, Laranja (confianca = aproximado)."],
    "totais": {
        "posicao": sum(1 for i in indice if i["tipo"] == "posicao"),
        "tema": sum(1 for i in indice if i["tipo"] == "tema"),
    },
}

(V1 / "catalog.json").write_text(json.dumps(catalogo, ensure_ascii=False, separators=(",", ":")), "utf8")
(V1 / "index.json").write_text(json.dumps({"versao": 1, "gerado": hoje, "itens": indice}, ensure_ascii=False, separators=(",", ":")), "utf8")
(V1 / "temas.css").write_text(
    "/* Variáveis de cor das ilustrações de posição. Uso: <div data-posicao=\"azul\" data-modo=\"claro\" data-estado=\"selecionado\"> */\n"
    + "\n".join(css) + "\n", "utf8")
print("posicao:", catalogo["totais"]["posicao"], "tema:", catalogo["totais"]["tema"], "em falta:", em_falta)

if a.wall:
    import sys
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import wallpapers
    wallpapers.main(a.wall, a.out)
