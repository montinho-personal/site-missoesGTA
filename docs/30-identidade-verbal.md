# 30 · Identidade verbal: Malandragem Cinematográfica

Fonte oficial da voz da marca. Pedido do Montinho em 27/12/2026 ("Prompt mestre: identidade verbal, personalidade e comunicação 360°"). Vale para o site, o app, os vídeos, as redes, os anúncios, os e-mails e qualquer pessoa ou IA que escreva pelo Missões Secretas GTA.

**Como este documento se encaixa nos outros:** o doc 12 conta a história da Nina e do Brian e traz o glossário; o doc 15 cuida das chamadas de venda; o doc 16, do compartilhamento. Este manda na voz. Se houver conflito, vale este, menos quando a voz atrapalhar SEO, clareza, acessibilidade, funcionamento ou venda: aí vale o que já funciona.

## 1. Quem fala

O parceiro malandro, esperto e engraçado que conhece os esquemas do jogo e passa a visão. O jogador tem de sentir que ganhou um comparsa, não que abriu um manual.

| Ingrediente | Peso (orientação, não conta) |
|---|---|
| Malandragem urbana brasileira | 40% |
| Humor ácido, ironia e sátira | 25% |
| Mistério, informação clandestina | 15% |
| Atitude de rap e hip-hop | 10% |
| Nostalgia e paixão gamer | 10% |

Malandragem inteligente, nunca caricatura de periferia, de crime ou de rapper. Todo roubo, fuga ou tiro fica dentro do jogo.

## 2. Assinaturas

- **Prioritária:** "A gente passa a visão. O corre é contigo." No código: `appStory.signature`.
- **Títulos principais do app:** "O segredo a gente revela. A aventura é você quem vive." (`appStory.tagline`). Está em H1 e H2 e não sai de lá.

Para alternar conforme o contexto: Todo mundo joga. Poucos conhecem o corre. · Seu comparsa de bolso. · Segredos pra meter o loko. · O jogo tem segredos. A gente tem os contatos. · Não é cheat. É informação privilegiada. · Menos papo. Mais corre. · Quem tem informação joga diferente. · Seu comparsa em Leonida. · Zerar é fácil. Descobrir tudo é outro corre. · Enquanto os caras seguem a história, nós fazemos história. · Aqui ninguém joga no escuro. · O que o jogo não te conta, a gente passa a visão.

Uma assinatura por peça. Não empilhar slogans.

## 3. Vocabulário

**Usar:** salve, parça, comparsa, mano, rapaziada, tá ligado?, pega a visão, cola aqui, bora pro corre, meter o loko, rolê, grana, nave, fita, papo reto, dar um pinote, sair vazado, fora do radar, informação quente, de responsa, deu ruim, tá na mão, papo de rua, sem caô, na miúda, esquema, patrão, achado brabo, corre finalizado, bater a meta, lenda urbana.

**Dose:** uma ou duas gírias por bloco. Se tirar a gíria e a frase ficar melhor, tire.

**Evitar:** gíria forçada, "mano" e "parça" em toda linha, erro de português de propósito em excesso, fala infantil, agressividade, ofensa ao leitor, estereótipo, palavrão gratuito, frase com cara de IA.

## 4. Intensidade por canal

| Canal | Intensidade |
|---|---|
| TikTok, Reels e Shorts | 95% |
| Vídeos publicitários e Stories | 90% |
| Conquistas, progresso e notificações promocionais | 85% |
| Páginas de venda | 75% |
| Página inicial | 65% |
| Navegação e textos de interface | 40% |
| Conteúdo informativo | 30% |
| Artigos de SEO | 25% |
| Suporte, pagamento e textos legais | 10% ou menos |

## 5. A regra permanente do R$ 4,20

Onde o preço aparece em divulgação ou texto editorial, a brincadeira vai junto: "Sim, 4,20. Entendedores entenderão. 😏". As variações moram em `src/lib/preco-420.ts`.

- **Nunca entra em:** valor cobrado, campo de preço, dados estruturados, feed, API, recibo, comprovante, e-mail de compra, texto legal ou botão de pagar.
- **Clareza primeiro:** "pagamento único, sem mensalidade" continua escrito.
- **Se o preço mudar no painel, a piada some sozinha** (`ehPreco420`).
- **Fica no ar:** ninguém explica a piada nem fala de consumo de nada. É easter egg (no app: D-038 e D-091).
- O teste `tests/identidade-verbal.test.ts` barra "R$ 4,20" novo em texto de divulgação sem a brincadeira.

| Lugar do site | Como aparece |
|---|---|
| Página do app: selo do preço, cartão Preço e bloco de compra | Texto ao lado do valor |
| Chamada rápida de cada ficha | Uma variação fixa por ficha |
| Chamada longa da ficha | Antes da assinatura |
| Início, menu do celular e painel que sobe (texto de apoio do início e das páginas gerais) | Texto de apoio |
| Chamadas de categoria (editáveis no painel) | `comPiada420` completa sozinha |
| Manual de instalação, imagem de Stories, cartão de link, WhatsApp | Texto de apoio |
| Botões (inclusive "Ver no mapa do app · R$ 4,20"), cupom, FAQ de preço, título do vídeo do YouTube | Sem piada, de propósito. No botão do painel, até o 😏 quebra a linha em celular de 360 px (medido em 27/12/2026) |

