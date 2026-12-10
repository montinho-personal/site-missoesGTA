# Pesquisa: 8 Reels do Instagram enviados pelo dono (08/12/2026)

A chave da Apify estava inválida (401) e não foi trocada, então os vídeos não foram baixados. A apuração usou as legendas (`scripts/conferir-link.py`) e fontes escritas.

Buscas SerpApi: 13 úteis (d1 a d8, e1, e2, f1 a f3) e 5 repetidas por erro de script, que não trouxeram nada novo.

| Reel | Assunto | Situação |
|---|---|---|
| Dgpo2ysRi4t | Grotti Cheetah do 1010 (5 murais, garagem Southside Storage com código 1010) | Novo. Lidos Shacknews, KeenGamer, allthings.how e games.gg. Mandado à sessão do app |
| DgkiuX-vzeK, DglJcjlpAdf | Iate encalhado de Belpoint, cofre 731997, relógio B&G Ark Royal Ashore | Novo. Lido o KeenGamer; GTABase, MetaForge e RareThief só pelo resumo da busca. Mandado à sessão do app |
| DgkfMdzysMU | "Porsche 911 GT3 do autódromo" (Pfister Comet S2, Gellhorn) | Candidato: só vídeos e Reels. Não proposto |
| DgU_viJB6vA | "Ferrari SF90" | Já temos: Grotti Itali RSX (ficha `rsx`) |
| Dgi9q5ROW_Y | Sala secreta do Lake Tallaloko | Já temos: `quatro-cavaleiros` |
| DgFlox4Eda9 | Emerus em Capri | Post de antes do lançamento, com "poderia"; já temos `vespucci-mansao` e `chatfield` |
| DgoT_DcJsOB | — | Legenda ilegível; precisa do vídeo |

## Intenções de busca observadas

- "gta 6 cofre 731997", "belpoint island gta 6 yacht code", "onde vender relógio gta 6".
- "gta 6 1010 snapmatic not showing up", "gta 6 1010 murals how to start", "gta 6 grotti cheetah location".
- "gta 6 ferrari sf90 location" → o jogador procura pelo nome do carro real; a ficha do Itali RSX pode citar "inspirado na SF90", se as fontes sustentarem.

## Reel extra: Dgp6pRrKiT5 (Rota Gamer, Vitello "estilo Tron")

Três buscas na SerpApi: g1 a g3. Com elas, o total do dia chegou a 32.

- O Vitello já tem ficha (`vitello`), que dizia vir de um único artigo. Agora ele tem várias fontes: a villa da Flamingo Parkway, em Waning Sands, aparece em GTA BOOM, GamesRadar, Insider Gaming, IGN, AlcastHQ e timesaver.gg, ligada à lista de pedidos do Randy. Mandei para a sessão do app reforçar o selo.
- A pintura "Cyberlines 10", na oficina Euroform Automotive, só aparece num post do Instagram. Fica como candidato.
- Intenções de busca: "gta 6 cyber lines livery", "pintura gta 6 oficina", "onde pintar o carro gta 6": a pintura feita na oficina sai diferente da feita no Pay 'n' Spray.

## Reels de 08/12, à tarde

- **DgqYOFMSF-6:** a legenda não abre sem login e a Apify recusou a chave (401). O conteúdo ainda é desconhecido; uma busca no SerpApi (h1) não achou o vídeo.
- **DgqcvADzLRT (Zetek):** legenda "missão da cartomante + carro raro". Nenhuma ficha fala de cartomante. Quatro buscas (i1 a i4) acharam três candidatas:
  - a Scarlet Sun, missão Stranger "Aura Reading" em Grayson;
  - a Rita, da 3rd Eye Psychic em Grayson, com leitura às 3h e uma possível sequência que termina atrás de uma cachoeira;
  - a cartomante de Key Lento, perto do Wonder Whale, com conselhos por US$ 1 ou 5 e um cofre que só guarda uma mensagem.
  O carro raro não aparece em nenhuma fonte escrita. Mandado à sessão do app como F7. Total do dia no SerpApi: 37.
