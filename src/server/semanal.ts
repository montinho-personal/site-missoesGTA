import "server-only";
import { randomBytes } from "node:crypto";
import { q } from "./db";
import { appUrl } from "./access";
import { sendEmail } from "./email";
import { site } from "@/lib/site";
import { EDICOES, edicaoDaVez, semanalEmail } from "@/lib/semanal";

/** Lembretes e semanal juntos, em 24 horas. O resto da cota do serviço fica para compra e senha, que vêm primeiro. */
const POR_DIA = 80, POR_VEZ = 20;
const tokenOk = (t: string) => /^[a-f0-9]{48}$/.test(t);

/**
 * Manda a edição liberada a quem comprou o app, 20 por vez, na conferência de cada 10 minutos.
 * Travas: edição com "liberado"; só compra com acesso ativo há mais de um dia; uma vez por pessoa e por edição; nunca a quem saiu da lista.
 */
export async function enviarSemanal(): Promise<number> {
  const e = process.env.SEMANAL_TESTE ? EDICOES[0] : edicaoDaVez(new Date());
  if (!e) return 0;
  const inicio = Date.now();
  const [{ n: hoje }] = await q<{ n: number }>(`select ((select count(*) from email_sends where sent_at > now() - interval '24 hours') + (select count(*) from orders where pix_reminder_at > now() - interval '24 hours'))::int as n`);
  const fila = await q<{ email: string }>(
    `select distinct lower(l.email) as email from licenses l
      where l.origin = 'compra' and l.status = 'ativa' and l.email is not null and l.created_at < now() - interval '1 day'
        and not exists (select 1 from email_optouts x where x.email = lower(l.email))
        and not exists (select 1 from email_sends s where s.edition = $1 and s.email = lower(l.email))
      order by 1`, [e.dia]);
  if (!fila.length) return 0;
  const app = await appUrl(), vez = fila.slice(0, Math.max(0, Math.min(POR_VEZ, POR_DIA - hoje)));
  let enviados = 0, recusados = 0, falhas = 0;
  for (const { email } of vez) {
    if (Date.now() - inicio > 20_000) break;
    const t = randomBytes(24).toString("hex");
    // Marca antes de mandar: duas conferências ao mesmo tempo nunca mandam dois.
    if (!(await q(`insert into email_sends (edition, email, token) values ($1, $2, $3) on conflict do nothing returning token`, [e.dia, email, t])).length) continue;
    const r = await sendEmail({
      to: email, ...semanalEmail(e, `${site.url}/sair-da-lista/?t=${t}`, app), idem: `semanal-${t}`,
      from: process.env.EMAIL_FROM_NOVIDADES || "Missões Secretas GTA 6 <novidades@missoessecretasgta.com.br>",
      headers: { "List-Unsubscribe": `<${site.url}/api/sair-da-lista/?t=${t}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    });
    if (r.ok) enviados++;
    else if (/\((400|422)\)/.test(r.error)) recusados++; // endereço inválido: fica marcado, não adianta repetir
    else { falhas++; await q(`delete from email_sends where token = $1`, [t]); break; } // cota ou serviço fora do ar: tenta na próxima
  }
  // Só números, nunca e-mails: é daqui que sai o relatório.
  const [s] = await q<{ total: number; saidas: number }>(`select (select count(*) from email_sends where edition = $1)::int as total, (select count(*) from email_optouts)::int as saidas`, [e.dia]);
  console.warn(`[semanal] ${e.dia}: fila ${fila.length}, enviados ${enviados}, recusados ${recusados}, falhas ${falhas}; total ${s.total}, fora da lista ${s.saidas}`);
  return enviados;
}

/** O link vale para sempre e só serve para sair da lista. */
export async function linkDeSaida(t: string): Promise<"valido" | "fora" | null> {
  if (!tokenOk(t)) return null;
  const [r] = await q<{ fora: boolean }>(`select exists (select 1 from email_optouts x where x.email = s.email) as fora from email_sends s where s.token = $1`, [t]);
  return r ? (r.fora ? "fora" : "valido") : null;
}
export async function sairDaLista(t: string): Promise<boolean> {
  if (!tokenOk(t)) return false;
  await q(`insert into email_optouts (email) select email from email_sends where token = $1 on conflict do nothing`, [t]);
  return (await linkDeSaida(t)) === "fora";
}