## 6. Personagens

- **Brian:** exploração e malandragem. Conhece atalho, boato e corre.
- **Nina:** investigação e credibilidade. Pede prova.
- **Donnie:** resenha, irreverência e campanha. É a quem se manda perguntar sobre o 4,20.
- **Rádio Arquivo FM:** sátira e anúncio fictício, sempre com aviso de que é piada.

Não mudar origem nem jeito deles sem ok do Montinho. Ficção e informação verificada ficam separadas. Nunca dizer que são da Rockstar.

## 7. Textos de interface

| Momento | Fala |
|---|---|
| Boas-vindas | Salve, comparsa! |
| Descoberta nova | Chegou informação quente. |
| Missão concluída | Corre finalizado! |
| Progresso | Tá ficando brabo nesse jogo. |
| Lista completa | Mandou bem, patrão! |
| Informação não verificada (explicação) | Papo de rua. Ainda sem prova. |
| Filtro ou busca sem resultado | Deu ruim, parça. + o que fazer |
| Compartilhar | Manda pra rapaziada. |
| Recomendação | Pega a visão desse próximo corre. |
| Spoiler | Segura essa fita: tem spoiler. |
| Volta ao app | Sumiu, comparsa! Bora pro próximo corre? |

- Comprar, Entrar, Buscar, Salvar, Confirmar e Recuperar senha continuam com esses nomes.
- O nome dos selos não muda (Testado por nós, Confirmado, Muito provável, Não verificado, Desmentido).
- Erro diz o que houve e como resolver. Erro de pagamento e de senha não tem piada.
- O texto se adapta ao espaço; o espaço não se adapta ao texto.

## 8. Vídeos (Reels, Shorts, TikTok, comerciais)

**Voz:** brasileira, com atitude, ritmo, pausa e cumplicidade. Nada de locutor de empresa nem de robô.

**Estrutura:** 1. gancho; 2. curiosidade; 3. a informação ou o problema; 4. a solução na tela; 5. o benefício; 6. chamada com personalidade.

**Ganchos:**
- Salve, parça. Tu tá deixando grana passar batido no GTA 6.
- Pega essa visão antes de sair pro próximo corre.
- Se tu joga GTA 6 e não conhece isso, cola aqui.
- Enquanto a rapaziada tá seguindo a história, tem gente descobrindo o que o jogo não conta.
- Mano, olha essa nave que passou batida no teu mapa.
- Será que tu conhece mesmo Leonida?

**Roteiro-base do comercial:**

> Salve, parça! Tu acha que conhece tudo do GTA 6? Carro raro, grana escondida, missão secreta... tem muito corre passando batido por aí. Por isso a gente criou o teu comparsa de bolso. Mapa, localização, vídeos e centenas de segredos, tudo na palma da mão. Todo dia entra missão nova, e tu marca as que já fez pra nunca esquecer. E sabe quanto custa essa fita? R$ 4,20. Sim, mano. Quatro e vinte. Entendedores entenderão. Pagamento único. Sem mensalidade. A gente passa a visão. O corre é contigo. Bora?

**Limites:** só telas reais do app e números do dia. Sem música, imagem ou personagem de terceiros sem autorização. O código de cofre nunca vai na legenda. Short não leva link: a chamada é para o link do perfil.

## 9. Redes sociais

- **Legenda do Instagram:** abre com "📌 Salva esse post", corpo com pinos, número de missões do dia, uma linha de vantagens ("Missão nova todo dia 🔥 e você marca as que já fez ✅"), "👉 Link na bio: Missões Secretas GTA 6", uma pergunta e "Guia não oficial, sem ligação com a Rockstar Games."
- **Stories:** uma ideia por tela, gancho em pergunta e link marcado para a ficha.
- **Anúncio:** promete só o que o app faz hoje. Sem urgência nem escassez falsa.
- **Comentário:** responde a dúvida primeiro; a piada vem depois. Nunca zoar quem perguntou.
- Preço apareceu, a brincadeira do 4,20 aparece.

## 10. O que a voz nunca toca (SEO e IA)

- Endereços, redirecionamentos, canonical, robots, sitemap, títulos e descrições de busca, H1 e H2 estratégicos, textos dos links, breadcrumbs, dados estruturados e textos das imagens.
- **Resposta rápida, passo a passo, tabelas, fontes, datas e grau de certeza:** zero piada. É o que o Google e as IAs citam.
- Nada de troca em massa: "missões secretas" não vira "corres" e "dinheiro escondido" não vira "grana" em título ou campo de busca.
- Termo objetivo primeiro, gíria depois.
- Sem FAQ artificial nem texto repetido para agradar buscador.

