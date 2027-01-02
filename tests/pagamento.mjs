// Teste da venda com um Mercado Pago SIMULADO (não fala com o Mercado Pago de verdade).
// Sobe um servidor falso da API, o site apontado para ele, e percorre: compra, aviso de pagamento,
// código de acesso, validação pelo aplicativo, cortesia e revogação.
// Uso: o build precisa das mesmas variáveis, porque /app/ é gerada no build:
//   DATABASE_URL=... MP_ACCESS_TOKEN=x MP_WEBHOOK_SECRET=x npm run build && DATABASE_URL=... node tests/pagamento.mjs
import http from "node:http";
import { createHmac } from "node:crypto";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const PORT = 3300, FAKE = 3399, BASE = `http://localhost:${PORT}`, SECRET = "segredo-de-teste", ADMIN = "senha-de-teste-123";
const results = []; const ok = (n, p, d = "") => { results.push(p); console.log(`${p ? "PASS" : "FAIL"}  ${n}${d ? "  — " + d : ""}`); };

const pagamentos = new Map(); let preferencia = null; let pix = null; let cartao = null; let pixCount = 0; const emails = []; const queda = { mp: 0, email: 0 }; // próximas N respostas com erro 500
const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const fake = http.createServer((req, res) => {
  let body = ""; req.on("data", (c) => (body += c)); req.on("end", () => {
    res.setHeader("Content-Type", "application/json");
    if (req.url === "/emails" && queda.email > 0) { queda.email--; res.statusCode = 500; return res.end("{}"); }
    if (req.method === "GET" && queda.mp > 0) { queda.mp--; res.statusCode = 500; return res.end('{"message":"falhou"}'); }
    if (req.method === "POST" && req.url === "/emails") { emails.push({ ...JSON.parse(body), auth: req.headers.authorization }); return res.end(JSON.stringify({ id: "email-" + emails.length })); }
    if (req.method === "POST" && req.url === "/checkout/preferences") {
      preferencia = { ...JSON.parse(body), auth: req.headers.authorization };
      return res.end(JSON.stringify({ id: "pref-1", init_point: `${BASE}/app/acesso/?pedido=${preferencia.external_reference}` }));
    }
    if (req.method === "POST" && req.url === "/v1/payments" && JSON.parse(body).token) {
      cartao = { ...JSON.parse(body), idem: req.headers["x-idempotency-key"] };
      const id = String(440 + (++pixCount));
      const recusado = cartao.token === "tok-recusado";
      const pay = { id: Number(id), status: recusado ? "rejected" : "approved", status_detail: recusado ? "cc_rejected_insufficient_amount" : "accredited", external_reference: cartao.external_reference, transaction_amount: cartao.transaction_amount, currency_id: "BRL" };
      pagamentos.set(id, pay);
      return res.end(JSON.stringify(pay));
    }
    if (req.method === "POST" && req.url === "/v1/payments") {
      pix = { ...JSON.parse(body), auth: req.headers.authorization, idem: req.headers["x-idempotency-key"] };
      const id = String(330 + (++pixCount));
      pagamentos.set(id, { id: Number(id), status: "pending", external_reference: pix.external_reference, transaction_amount: pix.transaction_amount, currency_id: "BRL" });
      return res.end(JSON.stringify({ id: Number(id), status: "pending", point_of_interaction: { transaction_data: { qr_code: "00020126PIXCOPIAECOLA" + id, qr_code_base64: PNG } } }));
    }
    if (req.url.startsWith("/v1/payments/search?")) {
      const ref = new URL(req.url, "http://x").searchParams.get("external_reference");
      return res.end(JSON.stringify({ results: [...pagamentos.values()].filter((p) => p.external_reference === ref) }));
    }
    const m = /^\/v1\/payments\/(\d+)$/.exec(req.url);
    if (m && pagamentos.has(m[1])) return res.end(JSON.stringify(pagamentos.get(m[1])));
    res.statusCode = 404; res.end("{}");
  });
}).listen(FAKE);

const env = { ...process.env, PORT: String(PORT), MP_API_BASE: `http://localhost:${FAKE}`, MP_ACCESS_TOKEN: "TEST-token", MP_WEBHOOK_SECRET: SECRET, MP_PUBLIC_KEY: "", CARTAO_LIGADO: "1", SEMANAL_TESTE: "1", LEMBRETE_RETROATIVO_ATE: "2026-01-01T00:00:00Z", RESEND_API_KEY: "re_teste", RESEND_API_BASE: `http://localhost:${FAKE}`, APP_SITE_KEY: "chave-app-teste", ADMIN_PASSWORD: ADMIN, SESSION_SECRET: "0123456789abcdef0123456789abcdef", NEXT_PUBLIC_SITE_URL: BASE };
const server = spawn("npx", ["next", "start", "-p", String(PORT)], { env, stdio: "ignore", detached: true });
// Encerra o grupo inteiro: um servidor esquecido regrava páginas antigas por cima do próximo build.
const fim = (code) => { try { process.kill(-server.pid); } catch {} fake.close(); process.exit(code); };
for (let i = 0; i < 40; i++) { try { if ((await fetch(BASE + "/robots.txt")).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }

const aviso = (id, { assinatura = true } = {}) => {
  const ts = String(Date.now()), rid = "req-" + id;
  const v1 = createHmac("sha256", assinatura ? SECRET : "errado").update(`id:${id};request-id:${rid};ts:${ts};`).digest("hex");
  return fetch(`${BASE}/api/mercadopago/webhook/?data.id=${id}&type=payment`, { method: "POST", headers: { "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": rid, "content-type": "application/json" }, body: JSON.stringify({ type: "payment", data: { id } }) });
};
let page;
const gera = async () => { const antes = page.url(); await page.getByRole("button", { name: "Gerar código" }).click(); await page.waitForURL((u) => u.toString() !== antes && /lote=|erro=/.test(u.toString())); };
const valida = async (codigo) => (await (await fetch(`${BASE}/api/acesso/validar/`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ codigo, aparelho: "aparelho-teste-01" }) })).json()).valido;
const confere = (chave, aparelho, key = "chave-app-teste") => fetch(`${BASE}/api/acesso/conferir/`, { method: "POST", headers: { "content-type": "application/json", ...(key ? { authorization: `Bearer ${key}` } : {}) }, body: JSON.stringify({ chave, aparelho }) });
const compacto = (c) => c.replace(/[^A-Z0-9]/gi, "").toUpperCase();

