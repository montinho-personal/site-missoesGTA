# 23. Localizador de dinheiro escondido, o "Faro de Grana" (Missão 05)

**TODAS AS FERRAMENTAS FUTURAS DEVERÃO SER INTEGRADAS SEMANTICAMENTE AOS ARTIGOS RELEVANTES, POSSUIR CTAS ESTRATÉGICOS NO SITE E SER ORGANIZADAS DE MANEIRA INTELIGENTE DENTRO DO APLICATIVO.**

Endereço: `/gta-6/dinheiro-escondido/`. Recortes: `/gta-6/dinheiro-escondido/regiao/<região>/` e `/gta-6/dinheiro-escondido/capitulo-<n>/`. Pesquisa de intenção: `docs/pesquisa/2026-12-06-dinheiro-escondido.md`.

## O que faz
- **Procurar:** busca por lugar, região, esconderijo ou tipo de recompensa (sem acento, com erro de digitação, em português ou inglês). Filtros por região, tipo, repetição, "só lugares para explorar", "só com valor informado" e capítulo. Ordena por valor, por confiança ou por risco.
- **Caça ao tesouro:** o jogador diz a região, o capítulo e o objetivo (o que paga mais, dinheiro na mão, sem risco, mais confirmados). A lista sai com o porquê de cada lugar e com quem ficou de fora e por quê. Não há tempo, distância nem rota: o arquivo não tem esse dado.
- **Meu garimpo:** o que o jogador marcou (quero visitar, achei o lugar, peguei a recompensa, não consegui entrar), o progresso, quanto ainda dá para achar e o progresso por região.
- **Quadro na ficha:** toda ficha que é um achado ganha o quadro "Já passou por aqui?", com os mesmos botões.

## De onde vêm os dados
Tudo sai das fichas publicadas (`getPublishedEntries`), por `montarAchados` em `src/lib/grana.ts`. Não há banco paralelo nem dado digitado à mão.
- Entra a ficha que não é guia, não foi desmentida e cujo campo **Recompensa** fala em dinheiro, cofre, mercadoria para vender ou item valioso. "Sem dinheiro", veículo para entregar e preço de loja ficam de fora.
- O **valor** é o `reward_value` da ficha: o maior valor relatado. Sem valor na ficha, o achado fica com valor desconhecido (nulo), nunca zero.
- **Tipo** (dinheiro, cofre, mercadoria, item valioso) é classificação do site, escrita na página.
- **Risco**, **repetição**, **precisão do lugar** e **capítulo** vêm da ficha. O que ela não diz aparece como "a ficha não diz".
- Hoje: 92 achados, 48 com valor (soma dos tetos: US$ 407.270), 44 sem valor, 9 regiões e 3 capítulos com página própria.

## As contas (`src/lib/grana.ts`, 25 testes em `tests/grana.test.ts`)
- "Quanto ainda dá para achar" soma só valor conhecido; o que não tem valor é contado à parte.
- O que foi coletado sai do pendente, mesmo quando a ficha diz que volta: o site não presume que voltou.
- Cada id conta uma vez só. Cofre marcado como aberto no buscador de cofres e ficha marcada como feita na calculadora já contam como coletados aqui.
- Com capítulo informado, o que só abre depois sai da conta e é avisado.
- Os dez cenários do item 47 da missão estão nos testes, um por um.

## Ligação com as outras ferramentas
- **Cofres (Missão 01):** mesmo id. O cartão com código leva para `#codigos` da ficha ("Achou o cofre? Pegue o código"). Abrir o cofre lá marca a coleta aqui, sem contar duas vezes.
- **Calculadora de dinheiro (Missão 02):** o cartão mostra quanto o achado adianta a meta (projeção, usando `calcularMeta`). Marcar a coleta não mexe no saldo. Só "Lançar no meu controle", com o valor que o jogador digitar, cria a receita `achado:<id>`, uma vez só, e dá para desfazer.
- **Carros raros e venda (Missões 03 e 04):** ficha de veículo mantém o quadro do veículo; o localizador liga para as duas ferramentas na página.
- **Progresso:** `garimpo` em `src/lib/store.ts` (`gs:garimpo`), só no aparelho. `feitos.all()` passou a incluir o que foi coletado aqui.

