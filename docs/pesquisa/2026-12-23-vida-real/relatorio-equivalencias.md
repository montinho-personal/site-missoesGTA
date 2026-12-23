# Carro real → nome no GTA 6: relatório da pesquisa (23/12/2026)

Arquivos: `equivalencias.json` (resultado) e, na mesma pasta, as páginas baixadas (`paginas/`, `ch/`, `gb/`) e os scripts que montaram o resultado (`claims.py`, `gbclaims.py`, `monta.py`, `final.py`).

## Resumo

- Marcas com 2 ou mais publicações lidas: **5** (Grotti/Ferrari, Pegassi/Lamborghini, Vapid/Ford, Pfister/Porsche, Übermacht/BMW). Outras 13 marcas só aparecem no GTABase.
- Veículos da lista do site com 2 ou mais publicações lidas que concordam: **54** (52 no modelo, 2 só na marca).
- Desses, só **10** têm duas origens que parecem de fato independentes. Nos outros 44, a segunda publicação repete a ficha do GTABase ou o cita como fonte (ver "A dúvida principal").
- Veículos da lista com uma publicação só: **142**.
- Veículos citados pelas fontes que não estão na lista do site: **23** (8 com 2 ou mais publicações).
- Chamadas pagas ao SerpApi: **0** (as buscas foram feitas com a busca gratuita da sessão).

## A dúvida principal: as fontes não são independentes

Quase tudo o que se publica sobre "carro real" de GTA 6 nas páginas que consegui abrir sai de um lugar só: o campo "Based on (Real Life)" das fichas do GTABase.

- As fichas de veículo do **Critical Hits** (os textos "como encontrar/conseguir o X") reescrevem a ficha do GTABase: trazem os mesmos campos na mesma ordem, falam em "a ficha", "a página" e repetem até termos crus dela (por exemplo "Generica mostly-naked chopper", "Ram 1500 (DT)", "P552").
- A lista do **allthings.how** e o texto de julho do Critical Hits usam as mesmas palavras do GTABase ("First-gen Ford Mustang, lifted").
- O **Game Over Drive** lista as fontes no rodapé; nos textos do Elegy, do Stanier e dos carros raros, o GTABase está entre elas.

Por isso o JSON traz dois números por veículo: `fontes_que_concordam` (publicações diferentes lidas) e `grupos_de_origem_que_concordam` (depois de juntar ao GTABase quem o repete). Pela regra do site (duas fontes independentes), o conjunto seguro é o de `grupos_de_origem_que_concordam >= 2`. Fica com o dono a decisão de aceitar ou não os outros 44.

## Aviso do GTABase sobre cópia

A página de veículos do GTABase diz: "You may browse, quote and link to it, but copying, scraping or republishing all or a substantial part of it is prohibited." Por isso não baixei o banco inteiro: consultei 77 fichas, das marcas prioritárias e dos veículos que outra página já citava, para conferir. Se a ferramenta do site for publicar as equivalências de muitos veículos com base nele, vale pedir autorização ou citar e linkar ficha por ficha.

## Páginas lidas

Abriram e foram lidas (o texto baixado está guardado):

