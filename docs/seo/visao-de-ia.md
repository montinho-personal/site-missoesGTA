# Visão de IA do Google: buscas acompanhadas

Este arquivo registra, todo mês (rotina do dia 16), o que o Google mostra nas principais buscas do site: se aparece a visão de IA ("AI Overview"), quem ela cita, se cita o site e quem está nos primeiros lugares. Serve para decidir o formato das páginas e as ideias de artigo (`docs/seo/pauta-de-artigos.md`).

O que o Google e a visão de IA mostram diz **o que as pessoas perguntam**. Não é fonte de fato do jogo.

**Parâmetros (SerpApi, motor `google`):** `google_domain=google.com.br`, `hl=pt-br`, `gl=br`, `device=mobile`, `location=Sao Paulo,State of Sao Paulo,Brazil`. Quando a visão de IA vem só com o token, é feito o pedido extra no motor `google_ai_overview`. O autocompletar usa o motor `google_autocomplete` (`hl=pt-br`, `gl=br`). As respostas enxutas de cada mês ficam em `docs/seo/visao-de-ia/AAAA-MM-DD/<busca>.json`.

Observação sobre o celular: a primeira página do Google no celular trouxe de 6 a 8 resultados orgânicos, não 10 (o resto do espaço vai para vídeos, Shorts e notícias). "Fora do top 10" quer dizer fora da primeira página.

## Buscas acompanhadas

| Busca | Por que foi escolhida | Página do site que responde |
|---|---|---|
| gta 6 cheats | Assunto que mais cresce depois do lançamento; artigo novo de 15/12 | `/gta-6/guia/cheats/` |
| missões secretas gta 6 | É o nome do site e a categoria principal | `/` e `/gta-6/missoes-secretas/` |
| códigos de cofre gta 6 | Ferramenta própria (buscador de cofres) e busca de quem já joga | `/gta-6/codigos-de-cofres/` |
| como ganhar dinheiro gta 6 | Busca de quem joga; é onde o app vende (22 fichas de dinheiro) | `/gta-6/dicas/como-ganhar-dinheiro-rapido/`, `/gta-6/dinheiro/como-ganhar-dinheiro-no-inicio/`, `/gta-6/dinheiro-escondido/` |
| carros raros gta 6 | Ferramenta própria (localizador de carros raros) e a categoria de veículos | `/gta-6/carros-raros/` e `/gta-6/veiculos/` |
| easter eggs gta 6 | Categoria própria; termo usado em português como em inglês | `/gta-6/easter-eggs/` |
| mapa gta 6 | Busca grande (6.600/mês na pesquisa de 26/11); mapa próprio e guia do mapa | `/gta-6/mapa/` e `/gta-6/guia/mapa/` |
| segredos gta 6 | Palavra principal da página inicial e da lista de segredos | `/` e `/gta-6/segredos/` |

## Histórico

### 16/12/2026

Primeiro registro, sem mês anterior para comparar.

Chamadas ao SerpApi: 19 (8 buscas, 3 pedidos extras da visão de IA e 8 autocompletares).

Sobre as páginas citadas: os sites citados não abriram nesta rede (leonidaverse.com, op.gg, tecnoblog.net e querobolsa.com.br não resolvem; insider-gaming.com devolve 403; estadao.com.br é bloqueado). O formato abaixo foi deduzido do título, do trecho que o Google mostra e da data do resultado.

**Resumo do mês:** as 8 buscas têm visão de IA. **Nenhuma cita o site.** O site só aparece nos orgânicos em "missões secretas gta 6" (5º, com a página inicial). A visão de IA cita muito YouTube e Instagram (em "carros raros" e "segredos", a maioria das fontes é vídeo) e, nos sites, páginas de lista: IGN Brasil (5 das 8 buscas), GTABase, Leonida Verse, Quero Bolsa e Estadão/TecMundo. Quase todas as respostas têm o mesmo desenho: uma frase de resposta, depois subtítulos com listas em tópicos ("**nome:** descrição curta"), e no fim um convite para um guia ou um vídeo.

#### gta 6 cheats

