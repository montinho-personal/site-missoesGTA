# Armas reais → nome no GTA 6: relatório da pesquisa (23/12/2026)

Arquivo de dados: `equivalencias-armas.json` (gerado por `scripts/monta.py`, que confere cada frase "diz" contra o texto baixado; todas bateram). Textos lidos em `../vidareal/paginas/arma-*.txt`.

## Resultado
- 173 armas do site agrupadas em 53 modelos base.
- **15 modelos com 2+ grupos independentes** (73 itens do site): K17, ES9, 1922, Kalinga .50, H&L .38, Morgan, Mustang .357, 556, KZ-59, VF5, Vatra, PD-90, Moreland 850, KVGA-12, Laird 350.
- 32 modelos com uma origem só (81 itens), quase todos só GTABase.
- 6 modelos sem nenhuma fonte (19 itens): W-10, DW-9, DSG, LMG 6, M350, W-22.
- **Fabricantes: 0.** Nenhuma fonte escreve "fabricante X do jogo = marca real Y". Não inferi.

## O que cada fonte rendeu
| Fonte | Abriu? | Rendeu |
|---|---|---|
| Gun Digest (18/11, véspera do lançamento) | sim | 7 pares com nome do jogo (ES9, Nipper, K17, Morgan, Mustang, "Duke Carbine", Moreland). Outras 12 armas vêm só com o nome real, sem nome do jogo: não contei |
| Garand Thumb Blog (30/11) | sim | 16 pares com nome do jogo. É a origem que mais fecha pares |
| GTABase | sim | Campo "Based on (Real Life)" em 34 fichas base + 3 fichas de variante (The Silver 1922, Sand Storm ES9, Little Cuba Hind). Fichas base de 1922, 556, K17, ES9, VF5, Moreland, Drifter, Nipper, Mustang, Morgan, W-10, DW-9 etc. não existem no índice; LMG 6 e H-AT não têm o campo |
| Critical Hits | sim | Matéria de 01/07 (pré-lançamento): ES9, K17, Mustang, Morgan. Listas pós-lançamento: 1922 (M1911), 556 (M4), VF5C (MP5). 17 guias de armas únicas: nada |
| Pizza Fria | sim | Kalinga (Desert Eagle) e KZ-59 (AK-47) |
| Beebom | sim | "Best weapons" tem campo "Based on" que repete a GTABase palavra por palavra em 6 casos: contei tudo como grupo GTABase. Guia da KZ-59 dourada chama de AK-47 em texto próprio |
| Game Over Drive | sim | Só o assunto Brasil (Nipper .38 "Made in Brazil") |
| Dexerto wiki | sim | As fichas não dizem arma real. Nada |
| PC Gamer, O Vício, ANTI/HYPE | sim | Nada sobre arma real |
| Ammunition Depot, IMFDB | **não** (Cloudflare 403) | Não insisti. Da IMFDB só há trechos de resultado de busca, anotados no campo "imfdb" como não conferidos |
| KeenGamer, games.gg, VGC, allthings.how, insider-gaming | **não** (403) | — |
| naguns.com, hookandbarrel.com, rockpapershotgun, tecmundo/estadão, tekimobile | host bloqueado | naguns tem uma lista completa "Guns of GTA 6" que seria uma boa terceira origem |
| GameRant, HotCars, Pushsquare, Shacknews | busca do site não devolveu matéria | — |

Buscas pagas usadas: 4 (o limite).

