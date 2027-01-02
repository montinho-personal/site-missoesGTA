// Contador próprio de acessos do site (pedido do dono em 02/01/2027): quantas visitas e quantas páginas vistas, por dia,
// página e origem. Contagem anônima, com ou sem o "Aceitar": só números, nada que identifique a pessoa.
// Regras puras; o banco fica em /api/pagina-vista/ e na tela /admin/relatorios/.
import { z } from "zod";

const parte = (max: number) => z.string().trim().toLowerCase().max(max).regex(/^[a-z0-9._-]*$/).catch("");

/** Caminho sem parâmetros, sempre com barra no fim: "/gta-6/veiculos/". */
export const caminhoLimpo = (c: string) => { const s = c.trim().toLowerCase().split(/[?#]/)[0]; return s.endsWith("/") ? s : `${s}/`; };

export const acessoSchema = z.object({
  pagina: z.string().max(140).transform(caminhoLimpo).pipe(z.string().max(120).regex(/^\/[a-z0-9/_.-]*$/)),
  /** Verdadeiro na primeira página da visita. */
  visita: z.boolean().catch(false),
  source: parte(60),
  medium: parte(60),
});
export type Acesso = z.output<typeof acessoSchema>;
export type Origem = { source: string; medium: string };

const BUSCAS: [RegExp, string][] = [[/(^|\.)google\./, "google"], [/(^|\.)bing\.com$/, "bing"], [/(^|\.)duckduckgo\.com$/, "duckduckgo"], [/(^|\.)yahoo\./, "yahoo"], [/(^|\.)ecosia\.org$/, "ecosia"], [/(^|\.)brave\.com$/, "brave"]];
const REDES: [RegExp, string][] = [[/(^|\.)instagram\.com$/, "instagram"], [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "facebook"], [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"], [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "x"], [/(^|\.)tiktok\.com$/, "tiktok"], [/(^|\.)whatsapp\.com$/, "whatsapp"]];
const IAS: [RegExp, string][] = [[/(^|\.)(chatgpt\.com|openai\.com)$/, "chatgpt"], [/(^|\.)perplexity\.ai$/, "perplexity"], [/(^|\.)gemini\.google\.com$/, "gemini"], [/(^|\.)copilot\.microsoft\.com$/, "copilot"], [/(^|\.)claude\.ai$/, "claude"]];

/** Site que mandou a pessoa para cá, sem link rastreável. Vazio = veio direto (ou o navegador não contou). */
export function origemDoSite(host: string): Origem {
  const h = host.trim().toLowerCase().replace(/^www\./, "");
  if (!h) return { source: "", medium: "" };
  if (h.endsWith("missoessecretasgta.com.br")) return h.startsWith("app.") ? { source: "app", medium: "" } : { source: "", medium: "" };
  if (/mercadopago|mercadolivre|mercadolibre/.test(h)) return { source: "pagamento", medium: "volta" };
  for (const [re, nome] of IAS) if (re.test(h)) return { source: "ia", medium: nome };
  for (const [re, nome] of BUSCAS) if (re.test(h)) return { source: nome, medium: "organico" };
  for (const [re, nome] of REDES) if (re.test(h)) return { source: nome, medium: "sem-link" };
  return { source: "outro-site", medium: h.replace(/[^a-z0-9._-]/g, "").slice(0, 60) };
}

/** Origem de uma chegada: link rastreável primeiro, depois clique de anúncio, depois o site que mandou. */
export function origemDoAcesso(p: URLSearchParams, hostDeOrigem: string): Origem {
  const limpa = (v: string | null) => parte(60).parse(v ?? "");
  const source = limpa(p.get("utm_source"));
  if (source) return { source, medium: limpa(p.get("utm_medium")) };
  if (p.get("gclid")) return { source: "google-ads", medium: "" };
  if (p.get("fbclid")) return { source: "instagram-ou-facebook", medium: "" };
  return origemDoSite(hostDeOrigem);
}

const maiuscula = (s: string) => (s === "x" ? "X" : s.charAt(0).toUpperCase() + s.slice(1));

/** Nome que o painel mostra. O mesmo para visita e para venda, senão as duas colunas não casam. */
export function nomeDaOrigem(o: Origem): string {
  if (!o.source) return "Direto ou não identificado";
  if (o.source === "google-ads") return "Google Ads";
  if (o.source === "instagram-ou-facebook") return "Instagram ou Facebook, sem link rastreado";
  if (o.source === "pagamento") return "Volta do pagamento";
  if (o.source === "ia") return `Assistente de IA (${o.medium})`;
  if (o.source === "outro-site") return `Outro site (${o.medium})`;
  if (o.medium === "organico") return `${maiuscula(o.source)} (busca)`;
  if (o.medium === "sem-link") return `${maiuscula(o.source)}, sem link rastreado`;
  if (o.source === "email") return `Nosso e-mail${o.medium ? ` (${o.medium})` : ""}`;
  if (o.source === "site" || o.source === "app") return `Nosso ${o.source}${o.medium ? ` (${o.medium})` : ""}`;
  return [o.source, o.medium].filter(Boolean).join(" / ");
}

/** Parte do site a que a página pertence, para o filtro: "/", "/app/", "/gta-6/veiculos/". */
export function secaoDaPagina(pagina: string): string {
  const p = pagina.split("/").filter(Boolean);
  if (p.length === 0) return "/";
  if (p[0] === "gta-6") return p.length === 1 ? "/gta-6/" : `/gta-6/${p[1]}/`;
  return `/${p[0]}/`;
}
export const nomeDaSecao = (s: string) => (s === "/" ? "Página inicial" : s === "/app/" ? "Páginas do app (venda, acesso, ajuda)" : s);
