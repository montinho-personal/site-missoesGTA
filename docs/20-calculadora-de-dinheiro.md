# 20. Calculadora de dinheiro (Missão 02)

Feita em 06/12/2026. Endereço: `/gta-6/calculadora-de-dinheiro/`. É a segunda ferramenta do catálogo (`src/lib/ferramentas.ts`) e reaproveita tudo o que a Missão 01 montou (docs/19): catálogo, central, convites nos artigos, medição, progresso guardado no aparelho e o desenho "Arquivo Leonida".

## O que ela faz

| Aba | Pergunta do jogador | O que responde |
|---|---|---|
| Minha meta | "Quanto falta para comprar o que eu quero?" | Falta, porcentagem, tempo de jogo, sessões, saldo depois da próxima sessão, degraus de 25/50/75%. No modo avançado: nome da meta e três cenários |
| Sessão de hoje | "Tenho 30 minutos, quanto dá para tirar?" | Projeção pelo ritmo do jogador e o plano de atividades escolhidas: soma, tempo, se cabe ou não |
| O que rende mais | "O que paga melhor?" | As fichas com valor, filtradas por capítulo, região e o que já foi feito, com o motivo de cada uma e a lista do que ficou de fora |
| Controle | "Para onde foi meu dinheiro?" | Anotação de ganhos e gastos, lucro ou prejuízo, ganho real por hora e as metas salvas (usar, concluir, arquivar, reativar, excluir) |

"Quero comprar algo" é a aba Minha meta com nome (modo avançado). O site não lista preços de itens porque não tem esses preços em ficha verificada.

Modo rápido: quatro campos ("Quanto tem no bolso?", "Qual é a meta do corre?", "Quanto costuma tirar por hora?", "Quanto tempo você tem para jogar?"). O resultado muda enquanto a pessoa digita. Sem cadastro.

## Onde mora cada coisa

| Arquivo | Papel |
|---|---|
| `src/lib/dinheiro.ts` | Motor matemático puro. Toda fórmula está aqui. Não lê tela, relógio nem armazenamento |
| `src/lib/dinheiro-atividades.ts` | Atividades (das fichas), recomendação e soma do plano |
| `src/lib/dinheiro-texto.ts` | Perguntas frequentes, escritas a partir dos dados |
| `src/server/dinheiro.ts` | `getAtividades(game)` |
| `src/components/ferramentas/dinheiro-client.tsx` | `CalculadoraDeDinheiro` (as quatro abas) e `MiniCalculadora` (versão compacta dos artigos) |
| `src/app/(site)/[game]/calculadora-de-dinheiro/page.tsx` | A página |
| `src/lib/store.ts` | `dinheiro` (`gs:dinheiro`) e `feitos` (`gs:feitos`) |
| `tests/dinheiro.test.ts` | 14 testes, com os 7 cenários obrigatórios |

## Fórmulas

- Falta = máximo(0, meta − saldo). Sobra = máximo(0, saldo − meta).
- Progresso = saldo ÷ meta × 100. A barra fica presa entre 0 e 100.
- Lucro líquido = receita − despesas. Lucro por hora = lucro ÷ (minutos ÷ 60).
- Tempo = falta ÷ ganho por hora. Com ganho zero ou negativo não existe prazo: a tela explica.
- Ganho por sessão = ganho por hora × duração (projeção proporcional, e a tela diz isso).
- Sessões = teto(falta ÷ ganho por sessão).
- Repetições = teto(falta ÷ lucro por execução), só para atividade repetível com lucro positivo.
- "Não sei" é `null`, nunca zero. Nenhuma função devolve NaN, Infinity nem número negativo de tempo (há teste que varre as combinações).
- Entrada no padrão brasileiro: `15.000`, `1,5 mi`, `100k`, `250 mil`; tempo `90`, `1h30`, `1,5h`.

## Dados: de onde vêm e o que falta

- As atividades são as fichas publicadas com `reward_value` (55 hoje: 37 de dinheiro, 9 de arma, 8 de veículo, 1 de item; em todas o número é dinheiro). O valor é o **maior relatado**, e a tela sempre escreve "até".
- `repeatable` vira sim, não ou "não informado". Hoje 119 fichas não dizem: a calculadora conta essas uma vez só.
- **Não existe tempo de execução nas fichas**, e a pesquisa (docs/pesquisa) não achou fonte aberta que publique tempo ou dinheiro por hora de forma consistente (os números soltos variam de US$ 5 mil a US$ 60 mil por hora). Por isso a calculadora **não mostra dinheiro por hora por atividade**. O ritmo é o que o jogador informa ou o que sai das anotações dele.
- Cenários: o jogador digita o dia ruim e o dia bom. Nenhum percentual é aplicado por conta do site.
- Sem roteamento: o plano soma, não traça caminho.

## Recomendação

1. Tira: o que abre em capítulo à frente do jogador, o que fica em outra região (se ele escolheu uma), a atividade única já feita e, conforme o objetivo, o que não repete ou o que já foi feito.
2. Ordena pelo valor, e no empate pelo selo mais forte.
3. A primeira recebe "Melhor entre as atividades verificadas", com o motivo. As tiradas ficam numa lista com o porquê.
4. Ficha sem valor não entra (recompensa desconhecida não é zero). Ficha desmentida não entra.

