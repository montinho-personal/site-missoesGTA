<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## SerpApi: cota única de todos os sites

- A conta do SerpApi é uma só para todos os sites do Renato (plano de 1.000 buscas por mês).
- Este site usa no máximo **3 chamadas por dia** no Radar diário (~90 por mês) e até **24 na rotina mensal do dia 16** (visão de IA e ideias de artigo).
- **Regra do Renato (06/12/2026): antes de escrever ou reformar qualquer artigo, página ou ferramenta, pesquise no SerpApi as intenções de busca do assunto** (resultados, "as pessoas também perguntam", buscas relacionadas) e escreva o melhor conteúdo possível para responder a elas. Guarde o resumo da pesquisa em `docs/pesquisa/`.
- **Vale também para missão (regra do Renato, 11/12/2026): antes de criar a página de uma missão nova (importada do app), faça 1 busca no SerpApi com o jeito que o jogador fala** (ex.: "carro do toretto gta 6"). Anote no arquivo de pesquisa do dia, em `docs/pesquisa/`, os termos que os jogadores usam, e mande os novos para a sessão do app aprovar como apelidos (`src/lib/apelidos.ts`). Missão que só muda de texto, sem página nova, não precisa de busca. Quando o lote de importação tiver mais de 20 missões novas, peça o ok do Renato antes das buscas.
- Gaste pouco: de 3 a 8 consultas por assunto, sem repetir consulta já guardada em `docs/pesquisa/`. Lote grande (mais de 20 consultas de uma vez) pede o ok do Renato antes.
- **Como chamar neste ambiente:** pelo servidor MCP `https://mcp.serpapi.com/mcp` (ferramenta `search`). A chave é segredo de rede do ambiente para `mcp.serpapi.com`; chamar `serpapi.com` direto dá chave inválida.
- A busca comum (WebSearch) complementa: serve para abrir e ler as páginas que o SerpApi apontar.
- Se o SerpApi disser que a cota acabou ou der limite de requisições, pare de usá-lo e avise o Renato. Nada de pesquisar às cegas.

## Ferramentas do site

Antes de criar ou mexer em ferramenta (buscador de cofres, calculadora de dinheiro, localizador de dinheiro escondido, localizador de missões e eventos e as próximas), leia `docs/ferramentas-diretrizes.md`. Cada ferramenta tem o seu documento: `docs/19-ferramentas-e-buscador-de-cofres.md`, `docs/20-calculadora-de-dinheiro.md`, `docs/21-localizador-de-carros-raros.md`, `docs/22-calculadora-de-venda-de-carros.md`, `docs/23-localizador-de-dinheiro-escondido.md`, `docs/24-localizador-de-missoes-e-eventos.md` e `docs/25-localizador-de-armas.md`. Regra de requisito, bloqueio ou liberação usa o motor de `src/lib/disponibilidade.ts`.

## Identidade verbal (regra permanente do Montinho, 27/12/2026)

Antes de escrever qualquer texto que o público lê (site, legenda, roteiro, anúncio, e-mail, artigo novo), leia `docs/30-identidade-verbal.md`. O essencial:

- A voz é a do comparsa malandro e esperto: "A gente passa a visão. O corre é contigo." A intensidade muda por canal: 95% em Reels e Shorts, 25% em artigo de SEO, 10% ou menos em pagamento, suporte e texto legal.
- **Apareceu R$ 4,20 em divulgação, a brincadeira vai junto** (`src/lib/preco-420.ts`). Nunca em campo de preço, dados estruturados, recibo ou botão de pagar.
- **Falou do app, disse a vantagem:** tudo num lugar só, missão nova e correção todo dia, e marcar o que já fez. As outras e os limites estão no doc 30, seção 14. Nunca "todas as missões do jogo": é "todas as que a gente já mapeou".
- A voz não toca em endereço, título e descrição de busca, H1/H2 estratégico, texto de link, resposta rápida, passo a passo, tabela, fonte nem ressalva.
- O texto se adapta ao espaço que existe. Mudança de voz não mexe em design nem em função.