## Cobertura das armas mais procuradas
| Arma real | No GTA 6 | Situação |
|---|---|---|
| AK-47 | Kozlov KZ-59 (7 itens) | 4 grupos. Dois dizem AKM, dois dizem AK-47 |
| AR-15 / M4 | Duke 556 (9 itens) | 4 grupos |
| Glock | Klose K17 (7 itens) = Glock 17 | 3 grupos. K17 MCD (automática): só GTABase |
| Desert Eagle | Fairview Kalinga .50 (4 itens) | 3 grupos; GTABase diz "híbrido FK BRNO / Desert Eagle" |
| Colt 1911 | Duke 1922 (10 itens) = M1911 | 3 grupos. Nenhum escreve "Colt" |
| Uzi | BZI Vatra (5 itens) | 2 grupos |
| MP5 | Vom Feuer VF5 (4 itens) | 2 grupos, o segundo é Beebom/GTABase. VF5C: Critical Hits diz MP5, GTABase diz Century Arms AP5-M (ficou fora) |
| Beretta 92 | Girardi ES9 (4 itens) | 4 grupos |
| Revólver .38 | Hawk & Little .38 = S&W Model 10 (6 itens) | 2 grupos. WCR1 = S&W 642: só GTABase |
| Revólver .357 | Duke Mustang .357 = Colt Python (3 itens) | 3 grupos |
| Revólver .44 | H&L Morgan = S&W 29/629 | 3 grupos. Akulus = Taurus Raging Hunter: só GTABase |
| Escopeta cal. 12 | Moreland 850 = Remington 870 (4 itens); KVGA-12 = Saiga-12 (2 itens) | 2 grupos cada. SPAS-12, Benelli M4, Beretta: só GTABase |
| Sniper Remington 700 | Laird 350 (6 itens) | 2 grupos. SM-69 (700PSS), SMS-01 (700 AICS), FF-SR (Remington MSR): só GTABase |
| Barrett | **não há fonte**. O .50 do jogo (FF-50) é dado como Gepard GM6 Lynx, só pela GTABase | fora |
| RPG | Hauners H-AT = RPG-7 | só Beebom; fora |
| Minigun | nenhuma fonte fala; não há minigun na lista do site | fora |
| Taurus | ver abaixo | fora como equivalência |

## Brasil
- Critical Hits (18/06) e Game Over Drive (18/11) dizem, de forma independente, que a pistola da Lucia na arte oficial tem gravado "Made in Brazil". A Game Over Drive diz que é a Nipper .38, que a Taurus é "a inspiração mais citada pelos fãs", que a Rockstar não comentou e que **não confirmou a gravação dentro do jogo**.
- Nenhuma fonte escrita lida diz que a Nipper .38 é uma Taurus. O Gun Digest diz Bersa Thunder 380 (marca argentina), e é a única origem.
- Revólver: a única ligação escrita com Taurus é Scorpio Akulus = Taurus Raging Hunter (GTABase, repetida pelo Beebom). Revólver com "Made in Brazil" só aparece em título de Reddit/Instagram, que não contam.
- Dá para publicar: "a pistola da capa traz 'Made in Brazil'". Não dá para publicar: "é uma Taurus".

## Dúvidas
1. **Garand Thumb** aparece em todos os 15 modelos (em 9 deles há pelo menos mais duas origens). É um blog pessoal; o texto é próprio, mas em 6 modelos (H&L .38, VF5, Vatra, PD-90, KVGA-12, Laird 350) o par é só ele + GTABase. Se o blog tiver se apoiado na GTABase, esses 6 caem para uma origem. Não achei sinal de cópia (ele diz "Glock 17 and SIG P320" e "Modern Bullpup Rifle" onde a GTABase diz outra coisa).
2. **VF5 = MP5**: a segunda origem é o Beebom, não a GTABase lida direto.
3. **556**: o Gun Digest usa o nome pré-lançamento "Duke Carbine".
4. Gun Digest e a matéria de julho da Critical Hits são de antes do lançamento (trailers).
5. Marca real: em 1922, Kalinga, KVGA-12 e 556 as fontes dão o modelo, não o fabricante: deixei `marca_real` nulo.
6. O tsv do site tem `ride-free-h-and-l-38` como "Pistola" e `mossy-mediator` com fabricante Wortham; os links da GTABase para as 1922 usam "1992" no endereço.

## Segunda leva (23/12, depois da liberação de naguns.com e hookandbarrel.com)
- **National Armory (naguns.com)** abriu: lista completa "Guns of GTA 6", com tabela e um parágrafo por arma. Confirmou os 15 modelos da primeira leva e deu a segunda origem a mais 29.
- **Hook & Barrel** recusou a leitura (403 do próprio site).
- Ficaram com uma origem só: Drifter, Hobo, W-10, DW-9, DSG, LMG 6, M350, W-22 e a tabela de fabricantes (Klose = Glock etc.), que só a National Armory traz.
- Dúvida registrada: a National Armory coincide com a GTABase em detalhes raros. Ver docs/28.
