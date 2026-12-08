# 24. Corre Fora do Radar: localizador de missões secretas e eventos

**Endereço:** `/gta-6/missoes-e-eventos/` · **Nome na tela:** Corre Fora do Radar · **Nome funcional:** Localizador de missões secretas e eventos do GTA 6 · **Prateleira:** Missões e progresso.

Antes de mexer, leia `docs/ferramentas-diretrizes.md`. A pesquisa de intenção está em `docs/pesquisa/2026-12-06-missoes-e-eventos.md`.

## O que faz
- **Descobrir:** busca por nome ou por descrição ("cachorro no jet ski"), com filtros de tipo, região, prêmio, repetição, personagem, perdível e situação.
- **Meu próximo corre:** o jogador diz o capítulo, o personagem, a região e o objetivo. A lista sai em três grupos: bate com o progresso, depende de condição, sem requisito registrado. Quem ficou de fora aparece com o motivo.
- **Falhei. E agora?:** escolhe a atividade e o problema. Cada resposta diz se "está na ficha" ou "não sabemos".
- **Meu dossiê:** quero fazer, estou fazendo, concluída, falhei ou sumiu. Progresso do arquivo, não do jogo. "Campanha nova" zera só o dossiê.
- **Dicas em três degraus** em cada cartão: "Só uma dica", "Me mostra mais", "Pode entregar tudo".
- **Guia um passo por vez** no quadro da ficha, com a etapa guardada.

## De onde vêm os dados
Das fichas publicadas (`getPublishedEntries`), montadas por `montarCorres` em `src/lib/corres.ts`. Entra a ficha da categoria "missões secretas" ou com etiqueta de missão, roubo, encontro ou evento; ficha desmentida fica de fora. Hoje são 34 atividades.

- **Tipo** (missão secundária, roubo, evento aleatório, encontro, atividade secreta) é classificação do site, por regra fixa, e a página diz isso.
- **Requisito** sai dos campos capítulo, progresso, personagem, "leve" e condições. Campo vazio vira "desconhecido".
- **Dependências** entre atividades ficam em `DEPENDENCIAS`, cada uma com a frase da ficha que prova. Hoje são quatro: os roubos de joalheria pedem os trabalhos do Yasmani.
- **Não temos** duração, dificuldade, chance de aparecer, prazo de volta nem o que acontece depois de falhar. A tela diz "a ficha não diz".

## O motor de disponibilidade (`src/lib/disponibilidade.ts`)
Módulo puro e reutilizável por qualquer ferramenta. Recebe uma condição e o progresso do jogador e devolve o veredito com o que bate, o que falta e o que só o jogador confere.

- Condições: capítulo mínimo, personagem, atividade concluída, "confira no jogo", desconhecido, e as combinações **todas** (A e B), **alguma** (A ou B) e **não** (não-A).
- Vereditos: sim, não, confira, desconhecido. **Desconhecido nunca vira "atendido" nem "não atendido".**
- Situações: disponível, sob condição, bloqueada, concluída, repetível, talvez perdida, desconhecida.
- `validarDependencias` acusa id que não existe e ciclo. Um teste roda isso no catálogo real.
- O progresso é um objeto (`Progresso`). Duas campanhas são dois objetos: o motor já aceita perfis. A tela ainda guarda um só.

## Ligação com as outras ferramentas
O id é o da ficha, o mesmo em todas.

| Fato | Onde fica | O que muda |
|---|---|---|
| Missão concluída | `gs:dossie` | Conta como "feita" nas outras ferramentas. Não mexe no saldo |
| Lugar achado | `gs:garimpo` (achei) | Nada aqui |
| Recompensa coletada | `gs:garimpo` (coletei) ou cofre aberto | Aparece como concluída aqui, sem segundo registro |
| Dinheiro recebido | lançamento `achado:<id>` em `gs:dinheiro` | Só com o valor digitado e confirmado. Uma vez por ficha. Dá para desfazer |

Desfazer a conclusão tira o lançamento e devolve a recompensa para "achei o lugar". O quadro que lança (`LancarRecebido`) é o mesmo do Faro de Grana.