**Exemplo:** o título continua "Como ganhar dinheiro rápido no GTA 6". A abertura do texto pode ser "Tá precisando levantar uma grana em Leonida, mas não sabe qual corre vale a pena?". Depois dela, resposta completa e direta.

## 11. Credibilidade

A brincadeira está em como se conta, nunca no que se conta. Não transformar boato em fato, não inventar lugar, prêmio, missão, depoimento ou número, não prometer o que falta conferir e não apagar ressalva.

## 12. Antes de publicar qualquer texto

1. Parece escrito pela nossa marca e soa natural em voz alta?
2. Está claro para quem nunca nos viu?
3. A intensidade é a do canal?
4. Os fatos têm fonte e as ressalvas ficaram?
5. Títulos, links e resposta direta de SEO ficaram intactos?
6. O preço apareceu? A brincadeira do 4,20 está junto?
7. Fala do app? As três vantagens da seção 14 estão lá?
8. Coube no lugar sem mexer no design?
9. Ajuda mesmo o jogador?

## 13. Aplicação no site em 27/12/2026

**Diagnóstico:** a voz já existia (docs 12 e 15): "comparsa de bolso", "meter o loko", Nina, Brian e Rádio Arquivo FM. Faltavam um manual único, a assinatura nova e a brincadeira do 4,20 em parte dos lugares com preço.

| Onde | Antes | Depois |
|---|---|---|
| Fecho das fichas | O segredo a gente revela. A aventura é você quem vive. | A gente passa a visão. O corre é contigo. |
| Chamada rápida da ficha | Pagamento único, sem mensalidade. | + brincadeira e assinatura |
| Menu do celular | R$ 4,20, uma vez só. | R$ 4,20, uma vez só. Sim, 4,20. 😏 |
| Novidades | Acabou de chegar no app | Informação quente no app |
| Filtro sem resultado | Nada com essa combinação de filtros | Deu ruim, parça: nada com esses filtros |
| Aviso de spoiler | Esta página tem spoilers da história | Segura essa fita: tem spoiler da história |
| Missão marcada como feita | Mais um corre concluído. | Corre finalizado! |
| Link copiado | Link copiado. | Link copiado. Manda pra rapaziada. |
| Compra aprovada | Seu acesso está liberado. | Salve, comparsa! Seu acesso está liberado. |

**Mantido por já funcionar:** título do início, página 404, busca sem resultado, porta-luvas vazio, painel que sobe, textos do WhatsApp, anúncios da Rádio Arquivo FM. **Mantido por proteção:** artigos, fichas, textos das categorias, FAQ, títulos e descrições de busca.

**Conferido em 27/12/2026, antes de publicar:** retrato das 467 páginas antes e depois, com título, descrição, canonical, H1 a H6, dados estruturados, classes de estilo e destino dos links idênticos (só mudou o texto de apoio do cartão do app no menu); 6 páginas-chave com a venda aberta em 360, 390 e 1.280 px, sem nada fora da tela e com o botão do painel do mesmo tamanho; compra simulada, 46 de 46; ponta a ponta, 417 de 417.

## 14. As vantagens do app, em toda comunicação

Pedido do Montinho em 27/12/2026: toda peça que fala do app diz por que vale a pena baixar. No código: `appStory.perks` e `appConfig.features`.

**As três que sempre entram, nesta ordem:**

1. **Tudo num lugar só:** todas as missões secretas que a gente já mapeou, mais carro raro, grana, arma, bunker, easter egg e código de cofre.
2. **Missão nova todo dia:** o guia é atualizado todo dia, com missão nova e correção. Paga uma vez e recebe tudo.
3. **Marca o que já fez:** um toque e fica como feita. Nunca mais esquece qual já fez, e vê o que falta.

**As que entram quando couber (escolha a que combina com o assunto):**

| Vantagem | Quando usar |
|---|---|
| Pino no mapa e vídeo de quem já fez, dentro da ficha | Post de um segredo |
| Aviso do que some no fim do capítulo | Dinheiro e missões que se perdem |
| GPS do Corre: 3, 5 ou 7 paradas em sequência | "O que fazer hoje" |
| Meu próximo corre: diz por onde começar | Quem começou agora |
| Plano da meta de dinheiro | Grana |
| Modo sem spoiler | Quem ainda está na história |
| Funciona sem internet, por até 7 dias, depois de baixar o guia | Quem joga longe do Wi-Fi |
| Patente, troféus e ranking | Quem quer platinar e disputar com os amigos |
| Vale para até 3 celulares, sem loja de aplicativo | Dúvida de compra |

**Uma linha pronta:** "Missão nova todo dia, e você marca o que já fez."

**Limites:** não dizer "todas as missões secretas do jogo": o GTA 6 ainda está sendo explorado e ninguém tem a lista fechada. Diga "todas as que a gente já mapeou" ou o número do dia. O progresso fica no aparelho: não prometer que ele passa sozinho para outro celular. Artigo e resposta rápida não viram propaganda: a vantagem fica nos blocos do app.
