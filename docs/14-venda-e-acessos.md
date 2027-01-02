# 14 · Venda do aplicativo e códigos de acesso

Decisões do fundador (26/11/2026): aplicativo inteiro pago, vendido no site, pelo **Mercado Pago**, com a possibilidade de o dono liberar acesso de graça. Dois pontos ele não respondeu e ficaram no padrão recomendado, fáceis de trocar: **pagamento único** e **cortesia por código**.

## Como funciona

1. Em `/app/`, a pessoa informa o e-mail, aceita os termos e clica em comprar.
2. O site abre um pedido e manda a pessoa para a página de pagamento do Mercado Pago (Checkout Pro: Pix ou cartão). Nenhum dado de cartão passa pelo site.
3. O Mercado Pago avisa o site (webhook). O site confere a assinatura do aviso, busca o pagamento na API e confere valor e moeda.
4. Pagamento aprovado: o site gera um **código de acesso** (formato `MS6-XXXX-XXXX-XXXX`) e mostra em `/app/acesso/?pedido=…`.
5. No aplicativo, a pessoa digita o código. O aplicativo pergunta ao site se ele vale.
6. Estorno, devolução ou cancelamento: o código é desativado sozinho.

**Cortesia:** em `/admin/acessos/`, o dono gera um código (com e-mail e anotação opcionais) e envia para quem quiser. O mesmo painel lista todos os códigos, mostra o último uso, permite revogar e soma vendas e receita.

## Para ligar a venda

A venda fica **desligada** enquanto faltar qualquer um destes itens, e a página `/app/` mostra a lista de aviso no lugar do botão de compra:

| Variável (no painel da Vercel) | De onde vem |
|---|---|
| `DATABASE_URL` | Banco Postgres (Neon) |
| `MP_ACCESS_TOKEN` | Mercado Pago > Suas integrações > sua aplicação > Credenciais de produção |
| `CARTAO_LIGADO` | `1` liga o botão "Cartão ou Mercado Pago" (ligado em 29/12/2026, com o ok do Montinho). A pessoa paga na página do Mercado Pago (Checkout Pro), à vista e sem boleto. Para voltar a só Pix: apagar a variável e publicar de novo |
| `MP_WEBHOOK_SECRET` | Mesma aplicação > Webhooks > assinatura secreta. URL do webhook: `https://missoessecretasgta.com.br/api/mercadopago/webhook/`, evento "Pagamentos" |
| Preço | Definido pelo dono em `/admin/acessos/`, campo "Preço do aplicativo". Vale na hora, sem novo deploy. (A variável `APP_PRICE_BRL` continua aceita como reserva.) |

Depois de definir as variáveis, é preciso refazer o deploy uma vez. O preço não pede deploy: muda pelo painel.

## Contrato com o aplicativo

```
POST https://missoessecretasgta.com.br/api/acesso/validar/
Content-Type: application/json
{ "codigo": "MS6-ABCD-EFGH-JKMN" }

200 { "valido": true | false }
429 { "valido": false, "motivo": "muitas_tentativas" }   (20 tentativas a cada 10 minutos por origem)
```

Aceita o código com ou sem hífens, em qualquer caixa. A resposta nunca traz e-mail nem dado do comprador. O aplicativo deve guardar o resultado no aparelho e revalidar de tempos em tempos, para continuar funcionando sem internet e para respeitar revogação e estorno.

## O que foi testado, e o que não foi

Testado com um **Mercado Pago simulado** (`tests/pagamento.mjs`, 18 verificações, em PostgreSQL real): venda desligada sem preço, preço definido pelo painel, preço na página, criação do pedido e da preferência, página sem código antes do pagamento, aviso com assinatura errada recusado, valor menor que o pedido não libera, aviso repetido não gera dois códigos, código exibido e validado, código inventado recusado, pedido inexistente não revela nada, cortesia, revogação e estorno.

**No ar:** o Pix vende desde dezembro de 2026. O cartão (página do Mercado Pago) foi ligado em 29/12/2026; até a primeira compra real no cartão, só a abertura do pagamento foi conferida com o Mercado Pago de verdade.

## Limites conhecidos

