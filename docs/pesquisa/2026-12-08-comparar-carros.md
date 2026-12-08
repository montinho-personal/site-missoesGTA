# Pesquisa: comparar carros (08/12/2026)

Cinco buscas na SerpApi (Google Brasil, em português, e duas em inglês). Saídas brutas não entram no repositório.

| Busca | O que apareceu |
|---|---|
| melhor carro gta 6 | Listas de "10 melhores" (Critical Hits, Eurogamer PT, vídeos). A visão de IA do Google responde que depende do objetivo: velocidade, resistência, fora de estrada. |
| carro mais rápido gta 6 | Rankings por velocidade (GTABase, Critical Hits, TechTudo) e vídeos curtos. Notas de 0 a 10 citadas pela GTABase. |
| qual carro vale mais a pena gta 6 | Reddit, "carros mais caros para vender" (Critical Hits, games.gg) e "onde encontrar" (Sortir à Paris). |
| gta 6 best cars | Tier list do Reddit, "best cars to register/steal", "bulletproof", estatísticas (Rock Paper Shotgun). |
| gta 6 car comparison | O comparador da GTABase, com estatísticas lado a lado, e a base de veículos dela. |

## O que tiramos daqui

- A pergunta "qual o melhor" já vem com "depende do que você quer". É exatamente o que o comparador do app faz: escolher o objetivo antes de comparar.
- A concorrência compara por desempenho. Nós não temos esses números conferidos, e o próprio app mostra os objetivos de desempenho como indisponíveis. Por isso o site **não promete** "o mais rápido" nem publica notas de velocidade.
- O que o site e o app têm de diferente: fácil de pegar, antes que suma (perdível), colecionar, guardar e quanto rende vender. É isso que os convites citam.

## Onde o site leva ao comparador

- Cada cartão do radar de carros raros: "Comparar com outros no aplicativo" (campanha `carros_raros`).
- O painel da coleção: até quatro carros da lista de desejos e da coleção (`carros_raros_colecao`).
- A ficha de cada veículo (`ficha_veiculo`).
- Os convites do aplicativo nas páginas de carros e da calculadora de venda.

O objetivo vai no link: `vender` quando o carro tem valor de venda na ficha, `colecionar` nos outros casos. O id é o mesmo da ficha no app (`app_ref`). O comparador só aceita fichas da categoria Veículos (resposta da sessão do app em 08/12/2026): carro que mora em ficha de outra categoria, como o Impaler '80 do portal de Vice City, não ganha o link. Id desconhecido é ignorado sem quebrar a tela.