- Intenções de busca: "gta 6 cartomante", "gta 6 fortune teller", "gta 6 psychic location", "scarlet sun gta 6".

## 09/12/2026: Gentrificador (share BAZ3H168ZI)

- Legenda (John Garcia): "Jogue uma GARRAFA DE CERVEJA neste trailer no GTA 6 e o Gentrificador vai partir para cima com tudo". Vídeo não transcrito (Apify sem chave).
- "Gentrificador" bate com o **Gentrifier Comet**: carro de destaque da coleção Ultra-Luxe, versão única do Pfister Comet S2. Dá para registrar.
- GTABase: carro de um corretor de imóveis, fora de um motel em Salton. A cena começa jogando o **ovo do ninho da torre de celular** em South Vice-Dale County. Notas: velocidade 7,7; aceleração 8,0; asfalto 7,5; fora de estrada 3,6; resistência 3,0.
- **Divergência:** ovo e torre (GTABase) contra garrafa de cerveja e trailer (Reel). Uma fonte escrita só: candidato. A Dexerto não tem página.
- Mandado ao app como item F7, com as palavras do Montinho. O site espera a ficha.

## 09/12/2026: vídeos transcritos (Apify de volta)

A chave da Apify voltou a valer. Foram baixados 11 Reels (cerca de US$ 0,06). O áudio foi transcrito com faster-whisper (modelo small) e os quadros foram tirados a cada 3 segundos. O vídeo é pista, não fonte: tudo abaixo segue como candidato até haver fonte escrita.

- **BAZ3H168ZI: correção.** O "Gentrificador" é um **lutador de luta livre**, não o carro Gentrifier Comet. A legenda do jogo diz "Eu sou o Gentrificador!".
  - Onde: quintal com ringue destruído e faixa "R.A.M.", a oeste de Remnant, com um trailer verde e branco.
  - Como começa: jogue uma garrafa na porta e bata de novo, e ele sai para a luta.
  - Recompensas: máscara de lutador e a carta "Chico Bonez".
  - A divergência entre ovo e garrafa de antes vinha dessa confusão: a cena da GTABase é outra.
- **DgqcvADzLRT: cartomante em Grayson.**
  - A porta só abre às 3h, e a leitura custa US$ 50 em dinheiro. Atrás da casa há cogumelos.
  - Na casa em frente fica uma picape com uma caveira gigante, boa para as 2 corridas de demolição. Elas dão uma tatuagem de corrida e uma pintura.
  - Bate com a Rita da 3rd Eye Psychic.
- **DgqYOFMSF-6: tática.** Um explosivo escondido faz a polícia esvaziar o complexo de gangue. Cabe ao app decidir se entra, pela regra de não ensinar exploit.
- **DgoT_DcJsOB: três mansões na mesma rua de uma ilha.**
  - Na primeira, um relógio de US$ 1 milhão.
  - Na segunda, um carro estilo Mustang a partir do capítulo 3 e uma carta rara.
  - Na terceira, um cofre com senha 0985, que fica com um guarda.
- **DgkfMdzysMU: Comet S2.** Detalhes do caminho no autódromo de Gellhorn:
  - primeiro as corridas de carro e depois as de SuperMotos;
  - a versão sem teto do carro;
  - vende por US$ 15 mil e o registro custa US$ 31.250.
- **Dgp6pRrKiT5:** pintura Cyber Lines, versões 2 a 9, na Euroform Automotive.
- **DgkiuX-vzeK, DglJcjlpAdf e Dgi9q5ROW_Y:** confirmam o que já temos (731997 e 7304).
- **Sem áudio útil:**
  - Dgpo2ysRi4t, que só tem música;
  - DgFlox4Eda9, de antes do lançamento;
  - DgU_viJB6vA, que a Apify não devolveu.
- Tudo foi mandado à sessão do app. Os ids voltam pela importação.