## Pense como o usuário (regra do Renato, 09/12/2026)

Toda tela tem de ser intuitiva para quem nunca a viu, no celular:

- O que parece botão faz alguma coisa ao toque, no lugar onde a pessoa tocou. Exemplo: no comparador, tocar no box do 1º abre a busca ali mesmo, e o mesmo vale para o box do 2º.
- Antes de digitar, já mostrar opções. Toque nunca pode dar em nada.
- Nada sai da tela nem fica escondido atrás da barra fixa do celular.
- Antes de publicar, testar tocando como no celular (Playwright com aparelho simulado) e olhar a captura.

## Vídeos nas páginas (regra do Renato, aprovada em 10/12/2026)

Padrão de todas as páginas de conteúdo. Página nova nasce assim, sem perguntar:

- **Vídeo da missão (do canal @missoessecretasgta):** não toca no site. Entra em `content/seed/tip-videos.json` com `creator_url` do canal; a página mostra só a capa (`VideoDoGuia`), logo depois da resposta e dos códigos, com o rótulo "Assistir no app". O toque leva a `<app>/s/<app_ref>?utm_source=site&utm_medium=video&utm_campaign=<app_ref>`. Antes de publicar, confira que essa página do app mostra o vídeo no alto: o botão tem de cumprir o que diz. Com vídeo do canal, os vídeos de outros criadores saem da página (continuam em `/api/dicas`, para o app).
- **Vídeo de apresentação do app (`src/lib/trailer.ts`):** toca no site, uma vez por página. Nos artigos (guias), no bloco `VideoDoApp`, logo depois da resposta, com botão para o app (`utm_medium=video-app`, `utm_campaign=<slug>`). Nas fichas, dentro do convite `AppQuickPitch`, depois da resposta. Nas outras páginas (ferramentas, mapa, institucionais), no rodapé (`FooterTrailer`).
- Só a capa carrega; o YouTube (sem cookies) abre no toque. Play e clique são medidos. Nunca o mesmo vídeo duas vezes na página.
- O quadro sempre diz para onde leva. Nada de botão com cara de vídeo que abre outra coisa sem avisar.
- O teste e2e confere os três casos; página que foge do padrão é defeito.
- **Central de vídeos (`/videos/`, docs/29, pedido de 23/12/2026):** cada vídeo do canal com data do YouTube tem página própria, e nela o vídeo toca (é a exceção: o Google só indexa vídeo que dá para assistir na página). Nas fichas, a regra acima não muda.
- **Canal do YouTube (pedido do Renato, 10/12/2026):** convite para seguir o canal em três lugares: linha logo abaixo da capa do vídeo do guia, cartão `SeguirCanal` no fim de toda ficha e artigo (depois das perguntas frequentes) e botão "Siga no YouTube" no rodapé. O link é `canal.inscrever` (`src/lib/site.ts`), que abre o pedido de inscrição do YouTube. Sem número de inscritos inventado e sem promessa que o canal não cumpre.

## Grupo de WhatsApp (pedido do dono em 28/12/2026)

O convite mora em `grupo.url` (`src/lib/site.ts`) e a página é `/grupo/`. Aparece onde há dúvida (fim de artigo e ferramenta, junto do `SeguirCanal`; busca sem resultado; ajuda), no menu, no rodapé e depois da compra. Fica fora do miolo da página de venda `/app/`, do pagamento e da barra fixa, para não disputar com a compra. Motivos em `docs/pesquisa/2026-12-28-grupo-de-whatsapp.md`.

**Botão flutuante** (`BotaoFlutuante.tsx`, pedido do dono no mesmo dia): em todas as páginas, menos `/app/*` e `/grupo/`, e abre direto o convite. Painel novo preso no pé da tela tem de chamar `useBaseFixa`, para o botão subir e não cobrir nada. Clique: `cta_key: whatsapp_grupo`, `placement: flutuante`.

