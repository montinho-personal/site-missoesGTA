# Carros e armas do GTA 6 na vida real: pesquisa-piloto (23/12/2026)

Pedido do Montinho em 22/12: estudar os nomes dos carros e das armas do jogo e o que eles representam na vida real, e o que dá para construir com isso no site e no app. Ele aprovou a pesquisa ("Pode fazer"). Foram 8 buscas no SerpApi (Google, Brasil, português). O resumo de cada uma está em `docs/pesquisa/2026-12-23-vida-real/`.

## O que o site já tem

- 412 veículos e 173 armas com ficha técnica (`content/estatisticas/`), nas ferramentas de comparar.
- Só 9 carros do catálogo dizem com qual carro real se parecem (campo `lembra` em `src/lib/veiculos-catalogo.ts`). Nenhuma arma diz.
- Apelidos da busca que já usam o nome real: Ferrari, Porsche, Skyline, Lamborghini (nas fichas do app).

## O que as buscas mostraram

| Busca | Visão de IA | Nosso site | Quem aparece | O que o jogador pergunta |
|---|---|---|---|---|
| carros do gta 6 na vida real | sim | não | Autoesporte, Grande Prêmio, Antihype, Autoranking, Instagram, Reddit | "Quais carros reais estão presentes no GTA 6?", "Tem Corolla no GTA 6?", "Ferrari GTA 6", "Civic GTA 6", "Carro do Brian GTA 6" |
| ferrari no gta 6 | sim | não | Shorts, reels, Pizza Fria ("Ferrari rosa secreta") | "A Ferrari está presente no GTA?", "Vai ter Porsche no GTA 6?" |
| gta 6 cars real life counterparts list | sim | não | Reddit ("every single car"), Yahoo Autos (42 carros), HotCars, GameRant (marcas), The Tab | "GTA 6 car brands vs real life" |
| qual o nome do skyline no gta 6 | sim | não | reels, Shorts, Pizza Fria | "Qual o nome do Skyline no GTA?", "Tem Skyline no GTA 6?", "Skyline GTA 6 localização" |
| armas do gta 6 na vida real | sim | não | GTABase, IMFDB, Reddit e Shorts ("arma brasileira no GTA 6") | "Quais armas tem no GTA 6?", "Como é a Vandal na vida real?" |
| gta 6 weapons real life counterparts | sim | não | IMFDB, Gun Digest, Ammunition Depot, Garand Thumb, Fandom | "GTA 6 Pistols real life" |
| lamborghini gta 6 nome | sim | não | Shorts, reels, Pizza Fria, O Vício | "Qual o nome da Lamborghini no GTA?", "Lamborghini Urus GTA 6 localização", "Pegassi Toros GTA 6" |
| ak 47 gta 6 | sim | não | Shorts e guias da AK-47 dourada | "GTA 6 Golden AK47 location" |

## Leitura

1. **A procura existe e é em português.** O jogador pergunta pelo nome real ("Qual o nome da Lamborghini no GTA?", "Tem Corolla no GTA 6?", "Tem Skyline no GTA 6?"). As 8 buscas têm visão de IA, e o site não aparece em nenhuma.
2. **Nos carros, quem responde em português são sites de carro** (Autoesporte, Grande Prêmio, Autoranking), com listas curtas, de 5 a 15 modelos. Ninguém em português tem a lista completa nem junta a equivalência com "onde achar". Esse é o espaço do site: nome real, nome no jogo, ficha técnica e lugar.
3. **A busca pelo nome real quase sempre quer o lugar.** "Ferrari", "Lamborghini", "Skyline" e "AK-47" trazem guias de onde pegar. O tradutor precisa levar à ficha do lugar, e não só dizer o nome.
4. **Nas armas a procura é menor** e as fontes são em inglês (IMFDB, Gun Digest). Há um gancho brasileiro: a arma "feita no Brasil" do jogo, que rendeu Shorts e Reddit.
5. **Fontes para as equivalências:** carros — GameRant (marcas), Yahoo Autos (42 modelos), HotCars, Autoesporte, Grande Prêmio; armas — IMFDB, Gun Digest, Ammunition Depot. A regra do site continua: duas fontes que concordam, e o texto diz "lembra", nunca "é".

## Proposta (espera o "pode" do Montinho)

1. **Tradutor "carro real → nome no GTA 6"** no site: busca por marca ou modelo real, com o nome no jogo, a ficha técnica e o link para onde achar. Começa pelos carros que já têm ficha de lugar e pelos mais procurados.
2. **Páginas por marca real** ("Ferraris do GTA 6", "Lamborghinis do GTA 6", "Porsches do GTA 6", "Skyline no GTA 6"), geradas dos mesmos dados.
3. **Armas depois,** no mesmo formato e menor, abrindo pela arma brasileira e pelas mais procuradas.
4. **App:** sugerir à sessão do app o nome real como apelido de busca e uma linha "lembra um…" na ficha.

Sem foto nem logotipo de marca real ou da Rockstar.