## Onde aparece
- Central de ferramentas e home (pelo catálogo `src/lib/ferramentas.ts`, id `grana`).
- Fichas que são achado (quadro), páginas de região do mapa (atalho), categorias Lugares secretos e Missões secretas (convite), buscador de cofres, páginas de cofres por região, calculadora de dinheiro, carros raros.
- `sitemap.xml` e `llms.txt`.

### Artigos e páginas integrados
| Endereço | Intenção de quem chega | Integração | Posição | Por quê |
|---|---|---|---|---|
| Fichas com recompensa (92, ex.: `/gta-6/dinheiro/quatro-cavaleiros/`) | Achar aquele lugar | Quadro "Já passou por aqui?" | Depois da ficha da descoberta | A pessoa acabou de ler o lugar; marcar e ver o resto da região é o passo seguinte |
| `/gta-6/mapa/<região>/` | O que tem nesta região | Atalho "Dinheiro escondido em …" | Topo, junto dos outros atalhos | Mesma intenção, recorte por dinheiro |
| `/gta-6/codigos-de-cofres/` | Abrir um cofre | Texto com link | Depois de "cofres sem código" | Quem ainda não achou o cofre precisa do lugar antes do código |
| `/gta-6/codigos-de-cofres/regiao/<região>/` | Cofres da região | Texto com link para a mesma região | Depois da ferramenta | Nem todo dinheiro da região está em cofre |
| `/gta-6/calculadora-de-dinheiro/` | Juntar dinheiro para uma meta | Texto com link | Seção "Quando cada dinheiro abre" | Leva da conta para o lugar |
| `/gta-6/carros-raros/` | Rodar o mapa atrás de carro | Item em "Para ir mais fundo" | Fim da página | Aproveitar a viagem |
| `/gta-6/lugares-secretos/` e `/gta-6/missoes-secretas/` | Explorar | Convite da ferramenta | Depois da lista | Categorias onde mora a maior parte dos achados |
| Guia "Como ganhar dinheiro no começo" | Dinheiro no começo | Citado na página da ferramenta; o guia mantém a calculadora compacta | — | Um convite por artigo: o guia já tem o dele |

## Aplicativo
Situação: **disponível** desde 07/12/2026: o app (versão 2649f37) tem atalho para esta página no menu Mais e na área de dinheiro. O app já marca "feito", soma "no bolso" na Carreira, ordena por valor e tem pino no mapa: é só isso que o site diz dele. A caça ao tesouro e os estados do garimpo no app são proposta à espera do ok do Montinho; nada foi simulado.

## Medição
Eventos `hidden_money_*`, `hidden_reward_*` e `treasure_hunt_started`. Vão só modo, filtro, lugar e id de ficha. O termo da busca passa por `limparTermo`. Nenhum valor digitado sai do aparelho.

## O que ficou de fora, de propósito
- **Mapa:** o site não tem mapa autorizado nem coordenadas conferidas. O recorte é por região, em lista.
- **Tempo, distância e rota:** o arquivo não tem.
- **Prazo de reaparecimento, salvar e recarregar, glitch:** sem fonte, não entra.
- **Tesouros do Kenton, Urca de Cinco Torres, pacotes escondidos:** não temos ficha. Estão como lacuna na pesquisa.
- **Conquistas e pontos:** o site não tem esse sistema; só o progresso.
- **Preço e plano pago:** nada mudou. A ferramenta é gratuita.

## Pendências
1. Conferir e criar as fichas das lacunas da pesquisa.
2. Decidir com o Montinho a integração no aplicativo.
3. Rever a pesquisa no SerpApi quando a rotina mensal rodar.
