// Novidades do app: as últimas fichas que entraram no guia, pela data de entrada (o "criado" da ficha,
// que o importador grava em published_at). Pedido do Renato em 11/12/2026. Regra pura, com teste.
export interface FichaNova { id: string; app_ref: string | null; published_at: string | null; verification_status: string }

/** As mais novas primeiro; uma por ficha do app; sem as desmentidas. Empate: id, sempre na mesma ordem. */
export function ultimasDoApp<T extends FichaNova>(fichas: T[], limite = 6): T[] {
  const vistas = new Set<string>();
  return fichas
    .filter((f) => f.app_ref && f.published_at && f.verification_status !== "desmentido")
    .sort((a, b) => (b.published_at! < a.published_at! ? -1 : b.published_at! > a.published_at! ? 1 : a.id < b.id ? -1 : 1))
    .filter((f) => (vistas.has(f.app_ref!) ? false : (vistas.add(f.app_ref!), true)))
    .slice(0, limite);
}

/** Quantas entraram nos últimos 7 dias, contados a partir da mais nova (sem ler o relógio). */
export function novasDaSemana(fichas: FichaNova[]): number {
  const datas = ultimasDoApp(fichas, Infinity).map((f) => f.published_at!.slice(0, 10)).sort();
  const ultima = datas.at(-1);
  if (!ultima) return 0;
  const corte = new Date(Date.parse(`${ultima}T12:00:00Z`) - 6 * 86400000).toISOString().slice(0, 10);
  return datas.filter((d) => d >= corte).length;
}

/** Selo curto do prêmio, para ir em cima da imagem do cartão. Só diz o tipo e o valor que a ficha tem; sem tipo conhecido, não há selo. */
const TIPO_DO_PREMIO: Record<string, string> = { veiculo: "Veículo", arma: "Arma", item: "Item", dinheiro: "Dinheiro", conquista: "Conquista" };
export function seloDoPremio(f: { reward_type: string | null; reward_value?: number | null }): string | null {
  const tipo = TIPO_DO_PREMIO[f.reward_type ?? ""];
  if (!tipo) return null;
  const valor = typeof f.reward_value === "number" && f.reward_value > 0 ? `US$ ${Math.round(f.reward_value).toLocaleString("pt-BR")}` : "";
  return f.reward_type === "dinheiro" ? valor || "Prêmio: dinheiro" : valor ? `${tipo} · ${valor}` : `Prêmio: ${tipo.toLowerCase()}`;
}
