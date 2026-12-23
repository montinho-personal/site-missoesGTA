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
- Origens que serviram: Garand Thumb Blog, Gun Digest, GTABase, Critical Hits, Pizza Fria.
- **Ponto de atenção:** em 6 modelos (H&L .38, VF5, Vatra, PD-90, KVGA-12, Laird 350) o par é Garand Thumb Blog + GTABase. Não achamos sinal de cópia. Se aparecer, esses caem.
- Nenhuma fonte liga fabricante do jogo a marca real: `marcas` fica vazio.

## O que está no ar (15 modelos, 73 versões)
K17 (Glock 17), ES9 (Beretta 92FS), 1922 (M1911), Kalinga .50 (Desert Eagle), H&L .38 (Smith & Wesson Model 10), Morgan (Smith & Wesson Model 629), Mustang .357 (Colt Python), 556 (AR-15 / M4), KZ-59 (AK-47), VF5 (Heckler & Koch MP5), Vatra (Uzi), PD-90 (FN P90), Moreland 850 (Remington 870), KVGA-12 (Saiga-12), Laird 350 (Remington 700).

## O que ficou de fora
- 32 modelos com uma origem só (quase todos só GTABase): SPAS-12, Benelli M4, FN FAL, TEC-9, M14, RPG-7, lança-granadas e outros. Estão em `candidatos-equivalencias-armas.json`.
- 6 modelos sem fonte nenhuma: W-10, DW-9, DSG, LMG 6, M350, W-22.
- Barrett e minigun: nenhuma fonte.
- **Taurus:** nenhuma fonte escrita confirma. A página conta só o que duas fontes dizem: a pistola da Lucia na arte oficial traz "Made in Brazil" (Critical Hits e Game Over Drive). A Game Over Drive diz que é a Nipper .38 e que não confirmou a gravação dentro do jogo. O Gun Digest, sozinho, diz que a Nipper lembra a Bersa Thunder 380.
- Sites que não abriram: Ammunition Depot e IMFDB (bloqueio do próprio site), naguns.com e hookandbarrel.com (não liberados).

## No app
Ainda não existe. Sugestão enviada à sessão do app junto com a dos carros: nome real na busca.
