# 19. Ferramentas e o buscador de códigos de cofres (Missão 01)

Feito em 06/12/2026. Este documento explica o que existe, de onde vêm os dados e o que ficou pendente.

## O que é

- **Buscador de códigos de cofres**: `/gta-6/codigos-de-cofres/`. O jogador digita o lugar, a região ou uma descrição ("cabana do lago", "boliche", "safe code motel") e recebe o código em letra grande, com botão de copiar.
- **Páginas por região**: `/gta-6/codigos-de-cofres/regiao/<região>/`. Só existem para região com 3 lugares ou mais (hoje são 9 regiões; Capri, por exemplo, ainda não tem). As outras dão 404, não página vazia.
- **Central de ferramentas**: `/gta-6/ferramentas/`, organizada por finalidade. Prateleira sem ferramenta não aparece.
- **Quadro de códigos na ficha**: toda ficha com código mostra o código logo abaixo da resposta rápida (âncora `#codigos`). A ficha é o "registro individual" do cofre: não criamos uma segunda página por cofre, para não competir com a ficha no Google.

## De onde vêm os dados (não existe segunda base)

Nada é digitado à mão na ferramenta. `src/lib/cofres.ts` monta tudo a partir das fichas publicadas:

- **Códigos**: linhas `- **CÓDIGO**: o que abre` da seção `## Códigos` da ficha (o mesmo formato do app).
- **Cofres sem código**: frases do passo a passo que dizem como o cofre abre ("arrombe", "não tem código", "Break Open"). Frase que só cita um cofre de passagem fica de fora.
- **Selo, capítulo, região, personagem, data de conferência e versão do jogo**: os da própria ficha.

Corrigir a ficha corrige a ferramenta. Ficha nova com a seção `## Códigos` entra sozinha no buscador, no sitemap e na contagem.

Na migração `047`, cinco fichas do radar ganharam a seção `## Códigos` (Growler rosa da Vanessa, Casa de Empeño, Spiderweb Coquette, Richardson e Donovan Banks). O código já estava escrito no texto de cada uma; só passou para o lugar que a ferramenta lê.

Um teste (`tests/unit.test.ts`) confere que todo código mostrado existe, letra por letra, na ficha de origem.

## Busca

MiniSearch (já usado no site; nenhuma dependência nova, nenhuma IA paga). Suporta palavra parcial, erro de digitação, falta de acento, português e inglês, sinônimos e apelidos (lista em `SINONIMOS`, em `src/lib/cofres.ts`), busca pelo próprio código e por descrição do lugar. O endereço acompanha a busca (`?q=` e `?regiao=`), então dá para mandar um link com a busca pronta, e voltar da ficha traz o jogador para onde estava. Essas variações não são indexadas: o canonical é sempre a página limpa.

## Filtros

Região, o que abre (cofre, porta ou teclado, garagem, computador, outra senha), capítulo em que o jogador está, selo, "só com código" e "esconder os que já abri". Só aparece filtro que tem mais de uma opção nos dados.

## Progresso, favoritos e spoilers

- "Marcar como aberto" e a barra "Você abriu X de Y" ficam no aparelho do jogador (`localStorage`, chave `gs:cofres`). Nada vai para servidor, não há cadastro.
- Favoritos: o mesmo botão de estrela do site.
- Spoilers: o mesmo controle do site. Lugar com spoiler de história fica coberto até o jogador pedir. O filtro de capítulo esconde o que só abre depois.
- Conquistas ("Mestre dos Cofres" etc.): **não feitas**. Ficam para quando houver conta e sincronização.

## "Não funcionou?"

Cada lugar tem o link "Não funcionou? Avise a gente", que abre o formulário de correção já existente (`/enviar-descoberta/?tipo=correcao&assunto=codigo&ref=<ficha>`). O envio cai em `/admin/envios`, com limite de envios e armadilha contra robô. Nenhum relato muda um código sozinho: um editor confere.

## Onde a ferramenta aparece

| Lugar | O que aparece |
|---|---|
| Menu principal e rodapé | "Ferramentas" (e "Códigos de cofres" no rodapé) |
| Página inicial | Seção "Travou num cofre? Resolve em segundos." |
| Busca geral | Atalho "Códigos de cofres" e um card no topo quando a busca fala de cofre, senha ou código |
| Fichas com código | Quadro de códigos no topo, com link para a região ou para a lista toda |
| Fichas que falam de cofre sem ter código | Convite com busca compacta, depois do passo a passo |
| Categorias Dinheiro, Lugares secretos, Armas e itens, Carros | Convite com busca compacta, depois da lista |
| Páginas de região do mapa | Atalho "Códigos de cofres em <região>" |
| sitemap.xml e llms.txt | Central, buscador e regiões com conteúdo |

A regra de quem recebe convite é automática: `falaDeCofre()` (texto e etiquetas da ficha) e `entidades.categorias` do catálogo. Artigo novo que fale de cofre recebe o convite sem ninguém editar nada.

## Catálogo de ferramentas

`src/lib/ferramentas.ts`. Cada ferramenta tem id, nome, finalidade, descrição, rota, ícone, status, palavras-chave, entidades (etiquetas e categorias), disponibilidade no site e no app, acesso (grátis ou premium) e o texto do convite. Ferramenta nova: uma entrada ali, uma página, e ela aparece na central.

