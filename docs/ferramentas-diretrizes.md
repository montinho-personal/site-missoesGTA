# Diretrizes permanentes das ferramentas

Vale para toda ferramenta nova do site. Detalhes de cada uma: docs/19 (códigos de cofres), docs/20 (calculadora de dinheiro), docs/21 (localizador de carros raros), docs/22 (calculadora de venda de carros), docs/23 (localizador de dinheiro escondido), docs/24 (localizador de missões e eventos) e docs/27, docs/28 (carros da vida real).

**TODAS AS FERRAMENTAS DO PROJETO DEVERÃO SER INTEGRADAS SEMANTICAMENTE AOS ARTIGOS RELEVANTES, POSSUIR CTAs ESTRATÉGICOS NO SITE E SER ORGANIZADAS DE MANEIRA INTELIGENTE, DIDÁTICA E VISUALMENTE LIMPA DENTRO DO APLICATIVO.**

## Como o ecossistema se encaixa

- **Catálogo:** `src/lib/ferramentas.ts`. A ferramenta entra ali e aparece sozinha na central (`/gta-6/ferramentas/`), na página inicial e nos convites por categoria.
- **Endereço:** `/gta-6/<nome-da-ferramenta>/`.
- **Regra do produto:** módulo puro em `src/lib/` (sem tela, rede, relógio ou armazenamento), com teste em `tests/`.
- **Dados:** saem das fichas publicadas (`getPublishedEntries`). Corrigir a ficha corrige a ferramenta.
- **Tela:** `src/components/ferramentas/`, com as peças e classes do desenho (docs/04).
- **Progresso do jogador:** `src/lib/store.ts`, só no aparelho, com ids de ficha compartilhados entre as ferramentas.
- **Medição:** `track()` em `src/lib/analytics.ts`, só com consentimento.
- **Aplicativo:** só se fala do que o app já tem, conferido com a sessão do app. O resto é "proposta à espera do ok".

## As dez regras

0. Antes de tudo, pesquise as intenções de busca do assunto no SerpApi (regra do Renato, em `AGENTS.md`) e escreva o conteúdo para responder a elas. Vale para ferramenta, artigo e página.

1. Verifique antes se já existe. Reaproveite catálogo, peças, medição e progresso; não crie sistema paralelo.
2. Nunca invente dado de jogo. Sem fonte, o campo fica vazio e a tela diz que não sabe. Desconhecido não é zero.
3. Fórmula e regra moram fora dos componentes, com teste. Nada de NaN, Infinity ou número sem sentido na tela.
4. O valor de uma ficha é teto relatado, não garantia: a tela escreve "até" e diz que é estimativa.
5. A resposta vem primeiro: poucos campos, resultado na hora, sem cadastro, celular antes do computador.
6. Um convite de ferramenta por artigo, com texto ligado ao assunto do artigo.
7. Filtro e simulação não viram endereço indexável. Uma intenção de busca, uma página.
8. A medição nunca leva o que o jogador digitou: só modo, lugar e id de ficha.
9. Toda ferramenta nova liga para as que já existem quando o assunto cruza, pelos mesmos ids.
10. Nada vai ao ar sem lint, tipos, testes, teste de ponta a ponta, capturas e o ok do Montinho. Lembre: qualquer push gera a prévia, que roda as migrações no banco de produção.
11. Entidade com ficha própria não ganha segunda página. A ferramenta põe um quadro na ficha (como o "Veículo desta ficha") em vez de criar outra URL para o mesmo assunto.
12. Classificação criada pelo site (raridade, por exemplo) aparece sempre como "do site, não do jogo", com a regra escrita na página.
13. Catálogo de entidade é um só. Ferramenta nova sobre veículos usa `src/lib/veiculos-catalogo.ts` e os mesmos ids; não cria outro banco.
14. Simulação nunca altera saldo nem progresso. Só uma ação explícita do jogador lança no controle, com id fixo para não duplicar, e dá para desfazer.
15. Custo já pago e custo futuro aparecem separados. Decisão de agora usa só o futuro.
16. Mecânica de GTA V ou GTA Online nunca é importada para o GTA 6. Fato visto fora que não está em ficha vai para `docs/pesquisa/` como candidato, não para a tela.
17. Achar não é coletar, e coletar não é receber. Cada um é um estado separado, marcado à mão, e nenhum deles muda o saldo sozinho.
18. Ranking por valor nunca mistura quem não tem valor: esses ficam num bloco à parte, com título próprio. Soma mostra quantos ficaram de fora.
19. Recompensa que a ficha diz que volta continua fora do "pendente" depois de coletada. O site não presume reaparecimento nem inventa prazo.
20. Região é a do jogo, escolhida pelo jogador. Nenhuma ferramenta pede a localização de verdade.
21. Marcar algo numa lista filtrada não faz o cartão sumir na hora: a pessoa ainda precisa terminar o que estava fazendo nele.
22. Requisito, bloqueio e liberação passam pelo motor de disponibilidade (`src/lib/disponibilidade.ts`). Nenhuma ferramenta escreve a própria regra de "dá para fazer agora".
23. Desconhecido não é atendido nem não atendido. Requisito que a ficha não registra aparece como desconhecido e nunca bloqueia nem libera.
24. Dependência entre fichas só entra com a frase da ficha que prova, e o catálogo é testado contra id inexistente e ciclo.
25. Evento aleatório nunca é ponto fixo. A tela diz onde já foi visto, não dá chance de aparecer e não dá prazo de volta sem fonte.
26. Ajuda vem em degraus: primeiro o mínimo, a solução só quando a pessoa pede. Nome de atividade com spoiler de história não aparece em lista, seletor, dependência nem dado estruturado.
27. Concluir uma atividade não mexe no saldo. Missão concluída, lugar achado, recompensa coletada e dinheiro recebido são quatro fatos separados, com o mesmo id de ficha.
28. Falha do jogador se responde só com o que a ficha registra. Nada de prazo inventado, de "espere e volte" sem fonte, nem de mandar apagar o save.

**TODAS AS FERRAMENTAS DO PROJETO DEVERÃO SER INTEGRADAS SEMANTICAMENTE AOS ARTIGOS RELEVANTES, POSSUIR CTAs ESTRATÉGICOS NO SITE E SER ORGANIZADAS DE MANEIRA INTELIGENTE, DIDÁTICA E VISUALMENTE LIMPA DENTRO DO APLICATIVO.**
