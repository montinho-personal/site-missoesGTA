#!/usr/bin/env bash
# Baixa um vídeo do YouTube, do Instagram ou do Facebook pela Apify e tira quadros para leitura.
# Uso: scripts/baixar-video.sh <link> [pasta]   (links /share/ do Instagram são resolvidos antes)
# Vídeo longo (mais de ~80 MB em 480p) passa do teto de US$ 0,50: rode com QUALIDADE=360p ou 240p.
# A chave da Apify fica nos segredos de rede do ambiente (o proxy injeta); nunca neste arquivo.
# Custo aproximado (plano FREE): YouTube US$ 0,006 por MB (um short de 480p ≈ US$ 0,01); Instagram US$ 0,005; Facebook ≈ US$ 0,06 por vídeo.
# Os quadros servem só para entender a dica: nada de imagem da Rockstar vai para o site ou o app.
set -euo pipefail
url="$1"; dir="${2:-$(mktemp -d)}"; mkdir -p "$dir"; cd "$dir"
api="https://api.apify.com/v2/acts"; q="timeout=280&maxTotalChargeUsd=0.5"
case "$url" in */instagram.com/share/*|*www.instagram.com/share/*) url=$(curl -sIL -A "Mozilla/5.0" "$url" | grep -i "^location: .*/reel/" | tail -1 | sed -E 's/^[Ll]ocation: //; s/\?.*//; s/\r//');; esac
case "$url" in
  *instagram.com*)
    body=$(python3 -c 'import json,sys;print(json.dumps({"postUrls":[sys.argv[1]],"saveFiles":True}))' "$url")
    curl -sf -X POST "$api/seemuapps~instagram-video-downloader/run-sync-get-dataset-items?$q" -H 'Content-Type: application/json' -d "$body" -o resultado.json ;;
  *facebook.com*|*fb.watch*)
    body=$(python3 -c 'import json,sys;print(json.dumps({"videoUrls":[sys.argv[1]],"preferredQuality":"sd","compact":True}))' "$url")
    curl -sf -X POST "$api/memo23~facebook-video-downloader/run-sync-get-dataset-items?$q" -H 'Content-Type: application/json' -d "$body" -o resultado.json ;;
  *youtube.com*|*youtu.be*)
    body=$(python3 -c 'import json,sys;print(json.dumps({"videos":[{"url":sys.argv[1]}],"storeInKVStore":True,"preferredQuality":sys.argv[2],"preferredFormat":"mp4","transcriptionAndSubtitle":"NONE"}))' "$url" "${QUALIDADE:-480p}")
    curl -sf -X POST "$api/streamers~youtube-video-downloader/run-sync-get-dataset-items?$q" -H 'Content-Type: application/json' -d "$body" -o resultado.json ;;
  *) echo "Link não reconhecido: $url" >&2; exit 2 ;;
esac
link=$(python3 - <<'PY'
import json
d=json.load(open("resultado.json")); d=d[0] if isinstance(d,list) and d else d
import re
# Só o arquivo guardado na Apify: os links diretos do Instagram/YouTube ficam fora da rede liberada.
m=re.search(r'https://api\.apify\.com/v2/key-value-stores/[^"\s]+', json.dumps(d))
print(m.group(0) if m else "")
PY
)
[ -n "$link" ] || { echo "A Apify não devolveu o arquivo; veja $dir/resultado.json" >&2; exit 3; }
curl -sfL -o video.mp4 "$link"
ffmpeg -loglevel error -y -i video.mp4 -vf "fps=1/3,scale=480:-1" quadro_%03d.jpg
ffmpeg -loglevel error -y -i video.mp4 -vn -ac 1 -ar 16000 audio.wav || true
echo "Pronto em $dir: video.mp4, $(ls quadro_*.jpg | wc -l) quadros, audio.wav"
