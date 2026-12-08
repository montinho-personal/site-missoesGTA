# 22. Calculadora de venda de carros (Missão 04)

Endereço: `/gta-6/calculadora-de-venda-de-carros/`. Título para o Google: "Calculadora de Venda de Carros GTA 6 — Simule Seu Lucro". Aceita `?carro=<id do veículo>` (já abre com o carro e o valor da ficha) e `?modo=reparo|ranking|guardar|onde|negocios`.

## O que faz
| Modo | Para quê |
|---|---|
| Quanto sobra? | Valor da venda menos os gastos. Mostra o que entra no bolso agora, o resultado da operação inteira, margem, retorno, ponto de equilíbrio, lucro por hora e quanto isso cobre da meta |
| Consertar ou vender? | Compara vender do jeito que está com consertar e vender. Mostra a diferença e até quanto o conserto pode custar |
| Qual rende mais? | Ranking só dos veículos com valor de venda nas fichas, e comparação lado a lado de 2 a 4, sem nota única |
| Vender ou guardar? | Põe os dois lados na mesa (dinheiro, raridade, se volta a aparecer, custo do registro). Não decide pelo jogador e não dá preço ao gosto |
| Onde vender? | Só os compradores citados nas fichas, com o que não sabemos de cada um |
| Meus negócios | Lista manual: planejado, em andamento, concluído, cancelado. Planejador de sessão, corrigir, excluir e baixar em CSV |

## De onde vêm os dados
- **Veículos:** o mesmo catálogo do localizador (`src/lib/veiculos-catalogo.ts`). Não existe segundo banco de veículos. Nesta missão o catálogo foi de 49 para 56 veículos (52 fichas), todos tirados de fichas publicadas e conferidos pelo teste do catálogo. 15 têm valor de venda.
- **Compradores:** `src/lib/venda-compradores.ts` (Moses, Randy, Pay 'N' Spray). Cada um aponta as fichas de origem, e um teste confere as palavras nas fichas. Sem coordenada.
- **Mecânicas:** `src/lib/venda-texto.ts` separa o que as fichas dizem do que ninguém confirmou. A página mostra as duas listas.
- **Não existe no arquivo, e por isso não existe na ferramenta:** fórmula de dano ou desvalorização, preço de conserto, limite de vendas por dia, tempo de espera, efeito de modificações, regra de rastreador para venda. Esses campos são do jogador ou aparecem como desconhecidos.
- Nada veio de GTA V nem de GTA Online.

## A conta (`src/lib/venda.ts`, 22 testes em `tests/venda.test.ts`)
- Entra no bolso agora = venda − custos que ainda vão sair.
- Resultado da operação = venda − todos os custos (já pagos + futuros).
- Margem = lucro ÷ venda. Retorno = lucro ÷ custo total (sem custo, não aparece; nunca infinito).
- Lucro por hora = resultado da operação ÷ tempo informado (sem tempo, não aparece).
- Custo em branco não é zero: a conta fica "pela metade" até o jogador preencher ou marcar que não teve custo.
- "Quanto você já gastou nela" já vem marcado como pago: custo passado não muda a decisão de agora.
- Conserto: compensa enquanto custar menos que (venda consertada − venda atual).
- Sessão: só negócios inteiros que cabem no tempo; nada é multiplicado.
- Os 12 cenários da missão estão nos testes com valores sintéticos. Eles não aparecem no site.

## Ligação com a calculadora de dinheiro (Missão 02)
- Reutiliza o campo de dinheiro, a leitura de valores, a meta e o controle. Não há segundo painel financeiro.
- Simular e guardar um negócio **não** mexe no saldo.
- Só o botão "Confirmar a venda" lança no controle: uma receita e, se houver, uma despesa (ids `neg:<id>:r` e `neg:<id>:d`). Repetir não duplica. Corrigir ou excluir tira os lançamentos e devolve o saldo.

## Onde a calculadora aparece
| Lugar | O que entrou | Por quê |
|---|---|---|
| Fichas de veículo com valor de venda | Versão compacta já com o carro (um convite por ficha) e link "Quanto sobra se eu vender?" no quadro do veículo | Quem lê a ficha quer saber se vale vender |
| Fichas de veículo sem valor de venda | Nada | Sem dado, o convite seria promessa vazia |
| Localizador de carros raros | Link em cada cartão com venda, na tabela "mais valem na venda" e nos recortes (inclusive "Para vender") | Achou, agora decide |
| Calculadora de dinheiro | Link na metodologia | Vender carro é um jeito de fechar a meta |
| Busca do site | Atalho para quem digita vender, venda, lucro, sell | Intenção direta |
| Central de ferramentas, sitemap, llms.txt | Entrada automática | Catálogo |
| Categoria Veículos | Não ganhou segundo convite | Já mostra o localizador; duas caixas competiriam |
| Guias de dinheiro | Continuam com a calculadora de dinheiro | Um convite por artigo |

## Aplicativo
Desde 06/12/2026 o app tem "Venda de carros" no menu Mais e na garagem (`/app/carros`), abrindo esta página em aba nova, sem parâmetro (o app não usa os ids do catálogo do site). `noApp: "disponivel"`. O convite também cita o comparador do app (08/12/2026), que põe até quatro carros lado a lado com o objetivo "vender". A conta continua morando só no site.

## Medição
Eventos `vehicle_sale_*`, `vehicle_repair_simulation_completed`, `vehicle_sell_or_keep_compared`, `vehicle_transaction_registered`, `vehicle_locator_clicked`, `money_calculator_clicked`. Só com consentimento. Nenhum valor digitado é enviado: só modo, lugar, id do veículo e sim/não. O teste de ponta a ponta confere.

## O que ficou de fora, de propósito
- Gamificação (conquistas, pontos): o site não tem esse sistema, e a regra é não criar sistema paralelo.
- Preço de conserto, dano, limite diário, espera: sem fonte nas fichas.
- Mapa de compradores e rota: o site não tem mapa interativo, e não há coordenada conferida.
- Nota única no comparador.
- Leitura de conta, save ou localização do jogador.

## Pendências
1. Pesquisa de intenção com o SerpApi (a chave não chega ao ambiente). O que foi lido está em `docs/pesquisa/2026-12-06-venda-de-carros.md`, com fatos candidatos à rotina de conteúdo.
2. Quando as fichas ganharem custo de conserto, limite ou espera confirmados, ligar esses campos na conta.
3. Aplicativo: o atalho já existe; abrir com o carro escolhido dependeria de o app casar os seus veículos com os ids do site.

Capturas: `docs/screenshots/ferramentas/venda-*.png`.
