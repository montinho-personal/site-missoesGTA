# 25. Localizador de armas secretas, o "Arsenal Escondido"

**TODAS AS FERRAMENTAS FUTURAS DEVERÃO SER INTEGRADAS SEMANTICAMENTE AOS ARTIGOS RELEVANTES, POSSUIR CTAS ESTRATÉGICOS NO SITE E SER ORGANIZADAS DE MANEIRA INTELIGENTE DENTRO DO APLICATIVO.**

Endereço: `/gta-6/armas-secretas/`. Recortes: `/gta-6/armas-secretas/<tipo>/` (pistolas, submetralhadoras, fuzis, rifles, escopetas, explosivos, armas-brancas), `/gta-6/armas-secretas/capitulo-1/` e `/gta-6/armas-secretas/regiao/<região>/`. Pesquisa de intenção: `docs/pesquisa/2026-12-08-armas.md`.

## O que faz
- **Procurar:** busca por tipo, lugar, região ou apelido (sem acento, com erro de digitação, em português ou inglês; "lendária" vale como "única"). Filtros por região, tipo, "a ficha chama de única", "com silenciador", "dá para perder" e capítulo.
- **Situação no seu capítulo:** com o capítulo escolhido, cada cartão diz se está disponível, sob condição, bloqueada ou se pode ter fechado. Quem decide é o motor de disponibilidade (`src/lib/disponibilidade.ts`), com o requisito montado por `requisitoDaFicha` (o mesmo do localizador de missões).
- **Meu arsenal:** o que o jogador marcou ("quero pegar", "já peguei"), quanto falta, quantas perdíveis ainda faltam e o progresso por tipo.
- **Quadro na ficha:** a ficha com arma que não tem outro quadro de ferramenta ganha "Arma desta ficha", com os mesmos botões. A ficha que já tem quadro (veículo, corre ou achado) ganha o convite da ferramenta no fim, quando não tem outro convite (um por ficha).

## De onde vêm os dados
Tudo sai das fichas publicadas, por `montarArsenal` em `src/lib/armas.ts`. Não há banco paralelo nem dado digitado à mão.
- Entra a ficha que não é guia, não foi desmentida e cujo campo **Recompensa** fala em arma (ou que tem a etiqueta "arma"). Relógio ou carta sozinhos não entram: já estão no Faro de Grana.
- O **tipo** (pistola ou revólver, submetralhadora, fuzil, rifle, escopeta, lançador ou explosivo, arma branca, outra) é classificação do site, por regra fixa de palavras, escrita na página. Um lugar pode ter mais de um tipo.
- **Única**, **com silenciador** e **dourada** só aparecem quando a recompensa escreve isso. Quando não escreve, o site não diz que não é.
- **Perdível**, **capítulo**, **região**, **precisão do lugar** e **selo** vêm da ficha. O que ela não diz aparece como "a ficha não diz".
- Quando a própria ficha põe parte da lista em dúvida ("segundo uma fonte", "provavelmente"), o cartão avisa.
- O nome do modelo não é extraído: a tela mostra a recompensa com as palavras da ficha.
- Hoje (base local): 68 lugares, 32 com arma única, 9 com silenciador, 1 perdível, 10 regiões, 26 no Capítulo 1.

## O que ficou de fora, de propósito
- **Dano, estatística e "melhor arma":** o arquivo não tem. A pesquisa mostra essa intenção (tier lists), mas ranking sem dado seria chute. A pergunta frequente explica isso.
- **Número total de armas do jogo:** as fontes divergem (102 a 127). Só dizemos quantas o arquivo tem.
- **Mapa:** o site não tem mapa autorizado. O recorte é por região, em lista.
- **Glitch, duplicar arma, recuperar arma perdida:** sem fonte, não entra.

## As contas (`src/lib/armas.ts`, 17 testes em `tests/armas.test.ts`)
- Cada id conta uma vez, mesmo repetido.
- A ordem é fixa e não é ranking de qualidade: perdível primeiro, depois a mais confirmada, o capítulo mais cedo e o nome.
- Capítulo 0 (a ficha não diz) nunca é escondido pelo filtro de capítulo e nunca vira "disponível" garantido.
- Os testes conferem que cada tipo, "única", "silenciador" e "dourada" aparecem no texto da ficha.

## Ligação com as outras ferramentas
- **Dinheiro escondido (Missão 05):** mesmo id. O cartão leva para o quadro do achado na ficha ("Tem dinheiro também"). Marcar a arma não marca a recompensa: são fatos separados (diretriz 17).
- **Cofres (Missão 01):** cartão com código leva para `#codigos` da ficha.
- **Carros raros (Missão 03):** cartão com veículo catalogado leva para o localizador de carros.
- **Missões e eventos (Missão 06):** mesmo motor de disponibilidade e o mesmo leitor de requisito.
- **Progresso:** `arsenal` em `src/lib/store.ts` (`gs:arsenal`), só no aparelho. O capítulo é o mesmo `gs:capitulo` das outras ferramentas.

## Onde aparece
- Central de ferramentas e home (catálogo `src/lib/ferramentas.ts`, id `armas`, prateleira "Armas e equipamentos").
- Categoria Armas e itens (convite), páginas de região do mapa (atalho), fichas com arma (quadro ou convite), página de perdíveis, localizador de dinheiro escondido e de missões ("Para ir mais fundo").
- `sitemap.xml` e `llms.txt`.

### Artigos e páginas integrados
| Endereço | Intenção de quem chega | Integração | Posição | Por quê |
|---|---|---|---|---|
| Fichas só de arma (ex.: `/gta-6/armas-e-itens/dino-golf/`) | Achar aquela arma | Quadro "Arma desta ficha" | Depois da ficha da descoberta | Marcar e ver as outras da região é o passo seguinte |
| Fichas com arma e outro quadro (ex.: `/gta-6/dinheiro/sunrise/`) | Achar o lugar | Convite da ferramenta, se a ficha não tem outro | Depois do passo a passo | Um convite por ficha |
| `/gta-6/armas-e-itens/` | Ver armas e itens | Convite da ferramenta | Depois da lista | Mesma intenção, com busca e filtro |
| `/gta-6/mapa/<região>/` | O que tem nesta região | Atalho "Armas secretas em …" | Topo, junto dos outros atalhos | Recorte por arma |
| `/gta-6/perdiveis/` | Não perder nada | Texto com link | Fim da página | As armas que somem |
| `/gta-6/dinheiro-escondido/` e `/gta-6/missoes-e-eventos/` | Explorar | Item em "Para ir mais fundo" | Fim da página | Muito esconderijo tem arma também |

## Aplicativo
Situação: **pendente**. O app tem pino no mapa e "feito" em cada ficha, e o convite só fala disso. Arsenal, filtro por tipo de arma e "dá para perder" dentro do app são proposta à espera do ok do Montinho; nada foi simulado.

## Medição
Eventos `weapon_*` (busca, filtro, cartão aberto, quero pegar, peguei, desfeito, arsenal aberto, aviso de erro). Vão só modo, filtro, lugar e id de ficha. O termo da busca passa por `limparTermo`.

## Pendências
1. Conferir e criar as fichas das lacunas da pesquisa (armas brancas, armas que os concorrentes listam e o arquivo não tem).
2. Decidir com o Montinho a integração no aplicativo.
3. Rever a pesquisa quando a rotina mensal rodar.
