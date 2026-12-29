# Capas de veículos no site (28/12/2026)

Pedido do Montinho: listar as imagens fracas. Foram olhadas uma a uma as 24 capas de vídeo do canal ligadas a fichas de veículo e as artes `veiculos` e `hero` (as artes estão boas). Nada foi trocado.

## Fracas (10)

| Ficha | Problema |
|---|---|
| `emerus-ocean-beach` | Personagem tapa o carro |
| `rsx` | Escura: quase não se vê o carro |
| `growler-rosa-da-vanessa` | Só a traseira, cortada e sem cor |
| `spiderweb-coquette-casa-da-festa-key-lento-codigo-garagem` | Escura e cortada |
| `emerus-black-widow` | Farol estourado e imagem borrada |
| `mamba-gt-wyman` | Carro pequeno, cortado e na água |
| `hung-carbon-rs` | Moto em silhueta contra o céu |
| `driveshaft-marshall` | Só um pedaço da lateral, com gente na frente |
| `casanova` | Carro pequeno e escuro, gente na frente, metade da capa vazia |
| `crimsonpalms` | Cinco fotos minúsculas, metade da capa vazia |

## Dá para melhorar (5)

`schutzen-catalan` (cabeça na frente), `dante-vitello` (escura), `comet-buttermilk` (carro pequeno), `pixel-elegy` (borrada pelo movimento), `alvino-starfish` (marcas do scanner na tela).

## Boas (7)

`murais-1010`, `picape-palafita-gellhorn`, `status-rsx`, `fr36-gellhorn`, `chameleon-elegy`, `gauntlet-dom`, `ganado-mcclane`. Fora da conta: `key-lento-destaques` (lancha) e `portal-vice-city` (portal).

## Defeito que atinge todas

O site usa a capa `hqdefault` (480 x 360). Num Short, só 202 x 360 pontos dela são a capa de verdade, e o navegador estica. O YouTube oferece a mesma capa em pé, `oardefault`, com 1032 x 1834. Ela existe em 20 das 24; nas outras 4 (`status-rsx`, `casanova`, `comet-buttermilk`, `crimsonpalms`) dá 404 e é preciso manter a atual como reserva. Cuidado: `oardefault` pesa de 150 a 210 KB contra 12 a 16 KB, então medir o peso antes. Arquivos: `src/lib/video-url.ts` (`thumbUrl`), `CartaoDeVideo.tsx`, `PlayerDaCentral.tsx`.

**Corrigido em 29/12/2026** com o ok do Montinho. Medidas nos 56 vídeos do canal: `maxresdefault` em WebP existe nos 56, mostra 405 x 720 pontos da capa e pesa 32 KB (mediana), contra 14 KB da padrão. A `oardefault` falta em 8 e pesa 61 KB mesmo em WebP, por isso ficou de fora.

**29/12/2026:** capas próprias da McLaren Senna e do Porsche rosa no site e no app, aprovadas pelo Montinho. A do `rsx` espera uma imagem boa do carro.
