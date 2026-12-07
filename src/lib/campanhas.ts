// Campanhas do dono: juntam as cortesias (e, na etapa 2, os cupons de desconto) de uma mesma ação,
// como um influenciador, um sorteio ou um grupo. Regras puras aqui; o banco fica em src/server.
import { z } from "zod";

export const CANAIS = [
  { id: "instagram", nome: "Instagram" },
  { id: "influenciador", nome: "Influenciador" },
  { id: "whatsapp", nome: "WhatsApp" },
  { id: "youtube", nome: "YouTube" },
  { id: "tiktok", nome: "TikTok" },
  { id: "alunos", nome: "Alunos" },
  { id: "sorteio", nome: "Sorteio" },
  { id: "outro", nome: "Outro" },
] as const;
export type CanalId = (typeof CANAIS)[number]["id"];
export const nomeDoCanal = (id: string | null | undefined) => CANAIS.find((c) => c.id === id)?.nome ?? "Sem canal";

/** O id da campanha é o mesmo texto que vai no utm_campaign do link: minúsculas, números e hífen. */
export function idDaCampanha(nome: string): string {
  return nome.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
}

const data = z.union([z.literal(""), z.iso.date("Use uma data válida.")]).transform((v) => (v === "" ? null : v));

export const campanhaSchema = z.object({
  nome: z.string().trim().min(3, "Dê um nome de pelo menos 3 letras à campanha.").max(60, "Nome de até 60 letras."),
  canal: z.enum(CANAIS.map((c) => c.id) as [CanalId, ...CanalId[]], { error: "Escolha o canal." }),
  inicio: data,
  fim: data,
  anotacao: z.string().trim().max(200, "Anotação de até 200 letras.").default(""),
}).refine((c) => idDaCampanha(c.nome).length >= 3, { message: "O nome precisa ter pelo menos 3 letras ou números.", path: ["nome"] })
  .refine((c) => !c.inicio || !c.fim || c.inicio <= c.fim, { message: "O fim não pode vir antes do início.", path: ["fim"] });
export type CampanhaForm = z.output<typeof campanhaSchema>;

/** Link do site com a campanha marcada: as compras que vierem por ele aparecem na campanha. */
export function linkDaCampanha(siteUrl: string, c: { id: string; canal: string | null }, caminho = "/app/"): string {
  const u = new URL(caminho, siteUrl.endsWith("/") ? siteUrl : `${siteUrl}/`);
  u.searchParams.set("utm_source", c.canal ?? "outro");
  u.searchParams.set("utm_medium", "campanha");
  u.searchParams.set("utm_campaign", c.id);
  return u.toString();
}

/** Situação pelo período, com o dia de hoje vindo de quem chama ("AAAA-MM-DD"). */
export function situacaoDaCampanha(c: { inicio: string | null; fim: string | null }, hoje: string): "agendada" | "ativa" | "encerrada" {
  if (c.inicio && hoje < c.inicio) return "agendada";
  if (c.fim && hoje > c.fim) return "encerrada";
  return "ativa";
}

const email = z.email("Digite um e-mail válido.").max(160).transform((v) => v.toLowerCase());

/** Liberar uma pessoa à mão: o e-mail é obrigatório, porque é por ele que ela entra no app. */
export const pessoaSchema = z.object({
  nome: z.string().trim().max(60, "Nome de até 60 letras.").default(""),
  email,
  tel: z.string().transform((v) => v.replace(/\D/g, "").slice(0, 13)).default(""),
  campanha: z.string().trim().max(40).default(""),
  duracao: z.enum(["0", "24", "48", "168"]).default("0"),
  anotacao: z.string().trim().max(140, "Anotação de até 140 letras.").default(""),
});
export type PessoaForm = z.output<typeof pessoaSchema>;