## Publicação automática (regra do Renato, 08/12/2026)

O Renato autorizou publicar no ar **sem pedir o "pode"** estas tarefas de rotina:

- Trazer do app as fichas novas ou atualizadas (`npm run importar:app` mais uma migração `select 1;`), que viram os artigos do site.
- Links do vídeo enviado pelo Renato: pesquisa, resumo em `docs/pesquisa/` e o que vier do app depois.
- Ligações do site com o app que já estejam no ar no app, como o comparador de carros e os convites.
- Registros de pesquisa e documentação.

Antes de publicar, sempre:

- Rodar `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` e o teste de ponta a ponta. Se algo falhar, não publicar: corrigir ou avisar.
- Conferir no ar depois do deploy.
- Avisar o Renato do que foi publicado.

**Continua pedindo o "pode":**

- Migração que muda o banco (tabela, coluna, dados) além do `select 1;`.
- Apagar páginas ou conteúdo.
- Ferramenta ou seção nova.
- Qualquer coisa que custe dinheiro.
- Qualquer coisa que não tenha volta.

## Nome real em todo lugar de carro (regra permanente do Montinho, 30/12/2026)
Todo lugar que fala de carro do jogo diz qual carro da vida real ele lembra (e o mesmo para arma e para relógio de luxo). Em página de carro ou de arma, isso aparece logo na entrada. Fontes que discordam: citar as duas e avisar que está em verificação. Nunca "é", sempre "lembra"; sem fonte, dizer que ainda não achamos. O dado mora em `content/vida-real/modelos.json` e a regra em `src/lib/carro-real.ts`. **Custo junto (30/12):** onde aparece o prêmio, dizer quanto custa ficar com ele: registro e venda do carro, preço da arma, e o que levar; valor de uma fonte só ou que diverge vai com aviso (`src/lib/custos.ts`). Detalhes: `docs/27-carros-da-vida-real.md`, seção 7.

## Carro sempre na melhor imagem (regra permanente do Montinho, 28/12/2026)

Vale para foto, vídeo, capa e imagem de carro (e moto, barco, picape) em tudo do projeto: "pegar a melhor foto dele ou vídeo, que mostre bem o carro. Nítido... que dê vontade da pessoa ter." No app é a D-095.

- O veículo aparece inteiro, de frente ou em três quartos, com boa luz e em foco. Nada de quadro borrado, escuro, cortado, com gente na frente ou com o carro pequeno no fundo.
- Capa ruim não entra calada: procure outro quadro ou outro vídeo antes de publicar; se não houver, avise o dono.
- Quadro grande de vídeo usa `CapaDoYoutube` (capa em alta, com a padrão de reserva); miniatura de 64 px continua com `thumbUrl`.
- As capas vêm do YouTube. Quando a de lá não mostra bem o carro, o site usa uma capa própria (`public/arte/capas/`, lista `CAPAS_PROPRIAS` em `src/lib/video-url.ts`), feita na sessão do app e aprovada pelo dono. O canal não muda. É exceção à regra do mapa, abaixo, só para essas capas (decisão do dono em 29/12/2026).
- Trocar imagem já publicada: só depois de o dono ver a lista. A de 28/12 está em `docs/pesquisa/2026-12-28-capas-de-carros.md`.

## Arte-resumo dos artigos (pedido do Montinho, 30/12/2026)

Artigo sem foto ganha uma imagem nossa com os números dele. "Pensa sempre nela como vai ficar nos compartilhamentos e também no SEO."