- **E-mail de confirmação** pelo Resend. Se falhar, a conferência automática tenta de novo e o painel mostra o motivo.
- **Lembrete de Pix vencido** (`src/server/lembrete-pix.ts`): um e-mail por pessoa, para sempre. Sai de 15 minutos a 3 horas depois do vencimento, só com a venda aberta, e nunca para quem já pagou, tem acesso ou abriu outro pedido. Pix vencido antes de 01/01/2027, 17h de Brasília, também recebe (pedido do dono), até 60 por dia para não gastar a cota da confirmação de compra. Os números saem no registro da hospedagem, em linhas `[lembrete]`, sem e-mails. No Analytics: `utm_source=email`, `utm_medium=lembrete`, `utm_campaign=pix_vencido`.
- **E-mail semanal** (`content/semanal/<dia>.json`, `src/lib/semanal.ts`, `src/server/semanal.ts`): novidades para quem comprou. A edição só sai com `"liberado": true`, e isso só muda depois do "pode" do dono em cima da imagem do e-mail. Sai no dia e no seguinte, das 9h às 21h de Brasília, uma vez por pessoa, com link de saída (`/sair-da-lista/`). Lembrete e semanal somam no máximo 80 por dia. Números no registro da hospedagem, em linhas `[semanal]`.
- **Relatórios** (`/admin/relatorios/`, pedido do dono em 02/01/2027): vendas, faturamento e acessos com gráfico, filtro de período (com comparação com o período anterior), agrupamento por dia, semana ou mês, origem, forma de pagamento e parte do site. Regras em `src/lib/relatorios.ts`; gráfico em `src/components/GraficoDeBarras.tsx` (uma série, um eixo, toque na barra e tabela). Vendas saem de `orders`. Visitas e páginas vistas saem do contador do site todo (`acessos_site`, `/api/pagina-vista/`, `src/lib/acessos.ts`): anônimo, com ou sem o aceite, sem robô, sem recarregar e sem o aparelho do dono; começou em 02/01/2027. A conversão usa as visitas à página do app (`funil_app`, desde 30/12/2026). Acessos de dentro do app ainda não entram. Nada de venda fica no repositório: os números só existem no banco.
- **Código individual não é preso a um aparelho.** Pode ser compartilhado. O painel mostra o último uso, e o dono pode revogar.
- **Código com vagas** (ex.: NINA-VIP para 50 pessoas): cada aparelho novo ocupa uma vaga; o mesmo aparelho continua valendo sempre. Quando acabam as vagas, aparelhos novos recebem `{"valido": false, "motivo": "esgotado"}`.

### Contrato com o aplicativo (validação)

```
POST /api/acesso/validar/
{"codigo": "NINA-VIP", "aparelho": "<id aleatório criado e guardado pelo app, 8 a 64 caracteres: letras, números, - e _>"}
→ {"valido": true} | {"valido": false} | {"valido": false, "motivo": "esgotado" | "aparelho" | "muitas_tentativas"}
```

O aplicativo deve **sempre** mandar `aparelho` (um UUID gerado na primeira abertura e guardado no aparelho). Sem ele, códigos individuais continuam valendo, mas códigos com vagas respondem `motivo: "aparelho"`. Código vale com ou sem hífen e em qualquer caixa.

### Cortesias no painel (`/admin/acessos/`)

- Nome do código opcional (4 a 24 letras/números, com hífen). Vazio: sorteia MS6-XXXX-XXXX-XXXX.
- "Quantas pessoas podem usar este código": 1 = individual; N = as primeiras N.
- "Quantos códigos gerar": até 200 de uma vez; com nome escolhido saem numerados (SORTEIO-01, -02...).
- Depois de gerar: mensagem pronta, botão do WhatsApp (abre direto na conversa se houver número) e copiar.
- **Nota fiscal** não é emitida pelo site.
- **Bloqueio no aplicativo** ainda não existe: é trabalho do repositório do aplicativo.
- **Direito de arrependimento:** a página informa os 7 dias do Código de Defesa do Consumidor; a devolução é feita pelo dono no painel do Mercado Pago, e o aviso de estorno desativa o código.
- **Risco de marca:** produto pago com o nome do jogo. Recomenda-se consulta jurídica antes de abrir a venda.

## Preço de lançamento (26/11/2026)

O fundador definiu **R$ 4,20** como preço de lançamento, com a piada "entendedores entenderão" e o aviso de que o valor pode subir no futuro. Está em `LAUNCH_PRICE_CENTS` (`src/lib/app-config.ts`) e vale quando o painel não tem outro preço gravado. Trocar o preço no painel sobrepõe; apagar o campo volta aos R$ 4,20.

O aviso de aumento é verdadeiro e não é urgência falsa: não há prazo nem contador, e quem compra agora paga uma vez só (pagamento único), sem pagar a diferença depois.

A página também passou a vender a **revisão diária** do arquivo, com números calculados do próprio conteúdo (fichas, fontes, vídeos e data da última revisão de ficha).

## Campanhas, pessoas e cupons (07/12/2026)

Pedido do Montinho: "cadastrar aluno, gerar campanha, gerar cupons", numa área só dele. Feito em duas etapas, as duas dentro do painel com senha.