## Onde aparece (integração com o site)
| Endereço | Intenção | Como a ferramenta entra | Tipo | Posição | Por quê |
|---|---|---|---|---|---|
| `/gta-6/missoes-e-eventos/` | o que fazer fora da história, missões secundárias, eventos | A própria ferramenta | Página | Inteira | Página principal |
| `/gta-6/missoes-e-eventos/<tipo>/` (4) | eventos aleatórios, roubos, encontros, missões secundárias | Ferramenta presa no tipo | Página | Inteira | Busca própria, três ou mais atividades |
| `/gta-6/missoes-e-eventos/regiao/<região>/` | o que fazer em tal região | Ferramenta presa na região | Página | Inteira | Idem |
| As 34 fichas de atividade | como fazer tal missão | Quadro "Dá para fazer agora?" | Ferramenta dentro do artigo | Depois dos dados, antes do passo a passo | Quem lê a ficha quer saber se abre para ele e marcar |
| `/gta-6/missoes-secretas/` | missões secretas gta 6 | Convite | Cartão | Depois da lista | A categoria é dona da busca; a ferramenta ajuda a escolher |
| `/gta-6/perdiveis/` | missões perdíveis | Frase com link para "Meu próximo corre" | Texto | Antes do convite do app | Quem teme perder quer saber o que fazer antes |
| `/gta-6/mapa/<região>/` | segredos da região | Atalho com contagem | Botão | Topo | Mesmo recorte |
| `/gta-6/codigos-de-cofres/` | código do cofre | Frase com link | Texto | Depois da ferramenta | Cofre que faz parte de missão |
| `/gta-6/calculadora-de-dinheiro/` | quanto falta | Frase com link | Texto | Seção de atividades | Saber se a atividade já abriu |
| `/gta-6/dinheiro-escondido/` | dinheiro escondido | Item de lista | Texto | "Para ir mais fundo" | Dinheiro que vem de missão |
| `/gta-6/carros-raros/` | carros raros | Item de lista | Texto | "Para ir mais fundo" | Veículo que vem de missão |
| `/gta-6/ferramentas/`, página inicial | ferramentas | Cartão automático | Cartão | Prateleira "Missões e progresso" | Catálogo |
| `sitemap.xml`, `llms.txt` | buscadores e IAs | Linha própria | — | — | Descoberta |

Ficha que é só lugar com dinheiro continua com o quadro do Faro de Grana. Ficha que é atividade ganha o quadro do corre: um quadro por ficha.

## Spoilers
Atividade com spoiler de história fica coberta no cartão. O nome dela não aparece no seletor do consultor, nas dependências, na lista de quem ficou de fora nem nos dados estruturados. O motivo de um perdível com spoiler fica na ficha.

## SEO
- Título: "O que fazer no GTA 6 fora da história: missões e eventos". Um H1 por página, canonical próprio.
- Não disputa "missões secretas gta 6": essa busca é da categoria.
- Filtro e modo não viram endereço para indexar.
- Recorte só com três ou mais atividades; o resto é 404.

## Aplicativo
Disponível desde 07/12/2026: o app (versão 2649f37) tem atalho para esta página no menu Mais e na lista filtrada em Encontros. Fora o atalho, o app tem pino no mapa, lista e marcar como feito. Motor de disponibilidade, dicas em degraus, "Falhei. E agora?" e dossiê com estados são proposta à espera do ok. O convite do site só fala do que o app já tem.

## Medição
`secret_mission_search`, `secret_mission_search_no_results`, `mission_filter_used`, `mission_availability_checked`, `mission_details_viewed`, `mission_favorited`, `mission_guide_started`, `mission_guide_resumed`, `mission_step_completed`, `mission_marked_completed`, `mission_hint_revealed`, `mission_failure_help_viewed`, `mission_missable_warning_viewed`, `mission_recommendation_clicked`, `mission_identification_started`, `mission_reward_goal_linked`, `mission_report_submitted`. Só com consentimento. Vão modo, filtro, degrau, passo e id de ficha. Valor digitado não sai do aparelho.

## Testes
- `tests/corres.test.ts`: 31 testes (motor com A e B, A ou B, não-A e desconhecido; catálogo; dependências sem ciclo; identidade com cofres e achados; busca; filtros; recortes; progresso; recomendação; dicas; falhas; spoiler; textos).
- `tests/e2e.mjs`: bloco "Corre Fora do Radar" com 53 verificações (páginas, busca, filtros, disponibilidade, dependência, dois personagens, recompensa lançada uma vez, desfazer, dicas, spoiler, consultor, dossiê, guia retomado, medição, largura no celular e acessibilidade).

## O que ficou de fora, de propósito
- **Mapa:** não há mapa do jogo autorizado. A ferramenta usa região e referência escrita.
- **Conquistas e troféus:** o arquivo não tem esse dado.
- **Planejador por tempo e lucro por hora:** nenhuma ficha registra duração.
- **Perfis de campanha na tela:** o motor aceita; a tela guarda um progresso e oferece "campanha nova".
- **Identificar por imagem:** não existe. O "identificador" é a busca por descrição.
- **Chance de evento, prazo de volta, o que acontece ao falhar:** nenhuma fonte registrada. A tela diz que não sabe.
- **Premium:** tudo grátis. Nenhum preço foi alterado.

## Pendências
- Cobertura: 34 atividades contra dezenas ou centenas nos concorrentes. Os candidatos estão na pesquisa.
- Conferir no Search Console, depois de publicar, se a página nova e a categoria não disputam a mesma busca.
- Ok do Montinho para a proposta do aplicativo.
