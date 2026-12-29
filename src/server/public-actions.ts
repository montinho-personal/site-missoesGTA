"use server";
import { createHash } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { canWrite, q } from "./db";
import { clientKey, rateLimit } from "./security";

export type FormState = { ok: boolean; message: string; errors?: Record<string, string>; values?: Record<string, string>; link?: { href: string; label: string } } | null;

const text = (max: number) => z.string().trim().max(max);
const BOT = "Não foi possível enviar. Tente novamente em instantes.";

/** Armadilhas simples contra robôs: campo isca e tempo mínimo de preenchimento. */
function looksAutomated(fd: FormData): boolean {
  if (String(fd.get("website") ?? "") !== "") return true;
  // A página avisa que já passou o tempo mínimo. Não se compara relógio: celular com a hora errada não pode ser barrado.
  return fd.get("t") !== "ok";
}

const submissionSchema = z.object({
  kind: z.enum(["descoberta", "correcao", "contato"]),
  name: text(80).optional(),
  email: z.union([z.literal(""), z.email().max(160)]).optional(),
  title: text(140).optional(),
  message: z.string().trim().min(20, "Conte um pouco mais (pelo menos 20 caracteres).").max(4000),
  where: text(300).optional(),
  evidence: z.union([z.literal(""), z.url().max(500).refine((u) => /^https?:\/\//.test(u), "Use um link http(s).")]).optional(),
  platform: text(40).optional(),
  ref: text(40).optional(),
  consent: z.literal("on", { error: "É preciso concordar para enviarmos." }),
});

// Em caso de erro devolvemos o que a pessoa digitou: ninguém deve reescrever um relato por causa de um campo.
const keep = (fd: FormData) => Object.fromEntries([...fd].filter(([k, v]) => typeof v === "string" && !["t", "website", "senha"].includes(k)).map(([k, v]) => [k, String(v).slice(0, 4000)]));

export async function submitToTeam(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = keep(fd);
  if (looksAutomated(fd)) return { ok: false, message: BOT, values };
  const parsed = submissionSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { ok: false, message: "Confira os campos destacados.", errors, values };
  }
  if (!(await canWrite())) return { ok: false, message: "O envio está indisponível neste ambiente de demonstração (sem banco de dados persistente).", values };
  const key = await clientKey();
  if (!(await rateLimit("submission", key, 5, 3600))) return { ok: false, message: "Você enviou várias mensagens em pouco tempo. Tente de novo mais tarde.", values };
  const d = parsed.data;
  await q(
    `insert into submissions (kind, name, email, payload, entry_id, ip_hash) values ($1, $2, $3, $4::text::jsonb, $5, $6)`,
    [d.kind, d.name || null, d.email || null, JSON.stringify({ title: d.title, message: d.message, where: d.where, evidence: d.evidence, platform: d.platform }), d.ref || null, key],
  );
  return { ok: true, message: d.kind === "contato" ? "Mensagem recebida. Obrigado por escrever." : "Recebido. Vamos apurar antes de publicar qualquer coisa, e o status vai refletir o que conseguirmos comprovar." };
}

const waitSchema = z.object({ email: z.email("Digite um e-mail válido.").max(160), consent: z.literal("on", { error: "É preciso concordar para avisarmos você." }), source: text(60).optional() });

export async function joinWaitlist(_prev: FormState, fd: FormData): Promise<FormState> {
  if (looksAutomated(fd)) return { ok: false, message: BOT };
  const parsed = waitSchema.safeParse(Object.fromEntries(fd));
  const values = keep(fd);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message, values };
  if (!(await canWrite())) return { ok: false, values, message: "A lista está indisponível neste ambiente de demonstração (sem banco de dados persistente)." };
  const key = await clientKey();
  if (!(await rateLimit("waitlist", key, 5, 3600))) return { ok: false, message: "Muitas tentativas. Tente de novo mais tarde." };
  await q(`insert into waitlist (email, source) values ($1, $2) on conflict (email) do nothing`, [parsed.data.email.toLowerCase(), parsed.data.source || null]);
  return { ok: true, message: "Pronto. Avisaremos você por e-mail quando o aplicativo estiver disponível, e só sobre isso." };
}

// Origem do comprador (UTM, clique de anúncio, site que mandou), validada campo a campo. Qualquer coisa fora disso é descartada.
const touchSchema = z.object({
  utm_source: z.string().max(120), utm_medium: z.string().max(120), utm_campaign: z.string().max(120), utm_content: z.string().max(120),
  utm_term: z.string().max(120), gclid: z.string().max(120), fbclid: z.string().max(120), ref: z.string().max(120), landing: z.string().max(120), at: z.string().max(10),
}).partial().strip();
const originSchema = z.object({ ultimo: touchSchema.optional(), primeiro: touchSchema.optional() }).strip();
function parseOrigin(raw: FormDataEntryValue | null): string | null {
  if (typeof raw !== "string" || !raw || raw.length > 3000) return null;
  try { const r = originSchema.safeParse(JSON.parse(raw)); return r.success && (r.data.ultimo || r.data.primeiro) ? JSON.stringify(r.data) : null; } catch { return null; }
}

const buySchema = z.object({ email: z.email("Digite um e-mail válido.").max(160), consent: z.literal("on", { error: "É preciso aceitar os termos para comprar." }), metodo: z.enum(["pix", "cartao"]).default("pix"), senha: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres.").max(100, "A senha pode ter no máximo 100 caracteres."), cupom: z.string().max(40).default("") });

/**
 * Abre um pedido. Pix (padrão): cria a cobrança pela API e leva o comprador para a página de acesso,
 * onde o QR Code aparece, sem login no Mercado Pago. Cartão: manda para a página do Mercado Pago.
 */
export async function startCheckout(_prev: FormState, fd: FormData): Promise<FormState> {
  const { saleConfig, createPreference, createPixPayment, cardPublicKey, cartaoLigado } = await import("./mercadopago");
  const { newOrderId } = await import("./licenses");
  const values = keep(fd);
  // Sem armadilha de robô aqui: um falso alarme custa uma venda, e um robô só geraria um Pix que ninguém paga. Bastam os limites abaixo.
  const sale = await saleConfig();
  if (!sale.enabled) return { ok: false, message: "A venda ainda não está aberta.", values };
  const parsed = buySchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) {
    // Todos os erros de uma vez, na ordem da tela, cada um no seu campo.
    const achados: Record<string, string> = {};
    for (const i of parsed.error.issues) achados[String(i.path[0])] ??= i.message;
    const errors = Object.fromEntries(["email", "senha", "cupom", "consent"].filter((k) => achados[k]).map((k) => [k, achados[k]]));
    return { ok: false, message: Object.keys(errors).length ? "Falta corrigir o que está marcado acima. Nada foi cobrado." : parsed.error.issues[0].message, errors, values };
  }
  const email = parsed.data.email.toLowerCase();
  // No celular, muita gente sai pela mesma conexão da operadora: o limite por endereço é folgado, e o apertado é por e-mail.
  const muitas = { ok: false as const, message: "Muitas tentativas em pouco tempo. Nada foi cobrado. Espere alguns minutos e tente de novo.", values };
  if (!(await rateLimit("checkout-email", createHash("sha256").update(email).digest("hex"), 15, 3600)) || !(await rateLimit("checkout", await clientKey(), 150, 3600))) { console.warn("[compra] limite de tentativas"); return muitas; }
  // Cupom: o preço sai sempre daqui, conferido no banco, nunca do que a tela mandou.
  let cents = sale.cents, couponCode: string | null = null;
  if (parsed.data.cupom.trim()) {
    const { avaliarCupom } = await import("./cupons");
    const c = await avaliarCupom(parsed.data.cupom, sale.cents);
    if (!c.ok) return { ok: false, message: c.message, errors: { cupom: c.message }, values };
    cents = c.cents; couponCode = c.code;
  }
  const id = newOrderId();
  // Conta. Quem já comprou não paga de novo. Quem tem cortesia ou teste segue comprando, mas a senha dele só muda pelo
  // link do e-mail (senão, qualquer um abriria um pedido com o e-mail alheio e entraria no app). Sem nenhum acesso, vale a
  // senha digitada agora, mesmo que a pessoa tenha criado outra numa compra que não terminou.
  const { activeLicenseFor, hasActivePurchase, setPassword, verifyLogin } = await import("./accounts");
  if (await hasActivePurchase(email)) {
    return (await verifyLogin(email, parsed.data.senha))
      ? { ok: false, message: "Este e-mail já comprou o app, não precisa pagar de novo. Entre com o e-mail e a senha. Quer dar de presente? Use o e-mail da outra pessoa.", link: { href: `${await (await import("./access")).appUrl()}/acesso`, label: "Entrar no app" }, values }
      : { ok: false, message: "Este e-mail já comprou o app, não precisa pagar de novo. Se não lembra a senha, crie uma nova.", link: { href: "/conta/esqueci-senha/", label: "Criar uma senha nova" }, values };
  }
  if (!(await activeLicenseFor(email))) await setPassword(email, parsed.data.senha);
  await q(`insert into orders (id, email, amount_cents, attribution, coupon_code, list_cents) values ($1, $2, $3, $4::text::jsonb, $5, $6)`, [id, email, cents, parseOrigin(fd.get("origem")), couponCode, couponCode ? sale.cents : null]);
  const fail = { ok: false as const, message: "Não foi possível abrir o pagamento agora. Nada foi cobrado. Tente de novo em instantes.", values };
  // Cartão ou conta do Mercado Pago (ligado pelo Montinho em 29/12/2026): a pessoa paga na página do Mercado Pago.
  if (parsed.data.metodo === "cartao" && cartaoLigado()) {
    if (cardPublicKey()) redirect(`/app/cartao/?pedido=${id}`);
    let url: string;
    try { url = await createPreference({ id, email, cents }); } catch (e) { console.error(`[compra] cartão não abriu, pedido ${id}: ${(e as Error).message}`); return fail; }
    redirect(url);
  }
  try {
    const pix = await createPixPayment({ id, email, cents });
    await q(`update orders set payment_id = $2, pix_qr = $3, pix_qr_b64 = $4, pix_expires_at = $5 where id = $1`, [id, pix.paymentId, pix.qr, pix.qrB64, pix.expiresAt]);
  } catch (e) { console.error(`[compra] Pix não abriu, pedido ${id}: ${(e as Error).message}`); return fail; }
  redirect(`/app/acesso/?pedido=${id}`);
}

const forgotSchema = z.object({ email: z.email("Digite um e-mail válido.").max(160) });

/** "Esqueci a senha" pelo site: manda o link de nova senha. A resposta é a mesma para qualquer e-mail. */
export async function forgotPassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const values = keep(fd);
  if (looksAutomated(fd)) return { ok: false, message: BOT, values };
  const parsed = forgotSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message, values };
  const email = parsed.data.email.toLowerCase();
  if (!(await rateLimit("esqueci", await clientKey(), 40, 3600)) || !(await rateLimit("esqueci-email", createHash("sha256").update(email).digest("hex"), 5, 3600))) return { ok: false, message: "Muitos pedidos. Tente de novo daqui a pouco.", values };
  const { accountExists, activeLicenseFor, newResetToken } = await import("./accounts");
  if ((await accountExists(email)) || (await activeLicenseFor(email))) {
    const { resetEmail } = await import("./access");
    const { sendEmail } = await import("./email");
    const { abs } = await import("@/lib/site");
    await sendEmail({ to: email, ...resetEmail(abs(`/conta/nova-senha/?t=${await newResetToken(email)}`)) });
  }
  return { ok: true, message: "Se este e-mail tiver compra ou conta, o link para criar a senha chega em instantes. Olhe também a caixa de spam." };
}