**Etapa 1: campanhas e pessoas** (sem mexer no pagamento)
- `/admin/campanhas/`: nome, canal e período. O período só organiza: código não vence quando a campanha acaba. Cada campanha tem um link com `utm_campaign` e mostra códigos, pessoas que usaram, quem ganhou e depois comprou, e compras e receita pelo link ou pelos cupons dela.
- `/admin/pessoas/`: libera o app para uma pessoa pelo e-mail, para sempre ou em teste de 24 h, 48 h ou 7 dias, e devolve a mensagem para o WhatsApp. A pessoa entra pelo link do código ou cria a senha em "Esqueci a senha", que aceita e-mail com acesso ativo, mesmo sem conta. A lista mostra quem comprou e quem foi liberado, com busca e "Tirar o acesso".
- A cortesia de `/admin/acessos/` ganhou o campo de campanha. Migração `050_campanhas_e_pessoas`.

**Etapa 2: cupom de desconto no Pix**
- `/admin/cupons/`: código (3 a 24 letras ou números), porcentagem (1 a 90) ou valor em reais, campanha, início, fim (até o fim do dia, no horário de Brasília), limite de usos e anotação. Há "Pausar" e um link que abre a compra com o cupom (`/app/?cupom=CODIGO#comprar`).
- **O preço sai sempre do servidor.** `startCheckout` confere o cupom no banco e grava o pedido com o valor com desconto (`amount_cents`), o preço de tabela (`list_cents`) e o cupom (`coupon_code`). O aviso do Mercado Pago já confere o valor pago contra `amount_cents`, então nada mudou ali.
- Nenhum cupom deixa a compra abaixo de **R$ 1,00**. Para dar de graça, use a cortesia.
- O limite conta as compras pagas e os Pix ainda no prazo de 30 minutos, para que um cupom "das primeiras 50" não passe de 50.
- Na compra, o campo "Tem um cupom?" e o botão "Aplicar" mostram o desconto antes de gerar o Pix. O desconto só aparece enquanto o campo tiver o mesmo cupom conferido, e o campo não se apaga depois de uma tentativa recusada.
- Migração `051_cupons_de_desconto`. Regras puras em `src/lib/cupons.ts`, com testes em `tests/cupons.test.ts`.

**Como foi testado (07/12/2026).** Num Postgres local, com um Mercado Pago falso (`MP_API_BASE` apontando para um servidor de teste que aprova tudo e anota o valor recebido): o NINA10 (10%) cobrou R$ 3,78; o FIXO (R$ 1,50) cobrou R$ 2,70; a compra sem cupom cobrou R$ 4,20. Os quatro pedidos foram pagos e liberados. Cupom inexistente, vencido, pausado e esgotado (limite de 2) foi recusado na tela e no servidor. A campanha somou 2 compras e R$ 7,56. Não foi testado contra o Mercado Pago de verdade: a primeira compra real com cupom deve ser conferida no painel.

**Revisão do pagamento (29/12/2026)**

- **Conferência automática:** a Vercel chama `/api/mercadopago/conferir/` a cada 10 minutos (`vercel.json`). O site procura no Mercado Pago os pedidos abertos dos últimos 3 dias, libera quem pagou e reenvia o e-mail que falhou.
- **Aviso do Mercado Pago:** se a API ou o banco falhar, a resposta é 500, para o aviso ser repetido. O formato antigo, sem assinatura, também é aceito, porque o estado vem sempre da API.
- **Painel (`/admin/acessos/`, seção Pedidos):** mostra os últimos pedidos e a hora do último aviso; tem conferir no Mercado Pago, reenviar (com correção do e-mail), zerar aparelhos e reativar. Pagamento repetido ou com valor menor aparece como alerta.
- **Compra:** sem trava de tempo nem de relógio. Limite de 15 por hora por e-mail e 150 por conexão, porque a operadora junta muita gente na mesma.
- **Senha:** sem acesso ativo, vale a senha digitada na última compra. Quem já comprou não paga de novo. Quem tem cortesia ou teste só cria senha pelo link do e-mail.
- **Aparelhos:** numa compra com as 5 vagas cheias, o aparelho parado há 14 dias cede a vaga.
- **Devolução:** se há outro pagamento aprovado no mesmo pedido, o acesso continua. Contestação ganha devolve o acesso.

## Conversão da página do app (30/12/2026)

- Pedido do dono: saber quantos dos que abrem `/app/` compram. O Analytics só vê quem aceita os cookies e perde parte das aberturas, então a taxa dele não serve.
- Tela `/admin/conversao/`: abriu a página, começou a preencher, tocou em comprar, gerou o pagamento e pagou, por período, por origem e por dia.
- As três primeiras etapas vêm de `funil_app` (migração 186), só um número por dia, etapa e origem, gravado por `POST /api/funil/`. As duas últimas saem de `orders`.
- Sem cookie e sem gravar nada no aparelho de quem visita. Não contam: robôs, a prévia da Vercel, recarregar a página e o aparelho que já abriu o painel.
- Regras em `src/lib/funil-app.ts`. A taxa só aparece com 20 visitas ou mais, nunca com mais venda que visita, e a tela avisa que é cedo até 100 visitas.
- É visita, não pessoa. Vendas anteriores à primeira visita contada não entram.
