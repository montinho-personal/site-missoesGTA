#!/usr/bin/env python3
"""Antes de baixar um vídeo: lê o título/legenda do link (de graça) e procura se o segredo já existe.

Uso: python3 scripts/conferir-link.py <link do YouTube, Instagram ou Facebook>

Procura nas fichas do site (content/seed) e nas do app (/dados/v1/fichas.json publicado).
Só baixe o vídeo (scripts/baixar-video.sh, que custa crédito da Apify) se o segredo for novo
ou se o vídeo trouxer algo que a ficha existente não tem.
"""
import html
import json
import re
import subprocess
import sys
import unicodedata
import urllib.parse
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
APP = "https://app.missoessecretasgta.com.br/dados/v1/fichas.json"
UA_PREVIA = "Mozilla/5.0 (compatible; facebookexternalhit/1.1)"

PALAVRAS_VAZIAS = set("""
a o as os um uma de da do das dos e em no na nos nas que com sem por para pra pro se ao
the and of in on to for with how gta gta6 6 vi you your all this that is it from at
missao missoes secreta secretas segredo segredos jogo video dica dicas guia guide como onde
nao sai mais muito fazer faz da dar voce ja seu sua tem ter pode
""".split())


def curl(url, ua=None):
    cmd = ["curl", "-sL", "--max-time", "20"]
    if ua:
        cmd += ["-A", ua]
    return subprocess.run(cmd + [url], capture_output=True, text=True).stdout


def sem_acento(t):
    return "".join(c for c in unicodedata.normalize("NFD", t.lower()) if unicodedata.category(c) != "Mn")


def palavras(t):
    return {p for p in re.findall(r"[a-z0-9]{3,}", sem_acento(t)) if p not in PALAVRAS_VAZIAS}


def titulo_do_link(url):
    if "instagram.com" in url:
        pagina = curl(url, UA_PREVIA)
        m = re.search(r'<meta property="og:title" content="([^"]*)', pagina)
        return html.unescape(m.group(1)) if m else ""
    if "facebook.com" in url or "fb.watch" in url:
        # O Facebook fica fora da rede liberada: a legenda vem pela Apify (≈ US$ 0,005, o único passo pago da conferência).
        corpo = json.dumps({"videoUrls": [url]})
        saida = subprocess.run(["curl", "-s", "--max-time", "200", "-X", "POST",
            "https://api.apify.com/v2/acts/apple_yang~facebook-video-audio-downloader/run-sync-get-dataset-items?timeout=180&maxTotalChargeUsd=0.5",
            "-H", "Content-Type: application/json", "-d", corpo], capture_output=True, text=True).stdout
        try:
            d = json.loads(saida)
            return (d[0] if isinstance(d, list) else d).get("title") or ""
        except (ValueError, IndexError, AttributeError):
            return ""
    if "youtu" in url:
        dados = curl("https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(url, safe=""))
        try:
            d = json.loads(dados)
            return f'{d["title"]} (canal: {d["author_name"]})'
        except (ValueError, KeyError):
            return ""
    return ""


def fichas():
    for nome in ("entries.json", "radar-entries.json"):
        for e in json.loads((RAIZ / "content/seed" / nome).read_text()):
            texto = " ".join(str(e.get(k) or "") for k in ("title", "slug", "direct_answer", "location_text", "reward"))
            situacao = e.get("workflow_status")
            yield f"site {e['id']} ({situacao}, app: {e.get('app_ref') or '—'})", e["title"], texto
    try:
        for f in json.loads(curl(APP)):
            texto = " ".join(str(f.get(k) or "") for k in ("id", "nome", "regiao", "premio"))
            yield f"app  {f['id']} (selo {f.get('selo')})", f["nome"], texto
    except ValueError:
        print("Aviso: não consegui ler as fichas do app.", file=sys.stderr)


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    url = sys.argv[1]
    titulo = titulo_do_link(url)
    if not titulo:
        sys.exit("Não consegui ler o título do link. Confira o link ou procure pelo assunto à mão.")
    print("Título/legenda:", titulo[:400])
    chave = palavras(titulo)
    print("Palavras procuradas:", ", ".join(sorted(chave)))
    achados = []
    for onde, nome, texto in fichas():
        comuns = chave & palavras(texto)
        if comuns:
            achados.append((len(comuns), onde, nome, sorted(comuns)))
    achados.sort(key=lambda a: -a[0])
    if not achados:
        print("\nNada parecido nas fichas do site nem do app: provável segredo novo.")
        return
    print("\nFichas parecidas (mais palavras em comum primeiro). Leia antes de baixar:")
    for n, onde, nome, comuns in achados[:10]:
        print(f"  {n}  {onde}: {nome}  [{', '.join(comuns)}]")


if __name__ == "__main__":
    main()