## Integrações

- **Buscador de cofres:** os ids são os mesmos. Cofre marcado como aberto no buscador conta como feito na calculadora (`feitos.all()` junta `gs:feitos` e `gs:cofres`). O cartão do cofre com valor ganhou "Somar à minha meta" (`?somar=<id>`). A calculadora mostra "Tem dinheiro escondido por aí. Confira os cofres disponíveis no seu progresso atual." e, nas atividades com código, "Tem código: ver".
- **Artigos:** um convite de ferramenta por ficha.

| Onde | O que entrou | Por quê |
|---|---|---|
| 55 fichas com valor (menos as que já levam o convite do buscador de cofres) | `MiniCalculadora` com o valor da ficha: "Quanto isso aproxima você da sua meta?" | A ficha fala de uma recompensa em dinheiro |
| Guia `como-ganhar-dinheiro-no-inicio` (gta6-0019) e dica `como-ganhar-dinheiro-rapido` | `MiniCalculadora` sem valor | Intenção "como ganhar dinheiro" |
| Categoria `/gta-6/dinheiro/` | `MiniCalculadora`, ao lado do convite do buscador | Página de entrada do assunto |
| Busca do site | Atalho quando a busca fala de dinheiro, grana, meta, calculadora | Levar direto à ferramenta |
| Central, página inicial, rodapé de ferramentas | Entram sozinhas pelo catálogo | |

- **Aplicativo:** conferido com a sessão do app em 06/12/2026. O app tem "no bolso" na Carreira (soma do valor do que foi marcado como feito) e a lista ordenada por valor. Não tem calculadora, nem campo de tempo, nem "repetível". O convite do app na página só fala do que existe. A categoria "Dinheiro e patrimônio" com a calculadora dentro do app está **registrada como proposta à espera do ok do Montinho**; no catálogo, `noApp: "pendente"`.

## SEO

- Título "Calculadora de dinheiro GTA 6: planeje seus ganhos"; H1 "Calculadora de dinheiro GTA 6: descubra como atingir sua meta."
- O endereço segue o padrão da casa (`/gta-6/<ferramenta>/`), em vez do `/ferramentas/...` sugerido.
- Dados estruturados: trilha, WebApplication e perguntas frequentes.
- Sem canibalizar: "como ganhar dinheiro" continua com o guia e com a categoria; a calculadora mira "calculadora", "planejar", "quanto falta" e liga para eles.
- Nenhuma simulação vira endereço: `?somar=` e `?aba=` têm o canonical da página.
- Palavras-chave: nenhuma teve volume medido. "calculadora de dinheiro gta 6" **não foi validada** em português; "gta 6 money calculator/planner" aparecem só em endereços e resumos. Não apareceu nenhuma calculadora em pt-BR na pesquisa.

## Medição

Só com consentimento. Eventos: `tool_view`, `money_calculator_started`, `money_calculation_completed`, `money_goal_created`, `money_goal_updated`, `money_goal_completed`, `money_session_planned`, `money_session_registered`, `money_activity_compared`, `money_scenario_compared`, `money_recommendation_clicked`, `money_safe_integration_clicked`, `money_history_viewed`, `article_tool_cta_clicked`.

**Nunca vai:** saldo, meta, ganho, nome da meta, anotações. Só o modo, o lugar e o id da ficha. Há teste que procura os valores digitados na medição e falha se achar.

`money_simulation_saved` não foi criado: tudo se salva sozinho no aparelho, então o evento não teria o que medir.

## Testes

- `npm test`: 49 testes (14 da calculadora).
- `tests/e2e.mjs`: 151 verificações (22 novas), com acessibilidade (axe) e tela de 390 px.
- No celular simulado: LCP de 92 ms e CLS 0 no servidor local.
- Capturas em `docs/screenshots/ferramentas/dinheiro-*.png`.

## O que ficou de fora, sem esconder

- Dinheiro por hora por atividade (falta dado de tempo com fonte).
- Preços de itens para "quero comprar" (não há fichas de preço).
- Comparador lado a lado com custo e tempo por atividade: a função `calcularLucro` existe e é testada, mas a tela só a usa no Controle.
- Histórico com data: o motor não lê relógio e as anotações não guardam o dia.
- Sincronização entre aparelhos e com o app (o site não tem conta de leitor).
- Calculadora dentro do app (proposta à espera do ok).

## Conteúdo de leitura (acrescentado em 06/12/2026)

As duas ferramentas ganharam seções de texto abaixo da parte interativa, todas montadas a partir das fichas (`panoramaDoDinheiro` em `src/lib/dinheiro-texto.ts` e `panoramaDosCofres` em `src/lib/cofres-texto.ts`). Nenhum número é digitado à mão: ficha nova ou corrigida muda o texto sozinha.

- Calculadora: os dez maiores valores, dinheiro por região, por capítulo, o que dá para repetir, um exemplo de conta (com números declaradamente inventados) e um glossário.
- Buscador de cofres: o que cada código abre (por tipo de trava), por capítulo, os lugares trancados que mais pagam e os cofres que abrem sem código (só lugares sem spoiler).

Feito sem pesquisa nova: os títulos das seções não foram validados com dados de busca.