- GTABase: `https://www.gtabase.com/gta-6/vehicles/` e fichas em `/gta-6/vehicles/<nome>` ou `/vehicles/gta-6/<nome>` (o endereço de cada uma está no JSON).
- Critical Hits: 346 páginas de GTA 6 sobre veículos (lista em `paginas/ch-sel.txt`); 165 delas trazem equivalência e estão citadas no JSON. As principais: `https://criticalhits.com.br/dicas/gta-6-todos-os-carros-e-veiculos-confirmados-ate-agora/` (de 01/07/2026, antes do lançamento), `https://criticalhits.com.br/games/os-30-carros-mais-rapidos-de-gta-6-no-ranking-provisorio-de-velocidade/`, `https://criticalhits.com.br/games/os-7-melhores-supercarros-de-gta-6-do-pior-ao-melhor/`, `https://criticalhits.com.br/games/os-7-carros-mais-rapidos-de-gta-6-para-encontrar-primeiro/`, `https://criticalhits.com.br/games/as-5-melhores-motos-de-gta-6-para-fugir-da-policia/`, `https://criticalhits.com.br/dicas/gta-6-como-encontrar-os-carros-de-velozes-e-furiosos/`.
- Game Over Drive: `gta-6-elegy-onde-encontrar`, `gta-6-pfister-growler-onde-encontrar`, `porsche-rosa-gta-6-como-conseguir`, `gta-6-la-perle-bairro-onde-fica`, `gta-6-emperor-sultan-onde-encontrar`, `gta-6-stanier-onde-encontrar`, `gta-6-eclipse-paul-walker`, `gta-6-carros-raros-gratis-localizacao`, `gta-6-fotos-carros-tunados-vice-city-miami`, `gta-6-todos-carros-confirmados`, `gta-6-carros-mais-rapidos-onde-encontrar` (todas em `https://gameoverdrive.com.br/<nome>/`). Outras 7 lidas não trazem equivalência.
- games.gg: `https://games.gg/grand-theft-auto-vi/guides/where-to-find-the-bmw-car-in-gta-6/` (a melhor fonte fora do GTABase: Cypher, '85 Sentinel, Rebla GTS, Apoc, FCR 1000) e `.../grand-theft-auto-6-secret-car-locations-urus-drift-car-zorrusso/`. Lidas sem equivalência: lista de veículos, classes, muscle cars, carros de luxo, carros do Randy, carros raros, locais conhecidos. A do DeLorean só diz que um '85 Blista prateado é "o mais parecido" (é um easter egg, não entrou).
- allthings.how: `https://allthings.how/gta-6-vehicle-list-every-car-bike-and-boat-confirmed-for-leonida/`, `https://allthings.how/gta-6-secret-easter-egg-cars/`, `https://allthings.how/every-gta-6-vehicle-confirmed-and-leaked-so-far-cars-bikes-boats-planes/` (atualizada em 26/06/2026). A do Randy não traz equivalência.
- Video Games Chronicle: `https://www.videogameschronicle.com/guide/gta-6-fastest-car-truffade-thrax-vehicle-location/` ("a comunidade acredita" que o Thrax é o Bugatti Divo).
- KeenGamer: `https://www.keengamer.com/articles/guides/gta-6-15-best-supercars-and-where-to-find-them/` (só marca: Thrax "Bugatti-inspired", Dante's Vitello "Lamborghini-inspired"). A lista completa de carros não traz equivalência.
- Push Square (carros reais em Miami) e a wiki da Dexerto (fichas de veículo): lidas, sem equivalência. As fichas da Dexerto não têm campo de carro real.

Essas páginas do allthings.how, games.gg, VGC, KeenGamer e Push Square foram lidas pela ferramenta WebFetch, que devolve um resumo feito por um modelo pequeno e não o texto bruto; pedi citações literais, mas vale reconferir antes de publicar. GTABase, Critical Hits e Game Over Drive foram baixados e lidos em texto bruto.

## Páginas que não abriram (não contam como fonte)

A rede desta sessão só deixa passar uma lista de sites. Ficaram de fora, bloqueados pela rede: `gamerant.com`, `autos.yahoo.com`, `www.hotcars.com`, `thetab.com`, `www.pakwheels.com`, `www.arabwheels.ae`, `grandepremio.com`, `antihype.com.br`, `autoranking.com.br`, `pizzafria.ig.com.br`, `ovicio.com.br`, `www.rockpapershotgun.com`, `trocadecarro.com.br`. O `autoesporte.globo.com` foi recusado pela própria ferramenta de leitura. Para ler essas páginas, o dono precisa liberar os sites nas configurações de rede do ambiente.

Liberados na rede, mas o site respondeu 403: `alcasthq.com` (as duas páginas, de JDM e de Velozes e Furiosos), `metaforge.app` (as duas), `insider-gaming.com` (as duas). A da `pcgamer.com` sobre o Thrax veio cortada, sem o corpo.

O resumo da busca atribui ao alcasthq.com: Dinka Sugoi = Honda Civic Type R, Dinka '85 Blista = Honda CR-X, Karin '85 Futo = Toyota AE86, e "não há Toyota Supra nem Dinka Jester no jogo". Não li a página, então não contei. Se ela abrir, esses três (hoje com uma fonte só, o GTABase) passam a ter duas.

## Com 2 ou mais origens independentes (10)

| Veículo do site | Carro real | Publicações | Quais |
|---|---|---|---|
| Toros (`toros`) | Lamborghini Urus | 4 | Critical Hits, GTABase, Game Over Drive, games.gg |
| Penumbra (Paul Walker Tribute) (`penumbra-paul-walker-tribute`) | Mitsubishi Eclipse | 4 | Critical Hits, GTABase, Game Over Drive, allthings.how |
| Cypher (`cypher`) | BMW M2 | 3 | Critical Hits, GTABase, games.gg |
| Invetero Coquette (`invetero-coquette`) | Chevrolet Corvette | 3 | Critical Hits, GTABase, Game Over Drive |
| Emperor Sultan (`emperor-sultan`) | Lexus IS | 3 | Critical Hits, GTABase, Game Over Drive |
| Progen Emerus (`progen-emerus`) | McLaren Senna | 3 | Critical Hits, GTABase, Game Over Drive |
| Übermacht Rebla GTS (`ubermacht-rebla-gts`) | BMW X5 | 2 | GTABase, games.gg |
| Pfister Growler (`pfister-growler`) | Porsche 718 Cayman | 2 | GTABase, Game Over Drive |
| Vanessa's Growler (`vanessas-growler`) | Porsche 718 Cayman | 2 | Critical Hits, GTABase, Game Over Drive, allthings.how |
| DriveShaft Gauntlet (`driveshaft-gauntlet`) | Dodge (só a marca) | 3 | Critical Hits, GTABase, allthings.how |

## Com 2 ou mais publicações, mas de origem comum provável (44)

| Veículo do site | Carro real | Publicações | Quais |
|---|---|---|---|
| '67 Vapid Dominator Buggy (`67-vapid-dominator-buggy`) | Ford Mustang (1ª geração) | 3 | Critical Hits, GTABase, allthings.how |
| '70 Vapid Ganado (`70-vapid-ganado`) | Ford Ranchero 1970 | 3 | Critical Hits, GTABase, allthings.how |
| '72 Dinka Enduro (`72-dinka-enduro`) | Honda XL350 / XR500 / série CB | 3 | Critical Hits, GTABase, allthings.how |
| '90 Annis Elegy (`90-annis-elegy`) | Nissan Skyline GT-R | 3 | Critical Hits, GTABase, Game Over Drive |
| Bravado Bison 1800 (`bravado-bison-1800`) | Ram 1500 (DT) | 3 | Critical Hits, GTABase, allthings.how |
| Obey Tailgater S (`obey-tailgater-s`) | Audi RS3 Sedan | 2 | Critical Hits, GTABase |
| Benefactor Schafter V12 (`benefactor-schafter-v12`) | Brabus E V12 | 2 | Critical Hits, GTABase |
| Andrew Node's Thrax (`andrew-nodes-thrax`) | Bugatti Divo | 2 | Critical Hits, GTABase, KeenGamer |
| '85 Albany Emperor (`85-albany-emperor`) | Cadillac (só a marca) | 2 | Critical Hits, GTABase |
| '64 Invetero Coquette (`64-invetero-coquette`) | Chevrolet Corvette C2 | 2 | Critical Hits, GTABase |
| '77 Imponte Phoenix (`77-imponte-phoenix`) | Chevrolet Camaro / Pontiac Firebird | 2 | Critical Hits, GTABase |
| Coquette D10 (`coquette-d10`) | Chevrolet Corvette C8 | 2 | Critical Hits, GTABase |
| PMP 700 (`pmp-700`) | Chrysler 300 (2ª geração) | 2 | GTABase, allthings.how |
| Bravado Banshee (`bravado-banshee`) | Dodge Viper | 2 | Critical Hits, GTABase |
| Gauntlet Hellfire (`gauntlet-hellfire`) | Dodge Challenger SRT Demon 2018 | 2 | Critical Hits, GTABase |
| Nagasaki Carbon RS (`nagasaki-carbon-rs`) | Ducati 1199 | 2 | Critical Hits, GTABase |
| Principe Alvino V1 (`principe-alvino-v1`) | Ducati Panigale V2 | 2 | Critical Hits, GTABase |
| Grotti Itali RSX (`grotti-itali-rsx`) | Ferrari SF90 Stradale | 2 | Critical Hits, GTABase |
| '78 Osprey Journey (`78-osprey-journey`) | Fleetwood Pace Arrow (1979–1981) | 2 | Critical Hits, GTABase |
| '98 Vapid Stanier (`98-vapid-stanier`) | Ford Crown Victoria | 2 | GTABase, Game Over Drive |
| Dominator ASP (`dominator-asp`) | Ford Mustang | 2 | Critical Hits, GTABase |
| Stanier G2 (`stanier-g2`) | Ford Crown Victoria | 2 | GTABase, Game Over Drive |
| Vapid Aleutian (`vapid-aleutian`) | Ford Expedition | 2 | Critical Hits, GTABase |
| Vapid Dominator (`vapid-dominator`) | Ford Mustang | 2 | Critical Hits, GTABase |
| Vapid Speedo (`vapid-speedo`) | Ford E-Series (2008–2014) | 2 | Critical Hits, GTABase |
| Wyman's Dominator Buggy (`wymans-dominator-buggy`) | Ford Mustang (1ª geração) | 2 | Critical Hits, GTABase |
| Western Zombie Bobber (`western-zombie-bobber`) | Harley-Davidson Fat Bob Custom / Iron 883 (bobber) | 2 | Critical Hits, GTABase |
| Zorrusso (`zorrusso`) | Italdesign Zerouno | 2 | Critical Hits, GTABase |
| Maibatsu Manchez (`maibatsu-manchez`) | KTM 500 cc | 2 | Critical Hits, GTABase |
| Charred Toros (`charred-toros`) | Lamborghini Urus | 2 | Critical Hits, GTABase |
| Dante's Vitello (`dantes-vitello`) | Lamborghini Aventador | 2 | Critical Hits, GTABase, KeenGamer |
| Lipgloss Vitello (`lipgloss-vitello`) | Lamborghini Aventador | 2 | Critical Hits, GTABase |
| Pegassi Tempesta (`pegassi-tempesta`) | Lamborghini Huracán / Centenario | 2 | Critical Hits, GTABase |
| Benefactor Dubsta (`benefactor-dubsta`) | Mercedes-Benz Classe G | 2 | Critical Hits, GTABase |
| '95 Annis Hellion (`95-annis-hellion`) | Nissan Patrol | 2 | Critical Hits, GTABase |
| Drifter Elegy (`drifter-elegy`) | Nissan Skyline GT-R | 2 | Critical Hits, GTABase, allthings.how |
| Furia (`furia`) | Pininfarina Battista | 2 | Critical Hits, GTABase |
| '88 Pfister Comet (`88-pfister-comet`) | Porsche 911 Turbo (930) | 2 | Critical Hits, GTABase |
| Astron (`astron`) | Porsche Macan | 2 | Critical Hits, GTABase |
| Class Act Comet (`class-act-comet`) | Porsche 911 Turbo (930) | 2 | Critical Hits, GTABase |
| Pfister Comet S2 (`pfister-comet-s2`) | Porsche 911 Turbo S Cabriolet | 2 | Critical Hits, GTABase |
| Jubilee (`jubilee`) | Rolls-Royce Cullinan | 2 | Critical Hits, GTABase |
| Coil Raiden (`coil-raiden`) | Tesla Model S | 2 | Critical Hits, GTABase |
| Nagasaki Street Blazer (`nagasaki-street-blazer`) | Yamaha YFZ450 | 2 | Critical Hits, GTABase |

## Fora da lista do site, com 2 ou mais publicações

| Nome no jogo | Carro real | Publicações | Divergência |
|---|---|---|---|
| Grotti Cheetah '95 | Ferrari Testarossa / 512 BB | 2 (1 origem) |  |
| Übermacht '85 Sentinel | BMW Série 3 (E30) conversível | 2 (2 origem) |  |
| Vapid Riata '70 | Ford Bronco (1ª geração) | 2 (1 origem) |  |
| Vapid Stanier '55 | Ford Fairlane Club Sedan 1956 | 2 (1 origem) | Critical Hits diz Oldsmobile 88 (1955) |
| Schyster Deviant '72 | AMC Javelin 1972 | 2 (1 origem) |  |
| Sirius Transgressor '67 | Mercury Cougar 1970 | 2 (1 origem) |  |
| Truffade Thrax | Bugatti Divo | 2 (2 origem) |  |
| Declasse Mamba GT | Shelby Daytona Coupe | 2 (1 origem) |  |

## Cobertura das marcas pedidas

- **Ferrari**: Grotti Itali RSX = SF90 Stradale (2 publicações, mesma origem). Dolce Vita RSX, Status RSX e Preziosa Cheetah com uma fonte. O Cheetah '95 (Testarossa) e o Itali GTO (812 Superfast) não estão na lista do site.
- **Lamborghini**: Toros = Urus (4 origens). Tempesta = Huracán/Centenario, Dante's Vitello e Lipgloss Vitello = Aventador (mesma origem). Pegassi Vitello comum: só o Critical Hits; não achei a ficha do GTABase.
- **Porsche**: Growler e Vanessa's Growler = 718 Cayman (2 origens). Comet '88 e Class Act Comet = 911 Turbo (930), Comet S2 = 911 Turbo S Cabriolet, Astron = Macan (mesma origem). Neon só no GTABase.
- **Nissan**: '90 Annis Elegy e Drifter Elegy = Skyline GT-R (o Game Over Drive especifica R32, mas cita o GTABase como fonte). Hellion '95 = Patrol.
- **McLaren**: Progen Emerus = Senna (2 origens). As variantes do Emerus têm uma fonte cada.
- **BMW**: Cypher = M2 e Rebla GTS = X5 (2 origens). Apoc = Série 6 (E64) só no games.gg. O '85 Sentinel = Série 3 E30 conversível tem 2 origens, mas não está na lista do site.
- **Mercedes**: Dubsta = Classe G (mesma origem). Schafter V12 = Brabus E V12. Schutzen e Nightlight Schafter com uma fonte.
- **Audi**: Tailgater S = RS3 Sedan (mesma origem). 8F Drafter = RS5 só no GTABase.
- **Toyota**: nenhuma página lida cita Supra ou Corolla pelo nome. Futo '85 = AE86 (Corolla Levin) e Rebel '84 = Hilux só no GTABase (variantes do Rebel no Critical Hits).
- **Honda**: Enduro '72 = XL350/XR500 (mesma origem). Sugoi = Civic Type R (FK8) e Blista '85 = CRX só no GTABase.
- **Chevrolet**: Coquette = Corvette (2 origens; C7 segundo o GTABase), Coquette D10 = C8, Coquette '64 = C2, Phoenix '77 = Camaro/Pontiac Firebird (mesma origem). Vigero ZX Convertible = Camaro de 6ª geração só no GTABase.
- **Ford**: Dominator = Mustang, Dominator Buggy '67 = Mustang de 1ª geração, Ganado '70 = Ranchero 1970, Stanier = Crown Victoria, Aleutian = Expedition, Speedo = E-Series (mesma origem).
- **Dodge**: Banshee = Viper, Gauntlet Hellfire = Challenger Demon 2018 (mesma origem). DriveShaft Gauntlet: as fontes divergem (Challenger de 1ª geração na ficha; homenagem ao Charger de Dom Toretto nos guias), ficou só a marca.
- **Volkswagen**: nenhuma equivalência de modelo (Fusca, Kombi, Golf) em página lida. Só a linha de marca do GTABase (BF = Volkswagen). Não achei a ficha do BF Greta.
- **Tesla**: Coil Raiden = Model S (mesma origem).
- **Bugatti**: Andrew Node's Thrax = Divo (mesma origem; KeenGamer confirma só a marca). O Thrax comum tem 2 origens (VGC e Critical Hits), mas não está na lista do site.
- **Jeep**: Canis Mesa = Wrangler e Kamacho = conceito Crew Chief 715 só no GTABase (variantes no Critical Hits).
- **Harley-Davidson**: Zombie Bobber = Fat Bob/Iron 883 (mesma origem). Nightblade, Sovereign e Cliffhanger '72 (XR-750) com uma fonte.
- **Motos japonesas**: Street Blazer = Yamaha YFZ450 (é quadriciclo; mesma origem). Sanchez = Yamaha YZ450F/Kawasaki KX450F/Honda CRF450X e variantes com uma fonte. Carbon RS e Alvino V1 são Ducati, Manchez é KTM.

## Outras dúvidas

1. **"Riata" do site**: a ficha do GTABase do Vapid Riata (o moderno) não tem carro real. As fontes que falam em Ford Bronco de 1ª geração tratam do Riata '70 ("Riata Classic"), que não está na lista do site; ficou em `fora_da_lista`. O Survivor Riata (variante do '70) está em `uma_fonte_so`.
2. **Variantes**: o site lista as variantes (Standout) como veículos separados. Só dei equivalência à variante quando uma página fala dela pelo nome. Herdar a do modelo-base é decisão do dono.
3. **Western Sovereign 107**: a ficha achada no GTABase se chama "Western Police Sovereign 107". Conferir se é o mesmo veículo.
4. **Youga**: três variantes saem como Ford Econoline de 2ª geração e a Tropic Dawn como Dodge Ram Van de 2ª geração. Pode ser modelo-base diferente (Youga '74 e Youga XL '79) ou erro da reescrita; não conferi no GTABase.
5. **Stanier '55** (fora da lista): Ford Fairlane Club Sedan 1956 no GTABase e no allthings.how; o texto de julho do Critical Hits diz Oldsmobile 88 de 1955.
6. **Albany Emperor '85**: GTABase diz Cadillac Sedan de Ville/Brougham; o Critical Hits de julho diz Cadillac Fleetwood. Só a marca concorda.
7. **Textos de antes do lançamento**: o Critical Hits de 01/07/2026 e as listas do allthings.how são de antes de novembro e usam nomes que mudaram (por exemplo "Karin Sultan", hoje Emperor Sultan; "Enus Jubilee", hoje Buckingham Jubilee). Usei só onde o nome bate com o do jogo final.
8. **Marcas**: a lista de marcas do GTABase fala das fabricantes "usadas na série GTA", não só do GTA 6.
9. Não li todas as 346 páginas do Critical Hits por inteiro: passei um filtro por palavras ("inspirado", "baseado", nomes de montadoras) e li as frases achadas. Pode haver equivalência escrita de outro jeito que escapou.
