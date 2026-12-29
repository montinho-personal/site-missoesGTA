# Grupo de WhatsApp: pesquisa e onde o convite aparece (28/12/2026)

Pedido do Montinho: pôr o convite do grupo no site e no app "de forma estratégica". SerpApi, Google Brasil, 3 buscas.

| Busca | O que apareceu |
|---|---|
| "grupo de whatsapp gta 6" | Diretórios de links (GruposWhats, grupodewhatsapp.com), Facebook, Reddit e Instagram. Nenhum guia de GTA com página própria |
| "grupo whatsapp gta 6 dúvidas dicas entrar" | Redes sociais, e notícias do WhatsUp/WhatUp (o app de dentro do jogo). Perguntas: onde achar um grupo, como entrar |
| "comunidade gta 6 brasil whatsapp discord" | Servidores de Discord |

**Decisão:** página própria `/grupo/`, indexável, que responde a essas perguntas e separa o WhatUp do jogo.

## Onde aparece
- Fim de fichas, artigos, ferramentas, categorias e página inicial (junto do convite das redes): quem leu tudo e ainda tem dúvida.
- Busca sem resultado, Central de ajuda, menu do celular e rodapé.
- Página do acesso, depois do pagamento aprovado: cliente que entra no grupo fica por perto.

## Onde não aparece, de propósito
Miolo da página de venda `/app/` (lá ele só existe no menu e no rodapé, iguais em todo o site), pagamento e barra fixa do celular: o convite grátis disputaria com a compra.

## Medição
Evento `cta_click` com `cta_key: whatsapp_grupo` e o lugar em `placement`. O convite mora em `grupo.url` (`src/lib/site.ts`): se for redefinido, troca só ali.