- Visão de IA: **sim**. Cita o site: **não**.
- O que diz: abre com o total de códigos e que é preciso zerar a história; depois "Como ativar no controle" em 4 passos e "Categorias e exemplos" (jogador, combate, veículos, ambiente, filtros, com a quantidade de cada uma). Fecha mandando para o banco de dados da tracker.gg ou para o Estadão/TecMundo.
- Quem cita (11): Quero Bolsa, tracker.gg, Estadão/TecMundo, Tecnoblog, Exame, geekinout.pt, IGN Brasil, 2 vídeos do YouTube e 2 Reels do Instagram.
- Como são as páginas citadas: notícias e listas de 18 a 27/11. A tracker.gg é um banco de dados em inglês com os códigos e o requisito de cada um (lista ou tabela). Tecnoblog, IGN Brasil e Exame são listas por categoria com o passo a passo de ativação no começo. Nenhuma diz de onde veio cada sequência.
- Posição do site: **fora do top 10** (o artigo é de 15/12, ainda novo).
- 3 primeiros: 1º IGN (wiki em inglês aberta pelo Google Tradutor, 27/11), 2º Tecnoblog (18/11), 3º Quero Bolsa (18/11).

#### missões secretas gta 6

- Visão de IA: **sim** (veio pelo pedido extra). Cita o site: **não**.
- O que diz: duas partes. "Quests secretas e mistérios com recompensa" (lista de 6, cada uma com o que ganha, como vigor ou atributos para sempre) e "Estranhos e Doidos" (estrutura por capítulo, destaques e um aviso de perdíveis). Termina oferecendo filtrar por capítulo ou protagonista.
- Quem cita (12): 7 vídeos do YouTube (um deles é uma playlist "Missões Secretas e Mistérios"), 2 Reels do Instagram, GTABase, Insider Gaming Brasil e IGN Brasil.
- Como são as páginas citadas: GTABase e Insider Gaming são listas completas das missões de Estranhos e Doidos, separadas por capítulo (a da Insider diz o número por capítulo no trecho). A IGN Brasil é uma lista das que "não pode perder". Os vídeos são "X missões secretas que aumentam seus atributos".
- Posição do site: **5º**, com a página inicial (`/`, título "Missões Secretas GTA 6: segredos, easter eggs e dinheiro").
- 3 primeiros: 1º GTABase (Estranhos e Doidos), 2º Insider Gaming (27/11), 3º Reddit (r/Gamerpillar, "Todas as missões secretas, mistérios e encontros").

#### códigos de cofre gta 6

- Visão de IA: **sim** (veio pelo pedido extra). Cita o site: **não**.
- O que diz: lista "lugar: código" em três grupos (missões, mapas e pistas, exploração), depois "Dicas para descobrir senhas aleatórias" (modo foco, ameaçar funcionário, explosivo). Manda para a IGN Brasil.
- Quem cita (10): OP.GG, IGN Brasil, Sortiraparis, Eurogamer.pt, GTABase (mapa com o filtro de cofres), 2 vídeos do YouTube, 2 posts do Instagram e 1 do Facebook.
- Como são as páginas citadas: listas de código com o lugar ao lado, logo no começo (o trecho da Sortiraparis já é "Lugar código (como conseguir)"). A IGN separa código fixo de código aleatório. A GTABase é um mapa com pinos de cofre. Datas de 27 a 30/11; a GTABase foi atualizada "há 3 horas".
- Posição do site: **fora do top 10** (o buscador de cofres não aparece).
- 3 primeiros: 1º OP.GG ("Senha dos cofres de GTA 6"), 2º Instagram (post "Todos os códigos de cofre"), 3º IGN Brasil (27/11).

#### como ganhar dinheiro gta 6

- Visão de IA: **sim**. Cita o site: **não**.
- O que diz: uma frase de resposta, "Métodos mais eficientes" (5 tópicos: receptadores, saques de galpões, roubo de carros, assaltos, atividades), uma parte sobre glitches e "Como não perder o que você ganhou" (banco BuckMe, limite da conta). Também cita os US$ 2 milhões do melhor final.
- Quem cita (14): 7 vídeos do YouTube, 1 Reel do Instagram, Omelete (2), Estadão/TecMundo, Critical Hits (2, um deles de glitch) e Adrenaline.
- Como são as páginas citadas: guias de dicas em lista ("X dicas", "como ficar rico"), de 19 a 24/11, e vídeos com valor no título ("+$180K por hora", "mais de 8 mil fácil"). A página tem também notícias e Shorts.
- Posição do site: **fora do top 10**.
- 3 primeiros: 1º Omelete (19/11), 2º Estadão/TecMundo (23/11), 3º Adrenaline (24/11).

