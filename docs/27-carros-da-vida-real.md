# 27. Carros da vida real

**TODAS AS FERRAMENTAS FUTURAS DEVERÃO SER INTEGRADAS SEMANTICAMENTE AOS ARTIGOS RELEVANTES, POSSUIR CTAS ESTRATÉGICOS NO SITE E SER ORGANIZADAS DE MANEIRA INTELIGENTE DENTRO DO APLICATIVO.**

Endereço: `/gta-6/carros-da-vida-real/`. Pedido do Montinho em 22/12/2026 ("Pode construir!!!" em 23/12). Pesquisa de intenção: `docs/pesquisa/2026-12-23-carros-e-armas-da-vida-real.md`.

## O que faz
- **Procurar pelo carro de verdade:** o jogador digita a marca ou o modelo ("Ferrari", "Urus", "qual o nome da Lamborghini no GTA 6") e vê o nome no jogo, a classe, as fontes, o link para as notas (comparador) e **onde achar** (fichas do arquivo).
- **Lista por marca de verdade:** uma seção por marca (`#lamborghini`, `#porsche`…), com a marca do jogo que as fontes ligam a ela e os modelos conferidos. Marca sem modelo conferido aparece só com a ligação de marca e as fichas dos carros dessa marca do jogo.
- **Sem chute:** carro que não está na lista recebe "Ainda não temos esse carro conferido em duas fontes".

## A regra das fontes
- A Rockstar nunca diz em que carro se inspirou. Toda equivalência é **semelhança apontada pela imprensa**: a tela escreve "lembra", nunca "é", e diz "não licença oficial".
- Só entra o que **duas fontes escritas de origens independentes** dizem igual. Vídeo, fórum, rede social e wiki de fãs não contam (o teste barra os domínios).
- **Independente de verdade:** na pesquisa de 23/12, a maior parte das páginas repete o campo "Based on (Real Life)" da GTABase (as fichas de veículo do Critical Hits e a lista do allthings.how). Página que repete a GTABase conta como a mesma origem. Por isso, de 54 veículos com duas publicações, só **10** entraram.
- Quando as fontes concordam só na marca, `modeloReal` fica `null`. Quando discordam no modelo, a linha mostra a divergência (DriveShaft Gauntlet: Challenger ou Charger).
- Outros modelos que uma fonte cita vão em `tambem` ("Uma das fontes também cita…").
- Variante não herda a equivalência do modelo base: só entra se uma fonte falar dela pelo nome.

## Dados
- `content/vida-real/veiculos.json`: `marcas` (marca do jogo → marca real) e `modelos` (id de `content/estatisticas/veiculos.json` → marca e modelo reais, fontes, `fichas` conferidas à mão).
- Hoje: 10 modelos (Lamborghini Urus, Mitsubishi Eclipse, BMW M2 e X5, Chevrolet Corvette, Lexus IS, McLaren Senna, Porsche 718 Cayman duas vezes, Dodge) e 5 ligações de marca (Ferrari, Lamborghini, Ford, Porsche, BMW).
- As citações literais das fontes foram conferidas em 23/12/2026.
- **Candidatos guardados, fora do site:** 44 veículos com duas publicações de uma origem só e 142 com uma publicação. Só entram quando aparecer uma segunda origem independente.
- **Sites que a rede da sessão bloqueou** (podem trazer a segunda origem): GameRant, Yahoo Autos, HotCars, The Tab, PakWheels, ArabWheels, Grande Prêmio, Antihype, Autoranking, Autoesporte.
- A GTABase proíbe copiar parte substancial do banco dela. O site cita ficha por ficha, com link, e não republica a lista inteira.

## Código
- Regra: `src/lib/vida-real.ts` (puro) e `src/lib/vida-real-texto.ts` (perguntas e exemplos montados dos dados). Testes: `tests/vida-real.test.ts`.
- Tela: `src/components/ferramentas/vida-real-client.tsx` e `src/app/(site)/[game]/carros-da-vida-real/page.tsx`.
- Catálogo: entrada `vida-real` em `src/lib/ferramentas.ts`. Sitemap e `llms.txt` incluem a página. O comparador e o localizador de carros raros ligam para ela.
- Medição: `real_car_search`, `real_car_search_no_results`, `real_car_result_clicked`. Nada do que a pessoa digita sai do aparelho.

## O que ficou de fora, de propósito
- **Páginas por marca** ("Ferraris do GTA 6"): hoje são âncoras da mesma página. Viram página própria quando houver modelos suficientes por marca.
- **Armas da vida real:** segunda etapa, no mesmo formato.
- **Foto ou logotipo** de marca real ou da Rockstar: nunca.
- **App:** a busca do app ainda não aceita o nome real. Sugestão enviada à sessão do app em 23/12; `noApp` fica "pendente".