Peças reaproveitáveis em `src/components/ferramentas/`: `CartaoFerramenta`, `ConviteFerramenta` (com busca compacta), `CodigoPlaca` (código + copiar), `BotaoAbri` e `CofreFinder`.

## Aplicativo

Conferido com a sessão do app em 06/12/2026 (o que existe em produção):

- A ficha do app mostra os códigos; não tem botão de copiar.
- Existe a tela **Códigos** (`/app/codigos`), com todos os códigos por região.
- Existem "marcar como feito", mapa com pinos e busca. Não existem favoritos.
- Link direto para a ficha: `https://app.missoessecretasgta.com.br/app/s/<id>` (quem não entrou passa pelo acesso e volta para a ficha).

O que o site faz com isso: cada lugar do buscador tem "Abrir no aplicativo" (link direto) e o convite do app só afirma o que existe.

**Pendente no app (proposta à espera do ok do Montinho, não é fase marcada):** copiar o código, buscar dentro da tela Códigos, marcar "aberto" por código e atalhos a partir do mapa e da região. Sincronizar o progresso do site com o do app também não existe.

## Medição (só com consentimento)

| Evento | Quando |
|---|---|
| `tool_view` | abriu a central, o buscador ou uma região (`tool`, `placement`, `region`) |
| `safe_search` / `safe_search_no_results` | parou de digitar (`search_term` limpo e cortado em 40 letras, `results`) |
| `safe_filter_used` | usou um filtro (`filter`, `value`) |
| `safe_result_opened` | abriu a ficha a partir do buscador (`entry_id`, `position`, `searched`) |
| `safe_code_copied` | copiou um código (`entry_id`, `placement`: ferramenta, ferramenta_regiao ou ficha) |
| `safe_marked_completed` | marcou como aberto |
| `safe_related_clicked` | clicou em "o que mais tem escondido" depois de abrir |
| `safe_report_clicked` | clicou em "Não funcionou?" (o envio em si é o `submission_sent` que já existia) |
| `article_tool_cta_clicked` | clicou num convite para a ferramenta (`placement`: home, central, categoria, ficha_apos_passos, ficha_codigos, regiao_do_mapa, busca_global) |
| `cta_click` | convites do app, como no resto do site (`cta_key`: ferramenta_cofres, ferramenta_cofres_link_direto) |
| `favorite_add` / `spoiler_reveal` | os mesmos do site |

Não criamos `safe_code_revealed`: o código não fica escondido atrás de botão. O termo de busca vai sem e-mail e sem número longo.

## Pesquisa de mercado (06/12/2026)

Feita com busca comum na web, sem SerpApi.

- Concorrentes lidos: KeenGamer, games.gg, Dexerto, VGC, IBTimes, gameoverdrive (pt-BR) e criticalhits (pt-BR). Todos são tabela ou texto corrido. **Nenhum tem busca por nome do lugar**, e as contagens divergem entre eles (de 7 a 71).
- Não achamos ferramenta dedicada que desse para abrir e confirmar. Três candidatos (meowdb, libertycity, mapmaster) estavam fora da rede da sessão.
- Os títulos em português usam "**código(s)** do cofre"; "senha" aparece só em subtítulos. Por isso o endereço é `/codigos-de-cofres/` e o título traz "Códigos e senhas".

Validação das palavras-chave (sem volume de busca: não temos ferramenta para isso, e o autocompletar do Google estava bloqueado na rede da sessão):

| Palavra-chave | Nível |
|---|---|
| código do cofre gta 6 | vista em título de resultado |
| como abrir cofre no gta 6 | vista em título de resultado |
| gta 6 safe codes / safe combinations | vista em título de resultado |
| localização dos cofres gta 6 | vista só como variante em título |
| senha do cofre, senhas de cofres, todas as senhas, combinação de cofre, senha da cabana, cofres escondidos, cofres secretos, hidden safes | **não validadas** |

## Velocidade (medida em laboratório, não em celular de verdade)

Celular simulado (Pixel 7, processador 4x mais lento, rede 4G), servidor local:

- Maior elemento pintado (LCP): cerca de 1,0 s (meta: até 2,5 s).
- Deslocamento de layout no carregamento (CLS): 0 (meta: até 0,1).
- Da digitação ao resultado: cerca de 0,4 s nesse aparelho lento.
- HTML da página: cerca de 394 KB antes da compressão (todos os lugares saem prontos do servidor).

INP de campo e medição em iPhone e Android reais **não foram feitos**: precisam de visitas reais (Search Console / CrUX) ou de aparelho na mão.

## Testes

- `npm test`: 35 testes (11 novos da ferramenta).
- `tests/e2e.mjs`: 129 verificações (26 novas): rotas, 404 de região sem conteúdo, H1, canonical, dados estruturados, sitemap, busca com erro e em inglês, sem resultado, filtros combinados, copiar, marcar, progresso guardado, link com busca pronta, largura no celular e acessibilidade (axe, WCAG 2 A e AA).

## Limitações conhecidas

1. Sem imagens de referência dos lugares: o site não usa imagens da Rockstar e ainda não tem capturas próprias.
2. Sem botão "ver no mapa": o site não tem mapa interativo (o app tem). O lugar leva à ficha e ao app.
3. Os códigos são relatos de fontes cruzadas, não teste nosso: o selo de cada lugar diz o quanto confiar.
4. Códigos que mudam de jogo para jogo (joalherias no roubo livre) aparecem com o aviso da própria ficha.
5. Conquistas e sincronização entre aparelhos não existem.