- Dados em `src/lib/artes-resumo.ts`; imagens geradas com `npm run artes` (precisa de Playwright). Sem migração.
- Sempre duas versões: a quadrada (1200×1200), dentro do artigo, e a deitada (1200×630), que é a imagem do link no WhatsApp, Instagram, Facebook e X. A deitada leva só três dados, em letra grande, com a ilustração à mostra.
- Cada arte entra sozinha no artigo (com alt e legenda), no schema `Article.image`, no `og:image` e no sitemap de imagens.
- Nome do arquivo e alt dizem o que a imagem mostra, sem encher de palavra-chave. Todo número precisa estar no texto do artigo (há teste).
- Mudou o número no artigo: mude na arte, gere de novo e suba a `versao`, porque os aplicativos guardam a imagem antiga pelo endereço.
- Fundo só com ilustração nossa (`public/arte/` e `arte-fontes/`). Nada de cena do jogo.
- Olhe as duas versões no tamanho de celular antes de publicar.

## Mapa oficial de Leonida (decisão do dono em 23/12/2026)
- O Montinho decidiu usar o mapa do jogo ("É decisão minha, pode fazer!"), avisado do risco de pedido de retirada. No app é a D-083.
- No site, só a página `/gta-6/mapa/` mostra a imagem (`public/arte/mapa-leonida.webp`, montada com os ladrilhos do app), com crédito "Mapa de Leonida: Rockstar Games" e botão para o mapa do app.
- Exceção aprovada pelo dono em 30/12/2026: os cartões de novidades da home mostram um recorte pequeno do mapa em volta do pino (`src/lib/mapa-recorte.ts`, ladrilhos em `public/arte/mapa/2/`), com o mesmo crédito. Se a Rockstar reclamar, sai junto com o mapa.
- Outra exceção de 30/12/2026 (D-102 no app): foto do prêmio num círculo nesses mesmos cartões e, desde o "pode" do mesmo dia, na página da missão e nos cartões das listas (`src/lib/premios.ts`, arquivos em `public/arte/premios/`). As fotos vêm da sessão do app, em lotes; ao receber um lote, copiar os `.webp` de `public/premios/v1/` do ramo do app, olhar cada uma e acrescentar à lista. Ficha sem foto segue só com o selo.
- Foto de prêmio mostra o prêmio INTEIRO, nítido e sem ninguém na frente ("Coloque sempre uma foto melhor, mostrando mais do prêmio. Valorizando ele!", dono, 01/01/2027). Foto que corta o carro não entra, mesmo que o app use. Oito fotos foram tiradas da GTABase, com o "pode" dele: exceção por ficha, nunca em massa.
- Foto grande do carro no alto da ficha (pedido do dono, 30/12/2026): `fotoDoCarro` em `src/lib/premios.ts`, arquivos em `public/arte/carros/`. Carro inteiro, nítido, sem gente na frente e da VERSÃO certa (foto da versão pintada não vale para o modelo comum). Não copiar em massa as fotos da GTABase (docs/27). Foto menor que o padrão leva `lado` e não é esticada.
- Continua valendo para o resto: nenhuma outra imagem, logotipo ou captura da Rockstar no site nem nas imagens de compartilhamento (fora as capas próprias de carro, acima).
- Se a Rockstar ou a Take-Two reclamar, tirar a imagem e o bloco da página na hora e avisar o app.

## Spoiler aberto para quem vem dos Stories (decisão do dono em 24/12/2026)

Quem chega com `utm_source=instagram&utm_medium=stories` vê os trechos com spoiler já abertos na página de chegada (`chegouPelosStories`, em `src/lib/visitas.ts`; a marca `data-stories` no `<html>` é posta antes da pintura em `src/app/layout.tsx`, o CSS do véu a respeita e o `Consent`, no `Chrome.tsx`, tira a marca ao sair da página de chegada). Não muda a preferência salva nem vale para bio, Reels ou outras origens: o dono escolheu só os Stories.

## Origem da compra sem o aceite (decisão do dono em 24/12/2026)

Quem chega por link de campanha (UTM ou clique de anúncio) e compra na mesma visita tem a campanha e a página de entrada gravadas junto do pedido (`orders.attribution`), mesmo sem tocar em "Aceitar". Fica só na memória da página (`lembrarOrigemDaVisita`, em `src/lib/attribution.ts`): sem cookie e sem `localStorage`. A política de privacidade diz isso; se a regra mudar, o texto muda junto.