const sql = (await import("postgres")).default(process.env.DATABASE_URL, { max: 1, onnotice: () => {} });
try {
  const browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  // Venda pausada por padrão: ninguém compra antes de o dono abrir.
  await page.goto(BASE + "/app/", { waitUntil: "networkidle" });
  ok("venda começa pausada: sem botão de compra", (await page.getByRole("button", { name: /Comprar por/ }).count()) === 0 && /Quero ser avisado/.test(await page.locator("main").innerText()));
  await page.goto(BASE + "/admin/login/");
  await page.getByLabel("Senha").fill(ADMIN);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(/\/admin\/$/);
  await page.goto(BASE + "/admin/acessos/");
  ok("painel mostra a venda pausada", /Venda pausada/.test(await page.locator("body").innerText()));
  await page.getByRole("button", { name: "Abrir a venda" }).click();
  await page.waitForURL(/erro_venda=1/);
  await page.getByLabel(/Confirmo que o caminho inteiro funciona/).check();
  await page.getByRole("button", { name: "Abrir a venda" }).click();
  await page.waitForSelector("text=Venda aberta");
  await page.goto(BASE + "/app/", { waitUntil: "networkidle" });
  ok("sem preço no painel, vale o preço de lançamento de R$ 4,20", /R\$\s4,20/.test(await page.locator("main").innerText()) && (await page.getByRole("button", { name: /Comprar por R\$\s4,20/ }).count()) === 1);
  await page.goto(BASE + "/admin/acessos/");
  await page.getByLabel(/Preço do aplicativo/).fill("19,90");
  await page.getByRole("button", { name: "Salvar preço" }).click();
  await page.waitForSelector("text=Venda aberta: R$");
  ok("dono troca o preço no painel e a página acompanha", true);
  // A página do app é atualizada em segundo plano depois da troca de preço: espera a versão nova.
  for (let i = 0; i < 10; i++) { await page.goto(BASE + "/app/?utm_source=teste&utm_medium=bio&utm_campaign=origem-da-compra", { waitUntil: "load" }); if (await page.getByRole("button", { name: /Comprar por R\$\s19,90 no Pix/ }).count()) break; await page.waitForTimeout(700); }
  ok("página do app mostra o preço configurado", /R\$\s19,90/.test(await page.locator("main").innerText()));
  ok("botão de compra no lugar da lista de aviso", (await page.getByRole("button", { name: /Comprar por/ }).count()) === 1);

  // Pix direto: QR Code no site, sem login no Mercado Pago, liberação mesmo sem o aviso chegar
  await page.getByLabel("Seu e-mail").fill("pix@example.com");
  await page.getByLabel("Crie uma senha").fill("senha-forte-1");
  await page.locator("#avise-me").getByRole("checkbox").check();
  await page.waitForTimeout(2600);
  await page.getByRole("button", { name: /Comprar por R\$\s19,90 no Pix/ }).click();
  await page.waitForURL(/\/app\/acesso\/\?pedido=/);
  const pedidoPix = new URL(page.url()).searchParams.get("pedido");
  ok("Pix criado pela API com valor, referência, aviso e validade", pix?.transaction_amount === 19.9 && pix.payment_method_id === "pix" && pix.external_reference === pedidoPix && pix.notification_url.endsWith("/api/mercadopago/webhook/") && /-03:00$/.test(pix.date_of_expiration) && pix.idem === `pix-${pedidoPix}` && pix.auth === "Bearer TEST-token");
  const telaPix = await page.locator("main").innerText();
  ok("página de acesso mostra QR Code e copia e cola, sem código ainda", /Falta só o Pix/i.test(telaPix) && (await page.getByAltText("QR Code do Pix").count()) === 1 && (await page.locator("#pix-code").inputValue()).startsWith("00020126PIXCOPIAECOLA") && !/MS6-/.test(telaPix));
  const idPix = String(330 + pixCount);
  pagamentos.set(idPix, { ...pagamentos.get(idPix), status: "approved" });
  await page.waitForFunction(() => /MS6-/.test(document.querySelector("main")?.innerText ?? ""), null, { timeout: 15000 }).catch(() => {});
  const codigoPix = /MS6-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}/.exec(await page.locator("main").innerText())?.[0];
  ok("Pix pago: a página se atualiza sozinha e mostra o código, mesmo sem o aviso", Boolean(codigoPix) && (await valida(codigoPix)) === true, codigoPix ?? "");
  const abrir = await page.getByRole("link", { name: "Abrir o app" }).getAttribute("href");
  ok("tela de obrigado tem o botão que abre o app já liberado", abrir === `https://app.missoessecretasgta.com.br/entrar?chave=${compacto(codigoPix)}&utm_source=site&utm_medium=obrigado&utm_campaign=acesso_app` && /Seu acesso está liberado/.test(await page.locator("main").innerText()), abrir);
  const conf = emails.find((e) => e.to[0] === "pix@example.com");
  ok("e-mail de confirmação sai uma vez, com valor e o botão que abre o app (com a origem: e-mail)", Boolean(conf) && /Compra confirmada/.test(conf.subject) && conf.html.includes(`entrar?chave=${compacto(codigoPix)}`) && /utm_source=email/.test(conf.html) && /R\$\s19,90/.test(conf.html) && conf.auth === "Bearer re_teste" && emails.filter((e) => e.to[0] === "pix@example.com").length === 1);
  await page.reload({ waitUntil: "load" });
  ok("recarregar não manda o e-mail de novo", emails.filter((e) => e.to[0] === "pix@example.com").length === 1 && /Mandamos a confirmação para pi•••@example.com/.test(await page.locator("main").innerText()));
  ok("conferência do app exige a chave entre servidores", (await confere(codigoPix, "cel-1-aaaaaaaa", "")).status === 401 && (await confere(codigoPix, "cel-1-aaaaaaaa", "errada")).status === 401);
  const c = async (ap) => (await confere(compacto(codigoPix), ap)).json();
  // o 1º aparelho já entrou acima (aparelho-teste-01); cabem 5 por dentro (o cliente lê "até 3 celulares")
  const [d2, d3, d4, d5, d6, d2b] = [await c("cel-2-bbbbbbbb"), await c("cel-3-cccccccc"), await c("cel-4-dddddddd"), await c("cel-5-eeeeeeee"), await c("cel-6-ffffffff"), await c("cel-2-bbbbbbbb")];
  ok("uma compra vale para 5 aparelhos por dentro (o 6º é recusado, quem entrou continua)", d2.valido && d3.valido && d4.valido && d5.valido && d6.valido === false && d6.motivo === "esgotado" && d2b.valido, JSON.stringify([d2, d3, d4, d5, d6, d2b]));
  ok("e-mail fala em até 3 celulares", conf.html.includes("até 3 celulares"));
  ok("chave que não existe responde 'inexistente', sem nenhum dado", JSON.stringify(await (await confere("MS6ZZZZZZZZZZZZ", "cel-1-aaaaaaaa")).json()) === '{"valido":false,"motivo":"inexistente"}');
  const link = async (email) => (await fetch(`${BASE}/api/acesso/enviar-link/`, { method: "POST", headers: { "content-type": "application/json", origin: "https://app.missoessecretasgta.com.br" }, body: JSON.stringify({ email }) }));
  const antes = emails.length;
  const r1 = await link("PIX@example.com"), r2 = await link("ninguem@example.com");
  ok("'Já comprei' manda o link só para quem comprou, com a mesma resposta para todos", (await r1.json()).ok && (await r2.json()).ok && emails.length === antes + 1 && emails.at(-1).to[0] === "pix@example.com" && emails.at(-1).html.includes(`entrar?chave=${compacto(codigoPix)}`) && r1.headers.get("access-control-allow-origin") === "https://app.missoessecretasgta.com.br");
  const doApp = await Promise.all(Array.from({ length: 8 }, (_, i) => fetch(`${BASE}/api/acesso/enviar-link/`, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer chave-app-teste" }, body: JSON.stringify({ email: `cliente${i}@example.com` }) }).then((r) => r.status)));
  ok("'Já comprei' pelo servidor do app não esbarra no limite por endereço", doApp.every((st) => st === 200), doApp.join(","));
  // Conta: entrar no app com e-mail e senha
  const entra = (email, senha, aparelho = "cel-2-bbbbbbbb", key = "chave-app-teste") => fetch(`${BASE}/api/acesso/entrar/`, { method: "POST", headers: { "content-type": "application/json", ...(key ? { authorization: `Bearer ${key}` } : {}) }, body: JSON.stringify({ email, senha, aparelho }) }).then((r) => r.status === 401 ? { status: 401 } : r.json());
  const ok1 = await entra("PIX@example.com", "senha-forte-1"), errada = await entra("pix@example.com", "outra-senha"), semConta = await entra("ninguem@example.com", "senha-forte-1"), semK = await entra("pix@example.com", "senha-forte-1", "cel-2-bbbbbbbb", "");
  ok("app entra com e-mail e senha e recebe a chave; senha errada e conta inexistente dão o mesmo 'senha'", ok1.valido === true && ok1.chave === compacto(codigoPix) && errada.motivo === "senha" && semConta.motivo === "senha" && semK.status === 401, JSON.stringify([ok1, errada, semConta]));
  // esqueci a senha: link por e-mail, página de nova senha, entrar com a nova
  const antesReset = emails.length;
  await fetch(`${BASE}/api/acesso/esqueci-senha/`, { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer chave-app-teste" }, body: JSON.stringify({ email: "pix@example.com" }) });
  const resetMail = emails[antesReset];
  const resetUrl = /href="([^"]*\/conta\/nova-senha\/\?t=[a-f0-9]{48})"/.exec(resetMail?.html ?? "")?.[1];
  ok("'Esqueci a senha' manda o link de nova senha", Boolean(resetUrl) && /Crie sua senha/.test(resetMail.subject), resetUrl ?? "");
  await page.goto(resetUrl.replace(/^https?:\/\/[^/]+/, BASE), { waitUntil: "load" });
  await page.getByLabel("Nova senha").fill("senha-nova-22");
  await page.getByLabel("Repita a senha").fill("senha-nova-22");
  await page.getByRole("button", { name: "Salvar a senha" }).click();
  await page.getByText("Senha criada.").waitFor();
  ok("nova senha vale e a antiga deixa de valer", (await entra("pix@example.com", "senha-nova-22")).valido === true && (await entra("pix@example.com", "senha-forte-1")).motivo === "senha");
  await page.goto(resetUrl.replace(/^https?:\/\/[^/]+/, BASE), { waitUntil: "load" });
  ok("o link de nova senha vale uma vez só", /venceu ou já foi usado/.test(await page.locator("main").innerText()));
  const cod6 = /(\d{3}) (\d{3})<\/span>/.exec(emails.filter((e) => /Seu link para entrar/.test(e.subject)).at(-1).html);
  const seis = cod6 ? cod6[1] + cod6[2] : "";
  const confirma = (codigo, aparelho = "cel-2-bbbbbbbb", key = "chave-app-teste") => fetch(`${BASE}/api/acesso/confirmar-codigo/`, { method: "POST", headers: { "content-type": "application/json", ...(key ? { authorization: `Bearer ${key}` } : {}) }, body: JSON.stringify({ email: "pix@example.com", codigo, aparelho }) }).then((r) => r.status === 401 ? { status: 401 } : r.json());
  const errado = await confirma(seis === "000000" ? "111111" : "000000"), semChave = await confirma(seis, "cel-2-bbbbbbbb", ""), certo = await confirma(seis), denovo = await confirma(seis);
  ok("iPhone: código de 6 dígitos do e-mail devolve a chave uma vez só", seis.length === 6 && errado.valido === false && semChave.status === 401 && certo.valido === true && certo.chave === compacto(codigoPix) && denovo.valido === false, JSON.stringify([seis, errado, certo, denovo]));

  // Cartão ou conta do Mercado Pago: a pessoa vai para a página do Mercado Pago e volta com o número do pagamento
  const compraNoCartao = async (email) => {
    await page.goto(BASE + "/app/", { waitUntil: "load" });
    await page.getByLabel("Seu e-mail").fill(email);
    await page.getByLabel("Crie uma senha").fill("senha-forte-1");
    await page.locator("#avise-me").getByRole("checkbox").check();
    await page.waitForTimeout(2600);
    await page.getByRole("button", { name: "Cartão ou Mercado Pago" }).click();
    await page.waitForURL(/\/app\/acesso\/\?pedido=/, { waitUntil: "domcontentloaded" });
    return new URL(page.url()).searchParams.get("pedido");
  };
  const pedCartao = await compraNoCartao("cartao@example.com");
  ok("cartão abre a página do Mercado Pago com valor, pedido e aviso, sem boleto e à vista", preferencia?.items[0].unit_price === 19.9 && preferencia.external_reference === pedCartao && preferencia.notification_url.endsWith("/api/mercadopago/webhook/") && preferencia.payment_methods.installments === 1 && preferencia.payment_methods.excluded_payment_types[0].id === "ticket" && preferencia.auth === "Bearer TEST-token");
  ok("voltar sem pagar não libera nada", /Aguardando a confirmação/.test(await page.locator("main").innerText()) && !/MS6-/.test(await page.locator("main").innerText()));
  pagamentos.set("701", { id: 701, status: "rejected", external_reference: pedCartao, transaction_amount: 19.9, currency_id: "BRL" });
  await page.goto(`${BASE}/app/acesso/?pedido=${pedCartao}&payment_id=701&status=approved`, { waitUntil: "load" });
  ok("endereço dizendo 'approved' não libera um cartão recusado", /Pagamento não aprovado/.test(await page.locator("main").innerText()) && !/MS6-/.test(await page.locator("main").innerText()));
  pagamentos.set("702", { id: 702, status: "approved", external_reference: pedCartao, transaction_amount: 19.9, currency_id: "BRL" });
  await page.goto(`${BASE}/app/acesso/?pedido=${pedCartao}&payment_id=702`, { waitUntil: "load" });
  const codCartao = /MS6-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}/.exec(await page.locator("main").innerText())?.[0];
  ok("segunda tentativa aprovada libera na volta, mesmo sem o aviso", Boolean(codCartao) && (await valida(codCartao)) === true, codCartao ?? "");
  pagamentos.set("703", { id: 703, status: "cancelled", external_reference: pedCartao, transaction_amount: 19.9, currency_id: "BRL" });
  await aviso("703");
  ok("tentativa abandonada que vence depois não tira o acesso de quem pagou", (await valida(codCartao)) === true);
  pagamentos.set("702", { ...pagamentos.get("702"), status: "charged_back" });
  await aviso("702");
  ok("contestação do cartão desativa o acesso", (await valida(codCartao)) === false);
  // Contestação que volta atrás: o acesso volta junto
  pagamentos.set("702", { ...pagamentos.get("702"), status: "approved" });
  await aviso("702");
  ok("contestação ganha devolve o acesso", (await valida(codCartao)) === true);
  const pedAnalise = await compraNoCartao("analise@example.com");
  pagamentos.set("710", { id: 710, status: "rejected", external_reference: pedAnalise, transaction_amount: 19.9, currency_id: "BRL" });
  await aviso("710");
  pagamentos.set("711", { id: 711, status: "in_process", external_reference: pedAnalise, transaction_amount: 19.9, currency_id: "BRL" });
  await page.goto(`${BASE}/app/acesso/?pedido=${pedAnalise}`, { waitUntil: "load" });
  ok("cartão em análise avisa para não pagar de novo, mesmo depois de uma recusa", /Não pague de novo/.test(await page.locator("main").innerText()) && !/não aprovou/.test(await page.locator("main").innerText()));

  // O Mercado Pago falhou bem na hora do aviso: o site pede para repetir em vez de dar por entregue
  const pedQueda = await compraNoCartao("queda@example.com");
  await page.goto("about:blank");
  pagamentos.set("712", { id: 712, status: "approved", external_reference: pedQueda, transaction_amount: 19.9, currency_id: "BRL" });
  queda.mp = 2;
  const r500 = (await aviso("712")).status, r200 = (await aviso("712")).status;
  ok("falha do Mercado Pago no aviso responde 500 (ele repete), e o aviso repetido libera", r500 === 500 && r200 === 200 && emails.filter((e) => e.to[0] === "queda@example.com").length === 1, `${r500} ${r200}`);
  // Formato antigo do aviso, sem assinatura
  const pedAntigo = await compraNoCartao("antigo@example.com");
  await page.goto("about:blank");
  pagamentos.set("713", { id: 713, status: "approved", external_reference: pedAntigo, transaction_amount: 19.9, currency_id: "BRL" });
  const antigo = await fetch(`${BASE}/api/mercadopago/webhook/?topic=payment&id=713`, { method: "POST" });
  const ordem = await fetch(`${BASE}/api/mercadopago/webhook/?topic=merchant_order&id=1`, { method: "POST" });
  ok("aviso no formato antigo confere na API e libera", antigo.status === 200 && ordem.status === 200 && emails.some((e) => e.to[0] === "antigo@example.com"));

  // Aviso perdido, aba fechada e e-mail fora do ar: a conferência automática resolve
  const pedPerdido = await compraNoCartao("perdido@example.com");
  await page.goto("about:blank");
  pagamentos.set("714", { id: 714, status: "approved", external_reference: pedPerdido, transaction_amount: 19.9, currency_id: "BRL" });
  const conferir = async () => { await sql`delete from settings where key = 'mp_conferencia'`; await fetch(`${BASE}/api/mercadopago/conferir/`); };
  await sql`update orders set created_at = now() - interval '10 minutes' where id = ${pedPerdido}`;
  queda.email = 2;
  await conferir();
  const [semEmail] = await sql`select status, access_email_at, access_email_error from orders where id = ${pedPerdido}`;
  await sql`update orders set paid_at = now() - interval '5 minutes' where id = ${pedPerdido}`;
  await conferir();
  const [comEmail] = await sql`select access_email_at, access_email_error from orders where id = ${pedPerdido}`;
  ok("conferência automática libera quem pagou sem aviso e reenvia o e-mail que falhou", semEmail.status === "pago" && !semEmail.access_email_at && Boolean(semEmail.access_email_error) && Boolean(comEmail.access_email_at) && !comEmail.access_email_error && emails.filter((e) => e.to[0] === "perdido@example.com").length === 1);

  // Lembrete de Pix vencido: uma vez por pessoa, nunca a quem pagou, tem acesso, abriu outro pedido ou está fora do prazo
  const vencido = (id, email, min, extra = {}) => sql`insert into orders ${sql({ id: id.repeat(32), email, amount_cents: 1990, pix_qr: "x", pix_qr_b64: "x", created_at: new Date(Date.now() - (min + 30) * 6e4), pix_expires_at: new Date(Date.now() - min * 6e4), ...extra })}`;
  const lembretes = (e) => emails.filter((m) => m.to[0] === e && /Seu Pix venceu/.test(m.subject));
  await vencido("a", "esqueceu@example.com", 40); await vencido("b", "cedo@example.com", 5); await vencido("c", "tarde@example.com", 240);
  await vencido("4", "antigo-pix@example.com", 40, { created_at: new Date("2025-12-01"), pix_expires_at: new Date("2025-12-01T00:30:00Z") });
  await vencido("d", "pix@example.com", 40); await vencido("e", "pagou-agora@example.com", 40);
  await vencido("f", "duas@example.com", 60); await vencido("3", "duas@example.com", 30);
  pagamentos.set("790", { id: 790, status: "approved", external_reference: "e".repeat(32), transaction_amount: 19.9, currency_id: "BRL" });
  pagamentos.set("791", { id: 791, status: "cancelled", external_reference: "a".repeat(32), transaction_amount: 19.9, currency_id: "BRL" });
  await vencido("1", "analise@example.com", 40); pagamentos.set("792", { id: 792, status: "in_process", external_reference: "1".repeat(32), transaction_amount: 19.9, currency_id: "BRL" });
  queda.email = 0; await conferir(); await conferir();
  await vencido("2", "esqueceu@example.com", 20, { created_at: new Date() }); await conferir();
  const lem = lembretes("esqueceu@example.com");
  ok("lembrete de Pix vencido sai uma vez só por pessoa, com o preço e o link da compra", lem.length === 1 && lem[0].html.includes("19,90") && lem[0].html.includes("utm_campaign=pix_vencido#pagar") && lembretes("duas@example.com").length === 1 && lembretes("antigo-pix@example.com").length === 1, `${lem.length} ${lembretes("duas@example.com").length}`);
  const semLembrete = ["cedo", "tarde", "pix", "pagou-agora", "analise"].filter((n) => lembretes(`${n}@example.com`).length);
  ok("lembrete não vai a quem pagou, tem acesso, está em análise ou está fora do prazo", semLembrete.length === 0 && emails.some((m) => m.to[0] === "pagou-agora@example.com" && /Compra confirmada/.test(m.subject)), semLembrete.join(","));

  // E-mail semanal: só quem comprou há mais de um dia, uma vez por edição, e quem sai da lista não recebe mais
  const semanais = (e) => emails.filter((m) => m.to[0] === e && /novidades@/.test(m.from));
  const antesDeUmDia = emails.filter((m) => /novidades@/.test(m.from)).length;
  await sql`update licenses set created_at = now() - interval '2 days' where lower(email) in ('pix@example.com', 'perdido@example.com')`;
  await conferir(); await conferir();
  const sem = semanais("pix@example.com"), sairUrl = /href="([^"]*sair-da-lista[^"]*)"/.exec(sem[0]?.html ?? "")?.[1] ?? BASE;
  const local = (u) => u.replace(/^https?:\/\/[^/]+/, BASE); // o endereço do site é gravado no build
  ok("semanal sai uma vez por pessoa, só para compra com mais de um dia, com cancelamento de um toque", antesDeUmDia === 0 && sem.length === 1 && semanais("perdido@example.com").length === 1 && semanais("esqueceu@example.com").length === 0 && /sair-da-lista/.test(sem[0].headers?.["List-Unsubscribe"] ?? ""), `${antesDeUmDia} ${sem.length}`);
  await page.goto(local(sairUrl));
  const [{ n: soAbrir }] = await sql`select count(*)::int as n from email_optouts`;
  await page.getByRole("button", { name: "Sair da lista" }).click();
  await page.getByText("Pronto, você saiu da lista").waitFor();
  const umToque = await fetch(local(/<(.*)>/.exec(semanais("perdido@example.com")[0].headers["List-Unsubscribe"])[1]), { method: "POST", body: "List-Unsubscribe=One-Click" });
  await sql`delete from email_sends where email = 'perdido@example.com'`; await sql`update email_sends set edition = 'outra'`;
  await conferir();
  ok("sair da lista: só abrir o link não tira; o botão e o cancelamento do Gmail tiram, e a pessoa não recebe mais", soAbrir === 0 && umToque.status === 200 && semanais("pix@example.com").length === 1 && semanais("perdido@example.com").length === 1, `${soAbrir} ${umToque.status}`);

  // Compra: relógio errado, senha de uma tentativa abandonada, quem já comprou e e-mail de cortesia
  const tenta = async (email, senha, pg = page) => {
    await pg.goto(BASE + "/app/", { waitUntil: "load" });
    await pg.getByLabel("Seu e-mail").fill(email);
    await pg.getByLabel("Crie uma senha").fill(senha);
    await pg.locator("#avise-me").getByRole("checkbox").check();
    await pg.getByRole("button", { name: /no Pix/ }).click();
    await Promise.race([pg.waitForURL(/\/app\/acesso\/\?pedido=/, { waitUntil: "domcontentloaded" }), pg.locator("#avise-me [role=alert]").waitFor()]);
    return /pedido=/.test(pg.url());
  };
  const torto = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await torto.addInitScript(() => { const agora = Date.now.bind(Date); Date.now = () => agora() + 3 * 3600_000; });
  const pgTorto = await torto.newPage();
  ok("celular com a hora adiantada compra, e sem esperar", await tenta("relogio@example.com", "senha-forte-1", pgTorto));
  const idTorto = [...pagamentos.values()].at(-1); pagamentos.set(String(idTorto.id), { ...idTorto, status: "approved" });
  await pgTorto.waitForFunction(() => /MS6-/.test(document.querySelector("main")?.innerText ?? ""), null, { timeout: 15000 }).catch(() => {});
  ok("com a hora adiantada, a página do Pix também se atualiza sozinha", /MS6-/.test(await pgTorto.locator("main").innerText()));
  await torto.close();
  // Tela da compra: erros todos de uma vez, no campo, sem apagar a senha
  await page.goto(BASE + "/app/", { waitUntil: "load" });
  await page.getByLabel("Seu e-mail").fill("joao@gmial.com");
  await page.getByLabel("Crie uma senha").fill("1234");
  ok("e-mail com erro de digitação ganha sugestão", await page.getByRole("button", { name: "joao@gmail.com" }).waitFor({ timeout: 3000 }).then(() => true, () => false));
  await page.getByRole("button", { name: "joao@gmail.com" }).click();
  await page.getByRole("button", { name: /no Pix/ }).click();
  await page.locator("#b-senha-erro").waitFor();
  ok("erros aparecem juntos, cada um no seu campo, com o foco no primeiro", (await page.locator("#b-aceite-erro").count()) === 1 && (await page.getByLabel("Seu e-mail").inputValue()) === "joao@gmail.com" && (await page.getByLabel("Crie uma senha").inputValue()) === "1234" && (await page.evaluate(() => document.activeElement?.id)) === "b-senha");
  await page.getByRole("button", { name: "Mostrar" }).click();
  ok("dá para ver a senha", (await page.locator("#b-senha").getAttribute("type")) === "text");
  ok("quem abandonou um Pix volta com outra senha e compra", (await tenta("voltou@example.com", "senha-antiga-1")) && (await tenta("voltou@example.com", "senha-nova-22")));
  await page.goto(BASE + "/app/", { waitUntil: "load" });
  ok("quem fechou a aba acha o Pix em aberto na página do app", await page.getByRole("link", { name: "Voltar para o pagamento" }).waitFor({ timeout: 4000 }).then(() => true, () => false));
  await page.getByRole("link", { name: "Voltar para o pagamento" }).click();
  await page.waitForURL(/pedido=/);
  await page.evaluate(() => { Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }); document.execCommand = () => false; });
  await page.getByRole("button", { name: "Copiar código Pix" }).click();
  ok("cópia negada pelo navegador: código selecionado e explicação na tela", await page.getByText(/toque e segure nele e escolha Copiar/).waitFor({ timeout: 3000 }).then(() => true, () => false) && (await page.evaluate(() => { const c = document.getElementById("pix-code"); return c.selectionEnd - c.selectionStart === c.value.length; })));
  const repetida = await tenta("relogio@example.com", "senha-forte-1"), alertaTxt = await page.locator("#avise-me [role=alert]").innerText();
  ok("quem já comprou não paga de novo e recebe o caminho para entrar", !repetida && /já comprou/.test(alertaTxt) && (await page.locator("#avise-me [role=alert] a").getAttribute("href")).endsWith("/acesso"), alertaTxt);
  const esquecida = await tenta("relogio@example.com", "outra-senha-9");
  ok("quem já comprou e errou a senha recebe o link para criar outra", !esquecida && (await page.locator("#avise-me [role=alert] a").getAttribute("href")).startsWith("/conta/esqueci-senha"));
  await sql`insert into licenses (code, email, origin) values ('CORTESIA-DO-DONO', 'cortesia@example.com', 'cortesia')`;
  await tenta("cortesia@example.com", "senha-do-esperto");
  ok("abrir um pedido com o e-mail de quem ganhou cortesia não cria senha para ele", (await entra("cortesia@example.com", "senha-do-esperto")).valido === false && (await sql`select 1 from accounts where email = 'cortesia@example.com'`).length === 0);

  // Aparelhos: só quem está parado há 14 dias cede a vaga
  const cheio = (await c("cel-7-gggggggg")).valido;
  await sql`update license_uses set last_at = now() - interval '20 days' where code = ${codigoPix} and device = 'cel-5-eeeeeeee'`;
  ok("vaga de aparelho parado há 14 dias passa para o novo", cheio === false && (await c("cel-7-gggggggg")).valido === true && (await c("cel-8-hhhhhhhh")).valido === false);

  const pedBusca = await compraNoCartao("busca@example.com");
  pagamentos.set("705", { id: 705, status: "approved", external_reference: pedBusca, transaction_amount: 19.9, currency_id: "BRL" });
  await page.goto(`${BASE}/app/acesso/?pedido=${pedBusca}`, { waitUntil: "load" });
  ok("pagou e o aviso não chegou: a página acha o pagamento pelo pedido", /MS6-/.test(await page.locator("main").innerText()));
  const pedAviso = await compraNoCartao("aviso@example.com");
  pagamentos.set("704", { id: 704, status: "approved", external_reference: pedAviso, transaction_amount: 19.9, currency_id: "BRL" });
  await aviso("704");
  await page.waitForFunction(() => /MS6-/.test(document.querySelector("main")?.innerText ?? ""), null, { timeout: 15000 }).catch(() => {});
  ok("cartão aprovado pelo aviso: a página se atualiza sozinha e o e-mail sai", /MS6-/.test(await page.locator("main").innerText()) && emails.filter((e) => e.to[0] === "aviso@example.com").length === 1);

  await page.goto(BASE + "/app/", { waitUntil: "load" });
  await page.getByLabel("Seu e-mail").fill("comprador@example.com");
  await page.getByLabel("Crie uma senha").fill("senha-forte-1");
  await page.locator("#avise-me").getByRole("checkbox").check();
  await page.waitForTimeout(2600);
  await page.getByRole("button", { name: /no Pix/ }).click();
  await page.waitForURL(/\/app\/acesso\/\?pedido=/, { waitUntil: "domcontentloaded" });
  const pedido = new URL(page.url()).searchParams.get("pedido");
  ok("antes do pagamento a página não mostra código", /Falta só o Pix/i.test(await page.locator("main").innerText()) && !/MS6-/.test(await page.locator("main").innerText()));

  pagamentos.set("111", { id: 111, status: "approved", external_reference: pedido, transaction_amount: 19.9, currency_id: "BRL" });
  ok("aviso com assinatura errada é recusado (401)", (await aviso("111", { assinatura: false })).status === 401);
  await page.reload({ waitUntil: "load" });
  ok("assinatura errada não libera nada", !/MS6-/.test(await page.locator("main").innerText()));

  pagamentos.set("222", { id: 222, status: "approved", external_reference: pedido, transaction_amount: 1, currency_id: "BRL" });
  await aviso("222");
  await page.reload({ waitUntil: "load" });
  ok("pagamento com valor menor que o pedido não libera", !/MS6-/.test(await page.locator("main").innerText()));

  ok("aviso verdadeiro é aceito", (await aviso("111")).status === 200);
  await aviso("111"); // o Mercado Pago repete avisos
  await page.reload({ waitUntil: "load" });
  const codigo = /MS6-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}/.exec(await page.locator("main").innerText())?.[0];
  ok("pagamento aprovado mostra o código de acesso", Boolean(codigo), codigo ?? "");
  ok("o aplicativo valida o código (com ou sem hífen, em minúsculas)", (await valida(codigo)) === true && (await valida(codigo.replace(/-/g, "").toLowerCase())) === true);
  ok("código inventado não vale", (await valida("MS6-AAAA-BBBB-CCCC")) === false && (await valida("")) === false);
  ok("pedido inexistente não revela nada", /Pedido não encontrado/.test(await (await fetch(`${BASE}/app/acesso/?pedido=${"0".repeat(32)}`)).text()));

  // painel: cortesia e revogação
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(BASE + "/admin/acessos/");
  const painel = await page.locator("body").innerText();
  ok("painel mostra a venda paga e a receita", /Venda aberta/.test(painel) && /R\$\s19,90/.test(painel) && painel.includes(codigo));
  ok("painel lista os pedidos e mostra que os avisos chegam", /Pago e entregue/.test(painel) && /Último aviso do Mercado Pago: \d/.test(painel));
  await page.locator("#pedidos").getByLabel(/^E-mail do pedido/).first().fill("corrigido@example.com");
  await page.locator("#pedidos").getByRole("button", { name: "Reenviar acesso" }).first().click();
  await page.waitForURL(/pedido_aviso=/);
  ok("dono corrige o e-mail e reenvia o acesso", /Acesso enviado para corrigido@example.com/.test(await page.locator("#pedidos").innerText()) && emails.at(-1).to[0] === "corrigido@example.com");
  await page.goto(BASE + "/admin/acessos/");
  await page.getByLabel(/Endereço do aplicativo/).fill("https://app.exemplo.com.br/");
  await page.getByRole("button", { name: "Salvar endereço" }).click();
  await page.waitForTimeout(800);
  await page.goto(BASE + "/admin/acessos/");
  await page.getByLabel("Nome de quem recebe").fill("João Silva");
  await page.getByLabel(/WhatsApp da pessoa/).fill("(11) 98765-4321");
  await page.getByLabel("E-mail (opcional)").fill("amigo@example.com");
  await page.getByLabel(/Anotação/).fill("Cortesia de teste");
  await gera();
  const cortesia = (await page.locator("#cortesia [role=status] strong").first().innerText()).trim();
  ok("cortesia gera código que vale sem pagamento", (await valida(cortesia)) === true, cortesia);
  const zap = await page.getByRole("link", { name: /Enviar no WhatsApp para João/ }).getAttribute("href");
  ok("mensagem pronta para o WhatsApp, já com o número e o código", zap.startsWith("https://wa.me/5511987654321?text=") && decodeURIComponent(zap).includes(compacto(cortesia)) && decodeURIComponent(zap).includes("Fala, João!") && (await page.locator("#c-msg").inputValue()).includes("/app/como-baixar-e-usar/#instalar"));
  const msgZap = await page.locator("#c-msg").inputValue();
  ok("mensagem leva o link que abre o app liberado e ensina a instalar", msgZap.includes(`https://app.exemplo.com.br/entrar?chave=${compacto(cortesia)}&utm_source=whatsapp&utm_medium=cortesia`) && msgZap.includes("*Instalar app*") && msgZap.includes("*Adicionar à Tela de Início*") && !/digite o código/i.test(msgZap));
  await page.getByLabel("Nome de quem recebe").fill("Nina");
  await page.getByLabel(/WhatsApp da pessoa/).fill("");
  await page.getByLabel(/Nome do código/).fill("nina vip");
  await gera();
  ok("dono escolhe o nome do código, e ele vale com ou sem hífen", (await valida("NINA-VIP")) === true && (await valida("ninavip")) === true && (await page.getByRole("link", { name: "Enviar no WhatsApp" }).first().getAttribute("href")).startsWith("https://wa.me/?text="));
  // um código, várias pessoas: cada aparelho ocupa uma vaga
  await page.getByLabel(/Nome do código/).fill("GRUPO-VIP");
  await page.getByLabel(/Quantas pessoas podem usar/).fill("2");
  await gera();
  const ap = async (codigo, aparelho) => (await fetch(`${BASE}/api/acesso/validar/`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ codigo, aparelho }) })).json();
  const a1 = await ap("GRUPO-VIP", "aparelho-aaaa"), a2 = await ap("grupovip", "aparelho-bbbb"), a3 = await ap("GRUPO-VIP", "aparelho-cccc"), a1b = await ap("GRUPO-VIP", "aparelho-aaaa"), semAp = await ap("GRUPO-VIP", "");
  ok("código com 2 vagas: libera 2 aparelhos, recusa o 3º e continua valendo para quem já entrou", a1.valido && a2.valido && !a3.valido && a3.motivo === "esgotado" && a1b.valido && !semAp.valido && semAp.motivo === "aparelho", JSON.stringify([a1, a2, a3, a1b, semAp]));
  // A origem da compra precisa ser legível pelo painel (o driver do Postgres grava texto dentro do jsonb se faltar o ::text::jsonb).
  const [orig] = await sql`select count(*)::int as n, count(*) filter (where jsonb_typeof(attribution) = 'string')::int as ilegiveis from orders where attribution->'ultimo'->>'utm_campaign' = 'origem-da-compra' or jsonb_typeof(attribution) = 'string'`;
  await page.goto(BASE + "/admin/campanhas/");
  const linhaOrigem = await page.locator("li", { hasText: "origem-da-compra" }).first().innerText();
  ok("compra com UTM aparece no painel, na linha do link", orig.n >= 1 && orig.ilegiveis === 0 && /Vendas\s+[1-9]/i.test(linhaOrigem), JSON.stringify(orig) + " " + linhaOrigem.replace(/\s+/g, " "));
  // Análise dos links: gasto anotado vira resultado, e o filtro esconde o que não interessa.
  await page.getByLabel("Link", { exact: true }).selectOption("teste|bio|origem-da-compra");
  await page.getByLabel(/Valor gasto/).fill("1.000,50");
  await page.getByRole("button", { name: "Salvar gasto" }).click();
  await page.getByText("Gasto salvo.").waitFor();
  const comGasto = (await page.locator("#gastos").innerText()) + (await page.locator("section[aria-labelledby=h-visitas] li", { hasText: "origem-da-compra" }).first().innerText());
  ok("gasto anotado entra na conta do link", /R\$\s1\.000,50/.test(comGasto) && /Dá prejuízo/i.test(comGasto) && /Cada venda custou/.test(comGasto), comGasto.replace(/\s+/g, " ").slice(-300));
  await page.goto(BASE + "/admin/campanhas/?tipo=anuncio");
  ok("filtro por tipo esconde link que não é anúncio", (await page.locator("section[aria-labelledby=h-visitas] li", { hasText: "origem-da-compra" }).count()) === 0 && (await page.getByLabel("Tipo").inputValue()) === "anuncio");
  await page.goto(BASE + "/admin/campanhas/");
  await page.getByRole("button", { name: /Apagar gasto/ }).click();
  await page.getByText("Gasto apagado.").waitFor();
  ok("gasto apagado sai da lista", (await page.getByRole("button", { name: /Apagar gasto/ }).count()) === 0);
  // Conversão da página do app: conta gente (sem o aceite dos cookies), não conta robô, recarregar nem o aparelho do dono.
  const [robo] = await sql`select count(*)::int as n from funil_app`;
  const gente = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1" });
  const visitante = await gente.newPage();
  await visitante.goto(BASE + "/app/?utm_source=teste-funil&utm_medium=bio&utm_campaign=conta", { waitUntil: "networkidle" });
  await visitante.getByLabel("Seu e-mail").fill("funil@exemplo.com");
  await visitante.getByRole("button", { name: /Comprar por/ }).click();
  await visitante.getByText("Falta corrigir o que está marcado").waitFor();
  const gravado = await visitante.evaluate(() => [document.cookie, ...Object.keys(localStorage), ...Object.keys(sessionStorage)].join());
  await visitante.reload({ waitUntil: "networkidle" });
  await visitante.waitForTimeout(500);
  const etapas = await sql`select etapa, source, medium, campaign, total from funil_app order by etapa`;
  ok("conversão: conta visita, formulário e toque em comprar, com a origem, sem robô e sem contar o recarregar", robo.n === 0 && etapas.length === 3 && etapas.every((e) => e.source === "teste-funil" && e.medium === "bio" && e.campaign === "conta" && e.total === 1), JSON.stringify([robo, etapas]));
  ok("conversão: não grava nada do contador no aparelho de quem visita", !/funil|etapa|dono/i.test(gravado), gravado);
  await page.goto(BASE + "/admin/conversao/");
  const conv = await page.locator("body").innerText();
  ok("conversão: painel mostra os passos e a origem, sem taxa enquanto há pouca visita", /teste-funil \/ bio/.test(conv) && /Ainda é cedo/.test(conv) && (await page.locator("[data-etapa=visitas]").innerText()).includes("1") && (await page.evaluate(() => localStorage.getItem("gs:aparelho-do-dono"))) === "1", conv.replace(/\s+/g, " ").slice(0, 500));
  // Relatórios: o contador do site todo conta a visita e as páginas, com a origem, e a tela junta isso com as vendas.
  await visitante.goto(BASE + "/ajuda/", { waitUntil: "networkidle", referer: BASE + "/app/" });
  await visitante.waitForTimeout(500);
  const vistas = await sql`select pagina, source, medium, visitas, paginas from acessos_site order by pagina`;
  ok("relatórios: conta visita e páginas vistas com a origem, sem robô e sem contar o recarregar", vistas.length === 2 && vistas.every((v) => v.paginas === 1) && JSON.stringify(vistas.find((v) => v.pagina === "/app/")) === '{"pagina":"/app/","source":"teste-funil","medium":"bio","visitas":1,"paginas":1}' && vistas.find((v) => v.pagina === "/ajuda/")?.visitas === 0, JSON.stringify(vistas));
  await page.goto(BASE + "/admin/relatorios/?periodo=hoje");
  const rel = (await page.locator("body").innerText()).replace(/\s+/g, " ");
  const cartao = async (id) => (await page.locator(`[data-cartao=${id}] strong`).innerText()).trim();
  const [{ n: pagosHoje }] = await sql`select count(*)::int as n from orders where status = 'pago'`;
  ok("relatórios: painel mostra vendas, visitas, páginas e a origem", (await cartao("vendas")) === String(pagosHoje) && pagosHoje > 0 && (await cartao("visitas")) === "1" && (await cartao("paginas")) === "2" && /teste-funil \/ bio/.test(rel) && /\/ajuda\//.test(rel), rel.slice(0, 600));
  await page.locator("select[name=origem]").selectOption("teste-funil / bio");
  await page.waitForURL(/origem=teste-funil/);
  ok("relatórios: filtro por origem muda os números e o gráfico responde ao toque", (await cartao("visitas")) === "1" && (await page.locator("[data-origem]").count()) === 1 && (await (async () => { await page.goto(page.url() + "&metrica=paginas"); await page.locator("[data-grafico] button").first().click(); return (await page.locator("[data-grafico] figcaption strong").first().innerText()).trim(); })()) === "1");
  await gente.close();
  await page.goto(BASE + "/admin/acessos/");
  ok("painel mostra quantas pessoas já usaram e que esgotou", /2 de 2 · esgotado/.test(await page.locator("tr", { hasText: "GRUPO-VIP" }).innerText()));
  // vários códigos de uma vez, numerados
  await page.getByLabel(/Nome do código/).fill("SORTEIO");
  await page.getByLabel(/Quantos códigos gerar/).fill("3");
  await gera();
  const lista = await page.locator("#c-lista").inputValue();
  ok("gera vários códigos numerados, cada um valendo para uma pessoa", lista === "SORTEIO-01\nSORTEIO-02\nSORTEIO-03" && (await valida("SORTEIO-02")) === true && (await page.getByRole("link", { name: "Enviar no WhatsApp" }).count()) >= 3, lista.replace(/\n/g, ","));
  await page.getByLabel(/Nome do código/).fill("NINA-VIP");
  await gera();
  ok("nome de código repetido é recusado com explicação", (await page.getByText(/O código NINA-VIP já existe/).count()) === 1);
  await page.locator("tr", { hasText: cortesia }).getByRole("button", { name: "Revogar" }).click();
  await page.waitForTimeout(700);
  ok("código revogado deixa de valer", (await valida(cortesia)) === false);

  // estorno
  pagamentos.set("111", { ...pagamentos.get("111"), status: "refunded" });
  await aviso("111");
  ok("estorno desativa o código da compra", (await valida(codigo)) === false);
  ok("depois do estorno, o app recebe 'cancelado'", (await (await confere(codigo, "aparelho-teste-01")).json()).motivo === "cancelado");
  await browser.close();
} catch (e) { console.error(e); ok("execução sem exceção", false, String(e).slice(0, 200)); }
console.log(`\n${results.filter(Boolean).length}/${results.length} verificações de pagamento passaram`);
await sql.end();
fim(results.every(Boolean) ? 0 : 1);
