# Links de vídeo (YouTube, Instagram e Facebook) viram fichas

Pedido do dono em 03/12/2026: ele manda só o link; a gente transforma em ficha.

## Ordem obrigatória

1. **Conferir antes se já temos** (de graça, sem baixar nada):
   `python3 scripts/conferir-link.py <link>`
   Lê o título (YouTube) ou a legenda (Instagram; Facebook pela Apify, ≈ US$ 0,005) e procura nas fichas do site e do app.
   - Já existe e o vídeo não traz nada novo: avise o dono e **não baixe**.
   - Já existe e é ficha do app (`app_ref`): o que for novo vai como recado para a conversa do app, que é a fonte dos fatos.
   - Não existe: siga.
2. **Baixar e assistir** (custa crédito da Apify, conta do dono):
   `scripts/baixar-video.sh <link> <pasta>`; vídeo longo com `QUALIDADE=360p`.
   Short/reel ≈ US$ 0,005 a 0,01 (Facebook ≈ US$ 0,06); vídeo de 17 min ≈ US$ 0,35. Teto de US$ 0,50 por vídeo.
3. **Apurar** o que o vídeo afirma em 2+ fontes independentes. O vídeo não é fonte.
4. **Montar a ficha** com texto nosso, em `revisao`, e mostrar ao dono. O que não tem fonte fica escrito como não confirmado.

## Regras

- Nenhum quadro do vídeo vai para o site ou o app: o mapa e as imagens são da Rockstar.
- A chave da Apify fica nos segredos de rede do ambiente; nunca em arquivo nem no chat.
