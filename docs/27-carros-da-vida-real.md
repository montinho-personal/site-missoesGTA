# 27. Carros da vida real

**TODAS AS FERRAMENTAS FUTURAS DEVERÃO SER INTEGRADAS SEMANTICAMENTE AOS ARTIGOS RELEVANTES, POSSUIR CTAS ESTRATÉGICOS NO SITE E SER ORGANIZADAS DE MANEIRA INTELIGENTE DENTRO DO APLICATIVO.**

Endereço: `/gta-6/carros-da-vida-real/`. Pedido do Montinho em 22/12/2026 ("Pode construir!!!" em 23/12). Pesquisa de intenção: `docs/pesquisa/2026-12-23-carros-e-armas-da-vida-real.md`.

## O que faz
- **Procurar pelo carro de verdade:** o jogador digita a marca ou o modelo ("Ferrari", "Urus", "qual o nome da Lamborghini no GTA 6") e vê o nome no jogo, a classe, as fontes, o link para as notas (comparador) e **onde achar** (fichas do arquivo).
- **Lista por marca de verdade:** uma seção por marca (`#lamborghini`, `#porsche`…), com a marca do jogo que as fontes ligam a ela e os modelos conferidos. Marca sem modelo conferido aparece só com a ligação de marca e as fichas dos carros dessa marca do jogo.
- **Sem chute:** carro que não está na lista recebe "Ainda não achamos fonte que ligue esse carro ao jogo".

## Carros de filmes, de jogos e de famosos (pedido do Montinho em 23/12)
- Seção `#filmes-e-famosos` na mesma página, e a busca aceita o filme ou o personagem ("velozes e furiosos", "barbie", "toretto").
- Dados em `content/vida-real/famosos.json`: ficha, obra, rótulo e `prova` (palavras que têm de estar no texto da ficha; o teste confere). Quem diz que o carro é homenagem é a **ficha**, com as fontes dela.
- Só aparece ficha publicada com selo confirmado ou provável. A Moto do Franklin está na lista, mas fica escondida enquanto a ficha for "não verificado".
- Hoje: Velozes e Furiosos (Charger e Chevelle do Dom, Eclipse e Skyline do Brian), Barbie, Os Caça-Fantasmas (Ecto-1), Scarface, Christine, Bonnie e Clyde e GTA Vice City (moto do Tommy e Cuban Hermes).
- **Carro do Senna:** nenhuma fonte escrita liga um carro do jogo ao piloto. A página responde isso e aponta o McLaren Senna (Progen Emerus).

## A regra das fontes
- A Rockstar nunca diz em que carro se inspirou. Toda equivalência é **semelhança apontada pela imprensa**: a tela escreve "lembra", nunca "é", e diz "não licença oficial".
- Só vale como conferido o que **duas fontes escritas de origens independentes** dizem igual. Vídeo, fórum, rede social e wiki de fãs não contam (o teste barra os domínios).
- **Independente de verdade:** na pesquisa de 23/12, a maior parte das páginas repete o campo "Based on (Real Life)" da GTABase (as fichas de veículo do Critical Hits e a lista do allthings.how). Página que repete a GTABase conta como a mesma origem. Por isso, de 54 veículos com duas publicações, só **10** entraram.
- Quando as fontes concordam só na marca, `modeloReal` fica `null`. Quando discordam no modelo, a linha mostra a divergência (DriveShaft Gauntlet: Challenger ou Charger).
- Outros modelos que uma fonte cita vão em `tambem` ("Uma das fontes também cita…").
- No tradutor por marca (`veiculos.json`), variante não herda a equivalência do modelo base. Nas fichas herda, porque o quadro fala do modelo (seção 7).

