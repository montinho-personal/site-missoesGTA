// Quem compra veículos no GTA 6, segundo as fichas publicadas. Cada linha aponta as fichas de onde saiu (campo `fichas`)
// e um teste (tests/venda.test.ts) confere que as palavras-chave estão no texto delas. Sem coordenada e sem lugar inventado:
// o endereço e o selo aparecem na tela a partir da própria ficha.
export interface Comprador {
  id: string; nome: string; tipo: string;
  onde: string; quando: string; compra: string;
  /** O que as fichas dizem sobre valor, estado do carro e limites. */
  notas: string[];
  /** O que nenhuma ficha diz. Aparece na tela como desconhecido. */
  naoSabemos: string[];
  fichas: string[];
  /** Palavras que precisam estar no texto das fichas (conferidas por teste). */
  prova: string[];
}

export const compradores: Comprador[] = [
  {
    id: "moses", nome: "Moses", tipo: "Oficina", onde: "Watkins Auto Parts, a oficina do Moses, em Port Gellhorn.", quando: "Do Capítulo 2 em diante.",
    compra: "Veículos dos pedidos dele e outros que as fichas mandam levar para vender ou registrar.",
    notas: ["O valor muda conforme o estado do carro: a ficha do Vamos fala em valor de base.", "É também onde se registra veículo sem rastreador."],
    naoSabemos: ["Quanto o dano tira do valor.", "Se existe limite de vendas por dia."],
    fichas: ["gta6-vamos-moses", "gta6-june-warehouse", "gta6-slator-towing", "gta6-0017"], prova: ["moses", "port gellhorn", "estado do carro", "vender ou registrar"],
  },
  {
    id: "randy", nome: "Randy", tipo: "Oficina", onde: "Oficina do Randy, em Vice City.", quando: "Depois de conhecer o Randy na história.",
    compra: "Os carros da lista de pedidos dele, que costumam ter rastreador avançado.",
    notas: ["As fichas mandam consertar o carro no posto em frente à oficina antes de entregar.", "Uma fonte fala em bônus de US$ 10.000 por carro entregue inteiro."],
    naoSabemos: ["Quanto custa o conserto no posto.", "Se ele compra carro fora da lista."],
    fichas: ["gta6-infernus", "gta6-rsx", "gta6-0017"], prova: ["randy", "conserte", "posto em frente", "rastreador", "10.000"],
  },
  {
    id: "pay-n-spray", nome: "Pay 'N' Spray", tipo: "Rede de oficinas", onde: "Lojas Pay 'N' Spray. Um guia cita Ocean Beach.", quando: "Do Capítulo 2 em diante, segundo o guia; o registro nas lojas vem no Capítulo 3.",
    compra: "Carros comuns roubados por perto, segundo um guia.",
    notas: ["Um guia cita cerca de US$ 7.000 por carro em Ocean Beach.", "O mesmo guia fala em tempo de espera entre uma venda e outra."],
    naoSabemos: ["De quanto é a espera entre vendas.", "Se o valor vale para qualquer modelo."],
    fichas: ["gta6-0019", "gta6-0017"], prova: ["pay 'n' spray", "ocean beach", "7.000", "tempo de espera"],
  },
];