const newPassSchema = z.object({ t: z.string().regex(/^[a-f0-9]{48}$/), senha: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres.").max(100), senha2: z.string() });

/** Cria ou troca a senha com o link do e-mail (vale 1 hora, uma vez só). */
export async function resetPassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const parsed = newPassSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].path[0] === "t" ? "Este link não vale mais. Peça um novo em “Esqueci a senha”." : parsed.error.issues[0].message };
  if (parsed.data.senha !== parsed.data.senha2) return { ok: false, message: "As duas senhas não são iguais." };
  const { redeemResetToken } = await import("./accounts");
  const email = await redeemResetToken(parsed.data.t, parsed.data.senha);
  if (!email) return { ok: false, message: "Este link venceu ou já foi usado. Peça um novo em “Esqueci a senha”." };
  return { ok: true, message: email };
}

export type CupomPreview = { ok: true; code: string; cents: number; priceLabel: string; descontoLabel: string } | { ok: false; message: string } | null;

/** Mostra o preço com o cupom antes de gerar o Pix. Só mostra: quem cobra confere de novo em startCheckout. */
export async function conferirCupom(_prev: CupomPreview, fd: FormData): Promise<CupomPreview> {
  const raw = String(fd.get("cupom") ?? "").slice(0, 40);
  if (!raw.trim()) return null;
  if (!(await rateLimit("cupom", await clientKey(), 150, 3600))) return { ok: false, message: "Muitas tentativas. Tente de novo mais tarde." };
  const { saleConfig } = await import("./mercadopago");
  const sale = await saleConfig();
  if (!sale.enabled) return { ok: false, message: "A venda ainda não está aberta." };
  const { avaliarCupom } = await import("./cupons");
  const { brl } = await import("@/lib/cupons");
  const c = await avaliarCupom(raw, sale.cents);
  return c.ok ? { ok: true, code: c.code, cents: c.cents, priceLabel: brl(c.cents), descontoLabel: brl(c.descontoCents) } : c;
}
