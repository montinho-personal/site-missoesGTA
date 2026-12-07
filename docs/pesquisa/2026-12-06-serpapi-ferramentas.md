# Pesquisa SerpApi: as quatro ferramentas (06/12/2026)

**Como foi feita:** SerpApi, Google Brasil (`gl=br`, `hl=pt-br`), 22 buscas no total (1 de teste + 21 da rodada, com ok do Renato). Nenhum erro de cota. A saída resumida de cada busca (10 primeiros resultados, "as pessoas também perguntam", buscas relacionadas e visão geral de IA) está em `docs/pesquisa/serpapi-2026-12-06/resultados-resumidos.txt`.

**Como chamar o SerpApi neste ambiente:** pelo servidor MCP `https://mcp.serpapi.com/mcp` (ferramenta `search`, com `params` = parâmetros normais do SerpApi). A chave fica como segredo de rede do ambiente para `mcp.serpapi.com`; `serpapi.com` direto não recebe a chave.

**Buscas feitas:**
- Cofres: códigos cofres gta 6 · senha cofre gta 6 · como abrir cofre gta 6 · gta 6 safe codes · cofres gta 6 localização · código porta gta 6
- Dinheiro: como ganhar dinheiro gta 6 · melhor forma de ganhar dinheiro gta 6 · dinheiro rápido gta 6 · dinheiro infinito gta 6 · gta 6 money guide
- Carros raros: carros raros gta 6 · onde encontrar carros raros gta 6 · carros secretos gta 6 · gta 6 rare cars locations · carros exclusivos gta 6 · infernus gta 6 onde encontrar
- Venda: como vender carros gta 6 (teste) · carros que valem mais para vender gta 6 · onde vender carro gta 6 · gta 6 best cars to sell · como registrar carro gta 6

## O que o jogador procura, por ferramenta

### Cofres
- Busca pelo **nome do lugar**: boliche Kingpin, loja de penhores, estaleiro / manutenção de barcos Brooks, Casa Guardia, La Cascara Motel, M7, depósito portuário, "sala do tenente", "oportunidade de roubo".
- "Código porta gta 6" e "códigos gta 6" levam a **cheats**: o Google mistura os dois assuntos (as pessoas também perguntam: "Quais são os códigos para GTA 6?").
- Concorrentes no topo: BattleHub, IGN Brasil, Critical Hits, TechTudo, GTABase (mapa interativo), GamerGeek, Instagram e Reddit.
- **Feito:** exemplos de busca da página trocados para boliche, loja de penhores e estaleiro; sinônimos boatyard, portuário e empeño; pergunta nova "Código de cofre é a mesma coisa que os cheats?". Testes da busca com os termos reais.
- **Lacunas** (sem ficha, então nada foi escrito): "sala do tenente", "loja de penhores Avery", Pelican Valley Outpost, código do Chatfield Storage. Candidatos para a rotina de conteúdo.

### Dinheiro
- Dominam **vídeos** (YouTube) e a intenção **glitch / dinheiro infinito / código de dinheiro**.
- Buscas relacionadas: Apollo Aggregates, Moses, Tyrone, mapa interativo.
- **Feito:** pergunta nova "Existe código ou glitch de dinheiro infinito?", com a resposta do guia `gta6-0019` (falhas relatadas, valores não verificados, podem ser corrigidas). O site não ensina glitch.

### Carros raros
- Palavras do jogador: raros, secretos, exclusivos, únicos, **icônicos**, luxo, escondidos. Em inglês: standout, unique, hidden.
- Buscas relacionadas: localização, "todos os carros", Bravado Banshee, Pegassi Toros, Infernus, "unique vehicles: what to do with them / register".
- **Feito:** sinônimos icônico, escondido e hidden; pergunta nova "Achei um carro raro: vendo ou registro?", que leva à calculadora de venda.

### Venda de carros
- Buscas relacionadas: **receptadores**, Pay 'n' Spray, Randy, Moses, Yasmani, **como registrar carro**, **como tirar rastreador**, "best car to sell to Moses".
- Ninguém no topo tem calculadora: são guias (Eurogamer, Pizza Fria/iG, Menino Neitam, Critical Hits, Viciados, MetaForge) e vídeos.
- **Feito:** perguntas novas "Como registrar um carro no GTA 6?" e "Como saber se o carro tem rastreador?" (do guia `gta6-0017`, conferidas por teste) e "Qual carro vale mais para vender ao Moses?" (calculada do catálogo).

## Cuidado
As visões gerais de IA do Google citam fatos que **não** estão nas nossas fichas (Tairone no Capítulo 3, "280 veículos especiais", "WAiNK mostra o valor antes de vender"). Nada disso entrou no site. Ficam como candidatos para a rotina de conteúdo conferir.
