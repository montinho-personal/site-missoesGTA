#!/usr/bin/env python3
"""Liga um Short do próprio canal a uma ficha (regra "Vídeos nas páginas" do AGENTS.md).
Uso: python3 scripts/video-do-guia.py <id da ficha no app> <id do vídeo no YouTube> <nº da migração> [tema]
Confere o canal pelo oEmbed, confere que a página /s/<id> do app já mostra o vídeo, grava em tip-videos.json
e acrescenta a migração `select 1;` para o banco reler."""
import json, re, sys, urllib.error, urllib.request, urllib.parse

CANAL = "https://www.youtube.com/@missoessecretasgta"
ref, vid, num = sys.argv[1], sys.argv[2], sys.argv[3]
tema = sys.argv[4] if len(sys.argv) > 4 else None
assert re.fullmatch(r"[a-z0-9-]+", ref) and re.fullmatch(r"[A-Za-z0-9_-]{11}", vid) and re.fullmatch(r"\d{3}", num)

def baixar(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=30).read().decode("utf-8", "replace")

meta = json.loads(baixar("https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(f"https://www.youtube.com/shorts/{vid}", safe="")))
assert meta["author_url"].rstrip("/").lower() == CANAL, f"o vídeo não é do canal: {meta['author_url']}"
assert vid in baixar(f"https://app.missoessecretasgta.com.br/s/{ref}"), "a página do app ainda não mostra o vídeo: espere a publicação do app"

# As fichas do app ficam em entries.json; as que nasceram no site e ganharam app_ref depois, em radar-entries.json.
fichas = json.load(open("content/seed/entries.json")) + json.load(open("content/seed/radar-entries.json"))
ficha = next((f for f in fichas if f.get("app_ref") == ref), None)
assert ficha, f"nenhuma ficha com app_ref {ref}"

titulo = meta["title"].strip()
if titulo.isupper():  # o título do YouTube vem em caixa alta; no site, só a primeira letra e as siglas
    titulo = titulo[0] + titulo[1:].lower()
    for sigla in ("GTA", "US$", "SM-69", "J+L"):
        titulo = re.sub(re.escape(sigla), sigla, titulo, flags=re.I)
    for nome in ("Jason", "Lucia", "Vanessa", "Brian", "McClane", "Ganado", "Growler", "Vice City"):
        titulo = re.sub(rf"\b{re.escape(nome)}\b", nome, titulo, flags=re.I)

p = "content/seed/tip-videos.json"
videos = json.load(open(p))
assert not any(v["platform"] == "youtube" and v["video_id"] == vid for v in videos), "vídeo já cadastrado"
videos.append({"entry_id": ficha["id"], "platform": "youtube", "video_id": vid, "url": f"https://www.youtube.com/watch?v={vid}", "title": titulo,
               "creator_name": "Missões Secretas GTA", "creator_url": CANAL, "theme": tema,
               "note": "Vídeo próprio do canal (Short). No site vira capa que leva ao app.", "sort": -1, "status": "aprovado"})
open(p, "w").write(json.dumps(videos, ensure_ascii=False, indent=1) + "\n")

# Data e duração do YouTube, para o VideoObject da página (o Google exige a data). O YouTube às vezes
# responde sem os dados: tenta algumas vezes e, se não vier, avisa (a página fica sem o VideoObject).
import time
canal_p = "content/seed/videos-do-canal.json"
canal = json.load(open(canal_p))
for tentativa in range(5):
    try:
        h = baixar(f"https://www.youtube.com/shorts/{vid}")
    except urllib.error.HTTPError:  # 429: o YouTube limitou os acessos; não insistir
        print(f"AVISO: o YouTube recusou; acrescente a data de {vid} depois em {canal_p}")
        break
    d, seg = re.search(r'"publishDate":"([^"]+)"', h), re.search(r'"lengthSeconds":"(\d+)"', h)
    if d and seg:
        canal[vid] = {"publicado": d.group(1), "segundos": int(seg.group(1))}
        open(canal_p, "w").write(json.dumps(dict(sorted(canal.items())), ensure_ascii=False, indent=1) + "\n")
        break
    time.sleep(3)
else:
    print(f"AVISO: o YouTube não deu a data de {vid}; acrescente à mão em {canal_p}")

p = "src/server/db/schema.ts"
s = open(p).read()
fim = s.rindex("];")
assert f'id: "{num}_' not in s, "número de migração já usado"
s = s[:fim] + f'''  {{
    // Short do próprio canal na ficha {ref}: só o seed relê tip-videos.json.
    id: "{num}_short_proprio_{ref.replace("-", "_")}",
    sql: `select 1;`,
  }},
''' + s[fim:]
open(p, "w").write(s)
print(f"{ficha['id']} <- {vid}: {titulo}")
