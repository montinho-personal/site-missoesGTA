// Recorte do mapa em volta de um pino, para os cartões de novidades da home (pedido do dono em 30/12/2026).
// Usa os ladrilhos do nível 2 do mapa do app (public/arte/mapa/2/<coluna>-<linha>.webp) e a mesma conta do app
// para levar um ponto do jogo à imagem. Regra pura: devolve só onde cada ladrilho cai dentro do quadro, em %.

/** A imagem inteira do nível 2 e o lado de cada ladrilho, em pixels. */
export const LARGURA = 2688, ALTURA = 3748, LADO = 512;
/** Pixels do nível 2 por metro do jogo, e o pixel do ponto (0, 0) do jogo (metade dos valores do app, que são do nível 3). */
const ESCALA_X = 0.37659 / 2, ESCALA_Y = 0.37631 / 2, ORIGEM_X = 4049.69 / 2, ORIGEM_Y = 4054.09 / 2;
/** O quadro: quanto do mapa aparece, e onde fica o pino dentro dele (um pouco abaixo do meio, para caber a etiqueta). */
export const QUADRO = { largura: 350, altura: 150, pinoX: 0.5, pinoY: 0.6 };

export interface Peca { src: string; left: number; top: number; width: number }

export function paraMapa(x: number, y: number) { return { x: x * ESCALA_X + ORIGEM_X, y: ORIGEM_Y - y * ESCALA_Y }; }

/** Os ladrilhos que cobrem o quadro em volta do ponto. Null quando o ponto cai fora do mapa. */
export function recorteDoMapa(c: { x: number; y: number }): Peca[] | null {
  const p = paraMapa(c.x, c.y);
  if (!(p.x >= 0 && p.x <= LARGURA && p.y >= 0 && p.y <= ALTURA)) return null;
  const esq = Math.round(p.x - QUADRO.largura * QUADRO.pinoX), topo = Math.round(p.y - QUADRO.altura * QUADRO.pinoY);
  const pecas: Peca[] = [];
  for (let col = Math.floor(esq / LADO); col * LADO < esq + QUADRO.largura; col++) {
    for (let lin = Math.floor(topo / LADO); lin * LADO < topo + QUADRO.altura; lin++) {
      if (col < 0 || lin < 0 || col * LADO >= LARGURA || lin * LADO >= ALTURA) continue;
      const pct = (n: number, base: number) => Math.round((n / base) * 1e4) / 100;
      pecas.push({ src: `/arte/mapa/2/${col}-${lin}.webp`, left: pct(col * LADO - esq, QUADRO.largura), top: pct(lin * LADO - topo, QUADRO.altura), width: pct(Math.min(LADO, LARGURA - col * LADO), QUADRO.largura) });
    }
  }
  return pecas.length ? pecas : null;
}
