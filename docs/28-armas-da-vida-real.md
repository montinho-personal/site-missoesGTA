# 28. Armas da vida real

Pedido do Montinho em 23/12/2026: "Agora faz o mesmo com as armas da vida real". É a irmã da ferramenta dos carros (docs/27) e usa a mesma tela (`TradutorVidaReal`, `tipo="armas"`).

- **Endereço:** `/gta-6/armas-da-vida-real/`
- **Dados:** `content/vida-real/armas.json`
- **Regra:** `montarLinhasDeArmas`, `fichasDaArma` (`src/lib/vida-real.ts`); textos em `src/lib/vida-real-texto.ts`
- **Testes:** `tests/vida-real-armas.test.ts` e o bloco "Armas da vida real" do `tests/e2e.mjs`
- **Pesquisa:** `docs/pesquisa/2026-12-23-carros-e-armas-da-vida-real.md` (intenção) e `docs/pesquisa/2026-12-23-vida-real/relatorio-equivalencias-armas.md` (fontes lidas)

## Como funciona
- A equivalência é por **modelo base** do jogo ("K17"), não por versão. Cada linha lista as versões que existem no comparador ("EJ's K17", "Caminos Signature K17") e abre a comparação das três primeiras.
- "Onde achar" só aparece quando uma ficha publicada cita uma versão pelo nome inteiro no título ou na recompensa.
- A página escreve "lembra", nunca "é". Quando as fontes não dão a marca (M1911, Desert Eagle, AK-47, AR-15 / M4, Uzi, Saiga-12), a linha mostra só o nome da arma.
- O campo `busca` guarda outros jeitos de procurar a arma de verdade ("colt 1911", "calibre 12"). Serve só à busca e não aparece na tela.

## A regra das fontes
- Só entra o que **duas origens escritas independentes** dizem igual. Vídeo, fórum, rede social e wiki de fãs (Fandom e IMFDB) não contam.
- O campo "Based on" do Beebom repete a GTABase: conta como a mesma origem.
- Origens que serviram: Garand Thumb Blog, Gun Digest, GTABase, Critical Hits, Pizza Fria e National Armory (naguns.com, liberado pelo Montinho em 23/12).
- **National Armory é o blog de uma loja de armas.** A página tem texto próprio, explica cada identificação e traz armas que a GTABase não tem. Por ser página de loja, a fonte aparece **pelo nome, sem link clicável** (`semLink` no dado).
- **Ponto de atenção:** 28 dos 29 modelos da segunda leva têm só o par GTABase + National Armory, e os dois coincidem em detalhes raros (Mini-14 GB-F, Gepard GM6 Lynx). Não achamos sinal de cópia, mas é o par mais fraco. Se aparecer, esses modelos caem. **O Montinho foi avisado desse ponto e decidiu manter os 44 modelos no ar em 23/12/2026 ("Pode manter as 44 armas").**
- Nenhuma dupla de fontes liga fabricante do jogo a marca real (só a National Armory faz isso): `marcas` fica vazio.

## O que está no ar (44 modelos, 148 versões)
- Primeira leva (15): K17 (Glock 17), ES9 (Beretta 92FS), 1922 (M1911), Kalinga .50 (Desert Eagle), H&L .38 (Smith & Wesson Model 10), Morgan (Smith & Wesson Model 29 / 629), Mustang .357 (Colt Python), 556 (AR-15 / M4), KZ-59 (AK-47), VF5 (Heckler & Koch MP5), Vatra (Uzi), PD-90 (FN P90), Moreland 850 (Remington 870), KVGA-12 (Saiga-12), Laird 350 (Remington 700).
- Segunda leva (29), com a National Armory: K17 MCD, ES18 (Beretta 93R), Nipper .38 (Bersa Thunder 380), Akulus (Taurus Raging Hunter), WCR1, DRX, Hind, Heathen, M306 (M14 / M1A), FRA (FN FAL), VF-G1, VF5C, Type 9 (TEC-DC9), Gorse 425, Super400 (Benelli M4), AZ1200, Verro, Comshot 12 (SPAS-12), Longshot, Shortstraw, SM-69, SMS-01, FF-SR, FF-50, Mediator, W-14 (Mini-14), Boomer (M79), GLR40 (Milkor MGL), H-AT (RPG).

## O que ficou de fora
- Com uma origem só: Drifter e Hobo (a National Armory não dá o modelo), W-10, DW-9, DSG, LMG 6, M350 e W-22 (só a National Armory).
- Barrett e minigun: nenhuma fonte.
- **Brasil:** o Akulus lembra o Taurus Raging Hunter (duas fontes). A pistola "Made in Brazil" da arte oficial (Critical Hits e Game Over Drive) seria a Nipper .38, que as fontes de armas ligam à argentina Bersa Thunder 380. A página conta as duas coisas e não afirma que a Nipper é Taurus.
- Sites que não abriram: Ammunition Depot, IMFDB e Hook & Barrel (bloqueio do próprio site).

## No app
Ainda não existe. Sugestão enviada à sessão do app junto com a dos carros: nome real na busca.