#### carros raros gta 6

- Visão de IA: **sim**. Cita o site: **não**.
- O que diz: "Achados rápidos e sem rastreador" (5 carros com lugar e custo de registro), "Garagens e lista de luxo (Randy)" e "Dicas para registrar ou lucrar" (Moses, revenda dos Emerus).
- Quem cita (9): 6 vídeos do YouTube, IGN Brasil (lista de desejos do Randy), Pizza Fria (iG) e eGamersWorld.
- Como são as páginas citadas: quase tudo vídeo de lista ("+23 supercarros secretos", "10 carros raros grátis cedo"). A IGN é uma lista com a localização de cada carro da lista do Randy; a Pizza Fria, um artigo curto de 3 carros numa garagem (04/12).
- Posição do site: **fora do top 10** (nem o localizador de carros raros nem a categoria de veículos).
- 3 primeiros: 1º YouTube ("20+ Secret, Unique and Legendary Supercars"), 2º Pizza Fria (04/12), 3º Instagram ("7 carros secretos e onde encontrar").

#### easter eggs gta 6

- Visão de IA: **sim**, mas **em inglês**, assim como "as pessoas também perguntam". Cita o site: **não**.
- O que diz: três grupos em lista (mistérios e criptídeos, referências à Rockstar e a jogos, cinema e TV) e um convite para os guias da Red Bull e do Leonida Verse.
- Quem cita (12): Red Bull, Estadão/TecMundo, conquestcapped.com, Polygon, Leonida Verse, GTA Wiki (Fandom) e 6 vídeos do YouTube.
- Como são as páginas citadas: listas longas. A Red Bull abre com um sumário numerado; a conquestcapped abre com uma **tabela de resumo** ("at a glance") e diz ter mais de 60 segredos; o Leonida Verse é uma lista em português que diz a data do lançamento no começo. A Polygon é de 07/12; a conquestcapped, de 03/12.
- Posição do site: **fora do top 10**.
- 3 primeiros: 1º Leonida Verse (lista em português), 2º Red Bull (23/11), 3º Quero Bolsa ("44 mistérios escondidos", 19/11).

#### mapa gta 6

- Visão de IA: **sim**. Cita o site: **não**.
- O que diz: uma frase (Leonida, inspirado na Flórida), "Mapas interativos" (lista de 4: GTABase, IGN Brasil, gta6map.io, Leonida Verse) e "Regiões" (seis áreas, tamanho estimado, clima, mapa físico da edição de colecionador). Termina oferecendo ajuda para filtrar.
- Quem cita (7): IGN Brasil, GTABase, gta6map.io, Adrenaline, Leonida Verse e 2 vídeos do YouTube.
- Como são as páginas citadas: **mapas interativos** com filtros por categoria e contagem de pontos (a GTABase diz o número de locais e categorias no trecho). Quem busca "mapa gta 6" quer o mapa, não um artigo.
- Posição do site: **fora do top 10** (nem `/gta-6/mapa/` nem `/gta-6/guia/mapa/`).
- 3 primeiros: 1º GTABase (mapa interativo, atualizado "há 2 horas"), 2º IGN Brasil (mapa interativo, 20/11), 3º gta6map.io.

#### segredos gta 6

- Visão de IA: **sim** (veio pelo pedido extra). Cita o site: **não**.
- O que diz: "Easter eggs e mistérios no mapa" (6 tópicos), "Detalhes perdíveis e encontros curiosos" e "Mecânicas secretas que salvam gameplay" (empurrar carro, modo foco, furtividade).
- Quem cita (11): Quero Bolsa, Leonida Verse e 9 vídeos do YouTube ("30 segredos e mecânicas", "40+ mecânicas secretas").
- Como são as páginas citadas: listas com número no título ("44 mistérios", "25 detalhes", "30 segredos"). Muitas misturam segredo com dica de mecânica.
- Posição do site: **fora do top 10**.
- 3 primeiros: 1º Quero Bolsa ("44 mistérios", 19/11), 2º Leonida Verse (lista de easter eggs), 3º Flow Games ("25 detalhes insanos", 26/11).