## Dados
- `content/vida-real/veiculos.json`: `marcas` (marca do jogo → marca real) e `modelos` (id de `content/estatisticas/veiculos.json` → marca e modelo reais, fontes, `fichas` conferidas à mão).
- Hoje: 41 modelos e 17 ligações de marca (Ferrari, Lamborghini, Porsche, BMW, Ford, Chevrolet, Dodge, Ram, Mercedes-Benz, Cadillac, Honda, Volkswagen, Nissan, Tesla, McLaren, Bugatti e Jaguar).
- **Primeira rodada (23/12):** 10 modelos. **Segunda rodada (23/12, com os sites liberados pelo Montinho):** mais 31 modelos e 12 marcas, lidos em Autoesporte, ANTI/HYPE, Autoranking, MotorBiscuit (Yahoo Autos), HotCars, PakWheels/ArabWheels, Pizza Fria e O Vício. As frases literais estão em `docs/pesquisa/2026-12-23-vida-real/candidatos-equivalencias-2.json`.
- **Origens que contam como GTABase** (repetem a ficha dela): as fichas de veículo do Critical Hits, allthings.how, Beebom, as listas de carros da The Tab e a tabela de marcas do GameRant. PakWheels e ArabWheels são um grupo só.
- **Ficaram de fora por dúvida:** Pfister Comet S2 (as fontes falam do "Comet S2 Cabrio"), Jubilee (uma lista aponta outro carro), e os nomes ambíguos entre vários veículos (Schafter, Futo '85, Phoenix '77).
- **Sem fonte suficiente ainda:** Toyota Supra e Corolla, Honda Civic, Fusca e Kombi, Harley-Davidson, Ferrari Testarossa (o Cheetah '95 não está no comparador).
- **Candidatos com uma origem só:** 163 veículos guardados; desde 30/12, os modelos usados nas fichas aparecem como "Em verificação" (seção 7).
- O Grande Prêmio respondeu 429 duas vezes e não foi lido. O Rock Paper Shotgun não pôde ser liberado.
- A GTABase proíbe copiar parte substancial do banco dela. O site cita ficha por ficha, com link, e não republica a lista inteira.

## 7. Nome real em todo lugar de carro (pedido do Montinho em 30/12)
Pedido: "Qualquer lugar que fala do carro, precisa falar qual ele representa na vida real. Se tiver outras fontes dizendo que é outra, você cita as duas... e diga que esta sendo verificado". Isto muda a regra: **carro com uma origem só, ou com fontes que discordam, agora aparece, sempre com o selo "Em verificação" e com o nome de quem disse.** Sem nenhuma fonte, a ficha diz que ainda não achamos.
- **Dados:** `content/vida-real/modelos.json`, um registro por MODELO do jogo (as versões especiais herdam o modelo base). `achar` são os nomes que o texto usa; `leituras` é o que cada fonte diz; `ref` aponta para `veiculos.json` quando o modelo já está no tradutor (o dado mora num lugar só). Os 107 modelos cobrem as fichas do site; não é a base da GTABase.
- **Estado** é calculado, nunca digitado: `conferido` (duas origens independentes, uma leitura), `verificando` (uma origem ou fontes que discordam) e `sem-fonte`. Regra em `src/lib/carro-real.ts`, testes em `tests/carro-real.test.ts`.
- **Onde aparece:** quadro "Qual é na vida real?" em toda ficha e artigo que cita carro (`src/components/CarroReal.tsx`), linha nos cartões e nas novidades da home, pergunta frequente da ficha, carros raros, comparador e a lista desta página. O texto das fichas do app não é editado: o carro é achado pelo nome.
- **Busca do site:** nome real ou do jogo põe o carro em primeiro, antes de tudo (`/carros-index.json`). Todas as palavras têm de casar com o mesmo carro, para a busca de "cofre" ou "casa" ficar como estava.
- **Na entrada (30/12, "assim que a pessoa entra no guia deve aparecer também"):** em toda ficha e em todo artigo de Carros e de Armas, o quadro vem logo depois da resposta. Artigo de outro assunto que só cita carro mostra mais abaixo. Página de carro ou arma sem nenhum modelo citado recebe o convite do tradutor.
- **Armas também:** o mesmo quadro, a linha do cartão e a busca usam os 44 modelos de `armas.json` (`montarArmas`). Nome de arma que também é de gente ("Morgan") só vale por inteiro.
- **Ligação com o comparador (30/12):** o quadro da ficha mostra as notas da versão certa, a conferência das fontes e um rival da mesma classe já escolhido (`?c=a,b`); o comparador mostra o carro real de cada item, leva à lista e à ficha de onde achar, e a busca dele aceita o nome real. Regra em `notasDaPagina` e `ligacoesDoComparador`.
- **Notas sempre conferidas:** antes de publicar mudança que mostre notas, e todo mês, rodar `python3 -I scripts/estatisticas/conferir.py veiculos|armas <saida.json>`. Ele relê cada página citada e lista o que mudou.
- **Relógios (30/12):** `content/vida-real/relogios.json` (`montarRelogios`), mesmo quadro, cartão, pergunta e busca. Crowex lembra Rolex, Novak Laurent lembra Patek Philippe, B&G Ark Royal lembra Audemars Piguet. Fontes: The Tab, Man of Many, GIGA, SmartWorld, WatchesOff5th, Beebom. A casa deles é o artigo dos 34 relógios; não há página de lista. "Covgari" só vale como "relógio Covgari", porque também é joalheria.
- **Quanto custa ficar com o prêmio (30/12):** `src/lib/custos.ts`. Carro: registro e venda, lidos das linhas "Ficha técnica" da ficha e do catálogo; uma fonte só ou valores diferentes aparecem com o aviso "Em verificação", e a conta entre vender e ficar só sai quando não há dúvida. Arma: preço de loja da tabela, ou o da versão comum dito como tal. Relógio: não se vende. Valor sem fonte fica dito como falta, nunca estimado.
- **Convites:** "Que carro é esse na vida real?" em Carros, home, página do jogo, carros raros, calculadora de venda e comparador; "Que arma é essa na vida real?" em Armas, armas secretas e comparador de armas.
- **Ficha nova de carro:** se o teste de cobertura falhar, acrescentar o modelo em `modelos.json` com a fonte lida (ou sem leitura, se não houver).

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
