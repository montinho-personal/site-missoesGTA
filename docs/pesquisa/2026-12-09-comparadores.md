# Pesquisa: comparar veículos e armas pelas notas (09/12/2026)

Quatro buscas no SerpApi, sem repetir as de `2026-12-08-comparar-carros.md` e `2026-12-08-armas.md`: "comparar armas gta 6" (Brasil), "gta 6 weapon stats comparison" (EUA), "gta 6 vehicle stats speed acceleration" (EUA) e "melhor arma gta 6 dano" (Brasil).

## Como o jogador pergunta
- "melhor arma gta 6", "melhor pistola gta 6", "arma mais forte", "qual o carro mais rápido", "melhor carro gta 6".
- Muita dúvida sobre o que cada nota quer dizer: "gta 6 weapon stats explained", "handling vs accuracy", "car rating meaning".
- Em português, quase só lista de "top 10" e tier list (Pizza Fria, IGN Portugal, egamersworld, solojugadores) e vídeo. Nenhum comparador em português.

## O que os concorrentes têm
- GTABase: comparador de veículos e de armas, em inglês, dois itens por vez, atrás de verificação anti-robô.
- meowdb: lista com notas (420 veículos, 153 com notas; 196 armas, 146 com notas). Fora do alcance da nossa rede.
- Dexerto: wiki com página por item e tier lists (346 veículos e 136 armas com notas).

## Conferência por terceiros (valores que batem com a nossa base)
- Andrew Node's Thrax, velocidade 9,2: Red Bull e Rock Paper Shotgun.
- Hauners H-AT, dano 9,6: ssegold. Hillinger Boomer, dano 9,2: retrobroker.
- Honeycomb, Seaspray e Black Widow Emerus: as notas da "Ficha técnica" das fichas do app (alcasthq, xboxplay, finalboss) batem com as nossas. Um teste automático confere isso.

## O que fizemos
- Coleta das páginas públicas da GTABase e da Dexerto, uma por segundo (`scripts/estatisticas/`), e junção com conferência (`juntar.py`).
- Regra: mesma nota nas duas fontes = "Confere em duas fontes"; uma só = "Uma fonte só"; discordância = "Fontes divergem", com os dois valores na tela. Notas iguais não bastam para casar dois nomes: versão de destaque copia a nota do modelo base.
- Divergências: 7 armas, quase todas rifles de precisão (a GTABase dá precisão e alcance menores e manejo maior). Não sabemos qual está certa. Nenhum veículo diverge.

## Lacunas (candidatos)
- Aviões, barcos e alguns carros base sem as cinco notas nas fontes.
- Notas com melhorias de oficina: ninguém tem com fonte confiável.
- "Precisão x manejo: qual importa mais?" é pergunta frequente, mas a resposta é opinião (Reddit). Fica fora até haver fonte.
