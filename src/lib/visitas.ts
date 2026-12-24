// Visitas por link rastreável (UTM). Só a contagem por dia, origem, campanha e página: nada que identifique a pessoa.
// Pedido do dono em 10/12/2026: saber quantas pessoas chegam por cada vídeo do YouTube e por cada link de campanha.
import { z } from "zod";

const parte = (max: number) =>
  z.string().trim().toLowerCase().max(max).regex(/^[a-z0-9._-]*$/, "só letras, números, ponto, hífen e sublinhado");

/** O que o navegador manda: a origem do link e a página onde a pessoa chegou (sem endereço completo nem parâmetros). */
export const visitaSchema = z.object({
  utm_source: parte(60).min(1),
  utm_medium: parte(60).default(""),
  utm_campaign: parte(80).default(""),
  landing: z.string().trim().toLowerCase().max(120).regex(/^\/[a-z0-9/_.-]*$/, "caminho inválido"),
});
export type Visita = z.output<typeof visitaSchema>;

/** Monta a visita a partir dos parâmetros do endereço. Sem utm_source, não é link rastreável e não conta. */
export function visitaDoEndereco(params: URLSearchParams, caminho: string): Visita | null {
  const r = visitaSchema.safeParse({
    utm_source: params.get("utm_source") ?? "",
    utm_medium: params.get("utm_medium") ?? "",
    utm_campaign: params.get("utm_campaign") ?? "",
    landing: caminho,
  });
  return r.success ? r.data : null;
}

/** Chave para contar uma vez por aba: recarregar a página não soma de novo. */
export const chaveDaVisita = (v: Visita) => `gs:visita:${v.utm_source}|${v.utm_medium}|${v.utm_campaign}|${v.landing}`;

/** Rótulo curto para o painel: "youtube / video". */
export const rotuloDaOrigem = (v: { utm_source: string; utm_medium: string }) => [v.utm_source, v.utm_medium].filter(Boolean).join(" / ");

/** O app fica em outro endereço e manda as chegadas dele para cá: o caminho ganha "app:" na frente, para o painel separar site e app. */
export const ORIGEM_DO_APP = "https://app.missoessecretasgta.com.br";
export const caminhoPorOrigem = (origem: string | null, caminho: string) => (origem === ORIGEM_DO_APP ? `app:${caminho}` : caminho);

/**
 * Quem toca num Story do Instagram já viu o segredo no vídeo: na página de chegada, o aviso de spoiler
 * não precisa cobrir o conteúdo (decisão do dono em 24/12/2026). Só vale para utm_source=instagram
 * com utm_medium=stories; bio, Reels, Google e o resto seguem com a proteção.
 */
export function chegouPelosStories(p: URLSearchParams): boolean {
  return (p.get("utm_source") ?? "").trim().toLowerCase() === "instagram" && (p.get("utm_medium") ?? "").trim().toLowerCase() === "stories";
}
