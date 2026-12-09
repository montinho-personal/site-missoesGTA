# 26. Comparadores de veículos e de armas

**Onde:** `/gta-6/comparar-veiculos/` e `/gta-6/comparar-armas/`. Pedido do Renato em 09/12/2026: "colocar os nomes, já aparecer com as estatísticas e escolher até 3".

## Como funciona
- O jogador digita o nome. A lista já mostra as notas de cada item. Ele toca para escolher, até três.
- Barras lado a lado por nota, o melhor de cada nota em verde, o resumo ("Mais rápido: X") e a tabela com classe, fabricante, tração, pente, calibre, preço e a conferência das fontes.
- O link guarda a escolha (`?c=id1,id2,id3`) para compartilhar. Comparações prontas e um ranking por nota e por classe servem para quem não sabe o nome.
- A média das notas é conta do site e aparece escrita assim (diretriz 12).

## Dados
- `content/estatisticas/veiculos.json` e `armas.json`, gerados por `scripts/estatisticas/` (coleta da GTABase e da Dexerto, depois `juntar.py`). Para atualizar: rodar os dois `coletar_*.py` numa pasta, depois `python3 -I scripts/estatisticas/juntar.py <pasta> content/estatisticas AAAA-MM-DD`.
- Só entra quem tem todas as notas. Nada é estimado.
- As notas não vêm das fichas do app. São dado de terceiros com a fonte na tela. O app recebe o arquivo como proposta (a ficha técnica do app usa o mesmo formato de cinco notas).

## Medição
`tool_compare_added`, `tool_compare_done`, `tool_compare_search` e `tool_compare_search_no_results`: só o id do item, quantos foram escolhidos e o termo passado por `limparTermo`.

## Testes
`tests/comparador.test.ts`: integridade dos dados, a conferência com a ficha técnica do app, a busca (apóstrofo, 1922 x 1992), a URL, o resumo, o ranking e o FAQ.
