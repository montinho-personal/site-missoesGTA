# 21. Localizador de carros raros (Missão 03)

Endereço: `/gta-6/carros-raros/`. Nome para o Google: "Localizador de carros raros do GTA 6". Na fala do site: radar, nave, máquina.

## O que faz
| Modo | Para quê |
|---|---|
| Procurar | Busca por nome, fabricante, cor, apelido, inglês, erro de digitação e aparência. Mostra o que casou. Filtros por região do jogo, tipo, estilo, cor, raridade, fabricante, venda e capítulo |
| Que carro é esse? | O jogador marca o que viu (tipo, jeito, cor, região). Sai da lista só o que a ficha contradiz. Sem IA, sem foto |
| Modo Caçada | Região, objetivo e capítulo. Monta a lista da sessão e explica por que cada um entrou e quem ficou de fora. Não traça rota nem mede distância |
| Minha coleção | Quero encontrar, encontrado, guardado, vendido, perdido. Marcado à mão, só no aparelho |

## De onde vêm os dados
- `src/lib/veiculos-catalogo.ts`: 56 veículos tirados de 52 fichas publicadas (eram 49 de 46 até a Missão 04). Cada um aponta para a ficha de origem.
- Lugar, região, capítulo, requisito, horário, selo e spoiler vêm da ficha na hora (não são copiados).
- Um teste (`tests/veiculos.test.ts`) confere que nome, fabricante, estilo, cor, "único" e valores estão no texto da ficha. Dado sem fonte quebra o teste.
- O que a ficha não diz fica como "a ficha não diz". Desconhecido nunca vira "não" nem zero.
- Nada veio de GTA V nem de GTA Online. Nada foi copiado de banco de dados de terceiros.

## Raridade (editorial, não oficial)
Regra fixa em `raridadeDe`: **Exclusivo** (a ficha diz que é único), **Versão especial**, **Ponto conhecido**, **Raridade não confirmada** (fonte única ou não testada). Sem porcentagem. Preço não entra.

## Dinheiro: o que é o quê
- **Registro** = custo para ficar com o carro. Vira meta na calculadora (`?meta=<valor>&nome=<carro>`).
- **Venda** = valor relatado, tratado como simulação (`?somar=<ficha>`, só quando a ficha tem recompensa em dinheiro).
- **Compra**: nenhuma ficha registra compra de carro; o site não mostra preço de compra.

## Páginas
- Radar: `/gta-6/carros-raros/`.
- Grupos (`/carros-raros/<grupo>/`) e regiões (`/carros-raros/regiao/<regiao>/`): só com 3 veículos ou mais. Menos que isso, não existe página.
- **Não há página nova por veículo.** A ficha em `/gta-6/veiculos/<slug>/` já é a página do veículo; ela ganhou o quadro "Veículo desta ficha" (dados, coleção, atalhos). Assim nada compete com nada no Google.
- Combinação de filtro não vira endereço.

## Onde o radar aparece
| Lugar | O que entrou | Por quê |
|---|---|---|
| Fichas com veículo catalogado (52) | Quadro do veículo | É a página do veículo |
| Fichas de veículo sem registro e guia "Como guardar carros roubados" | Convite com busca | Mesmo assunto |
| Categoria Veículos | Convite com busca | Porta de entrada do tema |
| Regiões do mapa com 3+ veículos | Atalho "Carros raros em …" | Quem está na região |
| Calculadora de dinheiro | Recebe o custo do registro como meta | Planejar o corre |
| Busca do site | Atalho quando a busca fala de carro | Levar direto ao resultado |
| Central de ferramentas, início, sitemap, llms.txt | Entrada do catálogo | Automático |
| Radar → cofres | Links de cofres por região | Aproveitar a viagem |

## Aplicativo
Conferido com a sessão do app em 06/12/2026: o app filtra lista e mapa por "veículo" e marca como feito. Não tem coleção, busca por aparência nem campos de veículo. Link direto já filtrado só existe na lista. O convite do site só promete o que existe. Desde 08/12/2026 o app tem o comparador (`/app/carros/comparar?v=<ids>&o=<objetivo>`). O site liga a ele em cada cartão, no painel da coleção (até quatro carros) e na ficha do veículo, com o objetivo `vender` ou `colecionar`. Os objetivos de desempenho aparecem como indisponíveis no app, então o site não promete "o mais rápido" (`docs/pesquisa/2026-12-08-comparar-carros.md`). A proposta "Carros e veículos" no app teve o **ok do Montinho em 06/12/2026**; a ordem do trabalho é combinada com a sessão do app.

## Medição
Eventos `vehicle_*` (busca, sem resultado, filtro, cartão, lista de desejos, encontrado, coleção, identificador, caçada, meta, aviso, relacionado). Só com consentimento. O termo buscado passa por limpeza; nenhuma descrição livre, foto ou dado pessoal é enviado.

## O que ficou de fora, de propósito
- Fotos dos carros: seriam imagens da Rockstar. Usamos ícone próprio e texto.
- Mapa interativo: o site só tem páginas de região.
- Identificação por imagem: ideia futura, exigiria envio de captura e revisão de privacidade.
- Estatísticas (velocidade etc.), preço de compra, chance de aparecer, limite de garagem: nenhuma ficha sustenta.
- Sincronizar a coleção com o jogo ou com o app.

## Pendências
1. Pesquisa de intenção com o SerpApi (a chave não chega ao ambiente). Resumo atual em `docs/pesquisa/2026-12-06-carros-raros.md`.
2. Catálogo cresce junto com as fichas: veículo novo entra em `veiculos-catalogo.ts` com a ficha de origem.
3. `gta6-maven` ficou fora: o helicóptero não está confirmado.
