# 29 · Central de vídeos e SEO de vídeo

Pedido do Montinho em 23/12/2026: transformar os vídeos das redes em páginas próprias do site, com sitemap de vídeos, dados estruturados e caminho para o app.

## O que já existia (auditoria)

- Vídeos em `tip_videos` (banco) e `content/seed/tip-videos.json`: 49 do nosso canal do YouTube, aprovados e ligados a uma ficha; 53 de terceiros (YouTube, Instagram, Facebook), que vão para o app por `/api/dicas`.
- Painel `/admin/videos/`: adicionar por link, editar título, ligar a uma página, aprovar, tirar do ar, recusar e apagar.
- Nas fichas: capa "Assistir no app" (`VideoDoGuia`) ou player na própria página quando não há lugar no app (`VideoDoCanal`); `VideoObject` na ficha; eventos `video_play` e `cta_click`; convite para o canal.
- Sitemap único (`/sitemap.xml`), `robots.txt` com as regras de rastreadores, `llms.txt`.
- Não existia: central de vídeos, página por vídeo, sitemap de vídeos.

## O que foi feito

- **`/videos/`**: central com os vídeos do canal agrupados pelas categorias do site (missões secretas, dinheiro, veículos, armas e itens, easter eggs, lugares, dicas). Grupo vazio não aparece. Não há página por categoria: seria endereço fino; a central usa âncoras.
- **`/videos/<título>/`**: uma página por vídeo. O vídeo é o conteúdo principal (player no alto; só a capa carrega e o YouTube sem cookies abre no toque). Depois: o que o vídeo mostra (a resposta direta da ficha, que é texto nosso), assunto e região, botão para o guia por escrito, convite para o app quando a ficha existe lá, vídeos parecidos, links do YouTube e convite para seguir.
- **Regra de entrada** (`src/lib/central-de-videos.ts`): vídeo do nosso canal, aprovado, ligado a página publicada e com data e duração vindas do YouTube (`content/seed/videos-do-canal.json`). Sem data, não entra: o Google exige a data de envio e o site não inventa.
- **`/video-sitemap.xml`**: gerado da mesma lista, com página própria como endereço, capa, título, descrição, player, duração e data. Está no `robots.txt` ao lado do sitemap principal, e as páginas também estão no `/sitemap.xml`.
- **Dados estruturados**: `VideoObject` (nome, descrição, capa, data, duração, `embedUrl`) e `BreadcrumbList` em cada página; `ItemList` na central.
- **Painel**: quadro "Central de vídeos do site" em `/admin/videos/` com quantos têm página, quais ficaram de fora e por quê, e o aviso de que a indexação é desconhecida.
- **Medição**: `video_play` (placement `central_de_videos`) e `cta_click` para YouTube, inscrição, guia e app. Link interno sem UTM; link para o app com `utm_medium=pagina-de-video`.

## Decisões e limites

- **O vídeo toca nesta página.** A regra de 10/12 (vídeo da missão não toca na ficha; a capa leva ao app) continua valendo nas fichas. A página de vídeo é a exceção, porque o Google só indexa vídeo que dá para assistir na página.
- **Sem transcrição.** Não temos transcrição revisada; nada foi inventado. Quando houver, entra na página.
- **Reels e vídeos de terceiros não ganham página.** O conteúdo não é nosso; continuam como estão.
- **Indexação não é garantida.** Sitemap e dados estruturados só tornam a página elegível.
- **Documentação do Google**: `developers.google.com` está bloqueado na rede do ambiente; os campos seguem o formato conhecido (sitemap-video 1.1 e VideoObject), mas não foram conferidos contra a página atual da documentação.

## Pendente

- O Short `t5Srj_q36-E` (ficha wendy-ronny) respondeu 404 no YouTube em 23/12 (vídeo e capa): ficou fora da central até o dono dizer se foi apagado ou trocado.
- 19 vídeos do canal sem data do YouTube (o YouTube limitou as consultas em 23/12): entram sozinhos quando `videos-do-canal.json` ganhar a data.
- Enviar `https://missoessecretasgta.com.br/video-sitemap.xml` no Search Console (o Montinho ou quem tiver acesso).
- YouTube Data API: precisa de chave do Google Cloud; com ela a data, a duração e os vídeos novos viriam sozinhos. Hoje o cadastro é pelo painel ou pelo `scripts/video-do-guia.py`.
- Instagram: a API oficial exige app da Meta aprovado e conta profissional ligada; sem isso, o cadastro continua manual pelo painel.
- Search Console não está ligado a esta sessão: impressões, cliques e vídeos indexados não foram medidos.
