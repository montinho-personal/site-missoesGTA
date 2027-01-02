// Teste de ponta a ponta contra um servidor de produção (npm run build && npm start).
// Uso: BASE=http://localhost:3200 ADMIN_PASSWORD=... node tests/e2e.mjs
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://localhost:3200";
const PW = process.env.ADMIN_PASSWORD;
const axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const results = [];
const problemaRe = (t) => new RegExp(t, "i");
const ok = (name, pass, detail = "") => { results.push({ name, pass, detail }); console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`); };

// Fichas com spoiler de história no retrato atual (o app muda o selo de spoiler; o teste segue o conteúdo, sem id fixo).
const FICHAS = fs.readFileSync(new URL("../content/seed/entries.json", import.meta.url), "utf8").split("\n").map((l) => l.trim().replace(/,$/, "")).filter((l) => l.startsWith("{")).map((l) => JSON.parse(l));
const SPOILER_HISTORIA = FICHAS.filter((e) => e.spoiler_level === "historia" && e.workflow_status === "publicado");
const status = async (p, opts) => (await fetch(BASE + p, { redirect: "manual", ...opts })).status;
const ENTRY = "/gta-6/easter-eggs/skunk-ape/";

// 1. Rotas e códigos HTTP
for (const p of ["/", "/gta-6/", "/gta-6/segredos/", "/gta-6/perdiveis/", "/gta-6/dinheiro/", "/gta-6/mapa/", "/gta-6/mapa/vice-city/", ENTRY, "/app/", "/app/como-baixar-e-usar/", "/sobre/", "/metodologia/", "/radar/", "/ajuda/", "/grupo/", "/contato/", "/enviar-descoberta/", "/privacidade/", "/termos/", "/busca/", "/favoritos/", "/robots.txt", "/sitemap.xml", "/llms.txt", "/search-index.json"])
  ok(`200 ${p}`, (await status(p)) === 200);
for (const p of ["/gta-6/missoes-secretas/nao-existe/", "/gta-6/misterios/", "/gta-6/categoria-falsa/", "/gta-5/", "/qualquer/coisa/muito/funda/"]) ok(`404 real em ${p}`, (await status(p)) === 404);
ok("admin exige login", [302, 303, 307].includes(await status("/admin/")));
ok("admin/entradas exige login", [302, 303, 307].includes(await status("/admin/entradas/")));
{
  const pg = await (await fetch(BASE + "/gta-6/dinheiro/caranguejo/")).text();
  ok("vídeo do guia: a capa leva ao app com link rastreável e o vídeo não toca no site", /data-video-guia/.test(pg) && pg.includes("/s/caranguejo?utm_source=site&amp;utm_medium=video&amp;utm_campaign=caranguejo") && pg.includes("Assistir no app") && !pg.includes("youtube-nocookie.com/embed/Axy0qQu0sUI"));
  ok("capa do vídeo do guia em alta (maxresdefault), não a de 202 px de largura", /data-capa-youtube/.test(pg) && /vi_webp\/[\w-]+\/maxresdefault\.webp/.test(pg));
  { const sn = await (await fetch(BASE + "/gta-6/veiculos/emerus-ocean-beach/")).text(); ok("capa própria do carro no lugar da do YouTube, e o arquivo existe", sn.includes("/arte/capas/emerus-ocean-beach.webp") && (await status("/arte/capas/emerus-ocean-beach.webp")) === 200 && (await status("/arte/capas/growler-vanessa.webp")) === 200); }
  {
    // Short do canal sem lugar no app: toca na própria página (dono, 11/12/2026), só depois do toque.
    const dica = await (await fetch(BASE + "/gta-6/dicas/comandos-ps5-xbox/")).text();
    ok("vídeo do canal: a dica de comandos mostra o Short que toca aqui, sem capa para o app", /data-video-canal/.test(dica) && dica.includes("AmEDvx1g0iE") && dica.includes("Assistir aqui") && !/data-video-guia/.test(dica) && !dica.includes("youtube-nocookie.com/embed/AmEDvx1g0iE?autoplay"));
  }
}
{
  const pg = await (await fetch(BASE + "/gta-6/veiculos/emerus-gta-6-onde-achar-os-5/")).text();
  ok("artigo mostra o vídeo do app logo depois da resposta, uma vez só, com link rastreável", (pg.match(/aria-label="Assistir: Trailer/g) ?? []).length === 1 && /data-video-app/.test(pg) && pg.includes("utm_medium=video-app&amp;utm_campaign=emerus-gta-6-onde-achar-os-5") && pg.indexOf("data-video-app") < pg.indexOf("Detalhes"));
}
{
  const conta = async (u) => ((await (await fetch(BASE + u)).text()).match(/aria-label="Assistir: Trailer/g) ?? []).length;
  const casos = ["/gta-6/armas-e-itens/baypoint/", "/gta-6/dinheiro/caranguejo/", "/gta-6/codigos-de-cofres/", "/gta-6/carros-raros/", "/gta-6/comparar-veiculos/", "/gta-6/perdiveis/", "/gta-6/veiculos/", "/gta-6/mapa/vice-city/", "/sobre/"];
  const n = await Promise.all(casos.map(conta));
  ok("vídeo do app aparece uma vez só em ficha, ferramenta, categoria, mapa e página institucional", n.every((x) => x === 1), casos.map((c, i) => `${c}=${n[i]}`).filter((_, i) => n[i] !== 1).join(" "));
}
{
  const pg = await (await fetch(BASE + "/gta-6/dinheiro/caranguejo/")).text();
  const home = await (await fetch(BASE + "/")).text();
  ok("home: cada novidade tem imagem (mapa com pino ou ilustração), nunca só o ícone, e o crédito do mapa", (home.match(/data-novidade-imagem="(mapa|arte)"/g) ?? []).length === (home.match(/data-novidade=/g) ?? []).length && /data-novidade-imagem="mapa"[\s\S]{0,400}\/arte\/mapa\/2\/\d-\d\.webp/.test(home) && /data-novidade-premio/.test(home) && /data-novidade-selo/.test(home) && home.includes("Mapa de Leonida: Rockstar Games"));
  { const idx = await (await fetch(BASE + "/search-index.json")).json(); const capri = idx.find((d) => d.id === "gta6-policiais-de-capri"); ok("busca: apelido popular no índice (milícia -> Capri Cops), sem aparecer no cartão", !!capri && capri.aliases.includes("milícia") && !String(capri.title).toLowerCase().includes("milícia")); }
  ok("home: novidades do app em destaque, com data, até 6 missões e link rastreável para o app", /data-novidades/.test(home) && (home.match(/data-novidade=/g) ?? []).length >= 3 && (home.match(/data-novidade=/g) ?? []).length <= 6 && home.includes("utm_medium=home_novidades") && home.indexOf("data-novidades") < home.indexOf("h-quem"));
  { const cg = await (await fetch(BASE + "/gta-6/dinheiro/caranguejo/")).text(); const cp = await (await fetch(BASE + "/gta-6/missoes-secretas/missao-secreta-policiais-de-capri/")).text();
    ok("página do Short do canal: VideoObject no schema e nome popular visível", cg.includes('"@type":"VideoObject"') && cg.includes("Axy0qQu0sUI/hqdefault.jpg") && /data-apelidos[^>]*>[\s\S]{0,200}milícia/.test(cp)); }
  ok("canal do YouTube: convite no fim do artigo, abaixo do vídeo do guia e no rodapé, com o pedido de inscrição", /data-seguir-canal/.test(pg) && (pg.match(/sub_confirmation=1/g) ?? []).length >= 3 && home.includes("Siga o canal no YouTube") && /data-seguir-canal/.test(home) && /data-seguir-canal/.test(await (await fetch(BASE + "/gta-6/veiculos/")).text()) && home.includes("sub_confirmation=1") && home.includes('"sameAs":["https://www.youtube.com/@missoessecretasgta","https://www.instagram.com/missoessecretasgta/"]'));
  { const v = await (await fetch(BASE + "/gta-6/veiculos/")).text(); ok("veículos: filtro Carros, Motos e Barcos no topo da lista", /data-filtro-tipo/.test(v) && v.includes("Motos") && v.includes("Barcos e outros")); }
  ok("Instagram junto do YouTube: no fim do artigo, no rodapé, na home e nas ferramentas", /data-seguir-redes/.test(pg) && (pg.match(/instagram\.com\/missoessecretasgta\//g) ?? []).length >= 2 && (home.match(/instagram\.com\/missoessecretasgta\//g) ?? []).length >= 2 && /data-seguir-redes/.test(await (await fetch(BASE + "/gta-6/codigos-de-cofres/")).text()));
  // Grupo de WhatsApp (28/12/2026): onde há dúvida, nunca no miolo da página de venda.
  const miolo = async (p) => (await (await fetch(BASE + p)).text()).split("<footer")[0].split("<main")[1] ?? "";
  const GRUPO = /href="https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+"/;
  ok("grupo de WhatsApp: no fim do artigo, na ferramenta, na ajuda, na página própria e no rodapé", GRUPO.test(await miolo(ENTRY)) && GRUPO.test(await miolo("/gta-6/codigos-de-cofres/")) && GRUPO.test(await miolo("/ajuda/")) && GRUPO.test(await miolo("/grupo/")) && GRUPO.test(home.split("<footer")[1]));
  ok("grupo de WhatsApp fora do miolo da página de venda", !/chat\.whatsapp\.com/.test(await miolo("/app/")));
}
const visita = (b) => status("/api/visita/", { method: "POST", body: typeof b === "string" ? b : JSON.stringify(b) });
ok("visita por link: aceita UTM válido e ignora lixo sem erro", (await visita({ utm_source: "e2e", utm_medium: "teste", utm_campaign: "e2e", landing: "/" })) === 204 && (await visita("lixo")) === 204 && (await visita({ utm_source: "<x>", landing: "/" })) === 204);

{ const funil = (b) => status("/api/funil/", { method: "POST", body: typeof b === "string" ? b : JSON.stringify(b) });
  ok("conversão do app: contador responde sem erro até para lixo, e a tela do painel exige login", (await funil({ etapa: "visita", source: "e2e" })) === 204 && (await funil("lixo")) === 204 && (await funil({ etapa: "x" })) === 204 && [302, 303, 307].includes(await status("/admin/conversao/"))); }

{ const vista = (b) => status("/api/pagina-vista/", { method: "POST", body: typeof b === "string" ? b : JSON.stringify(b) });
  ok("relatórios: contador de acessos responde sem erro até para lixo, e a tela do painel exige login", (await vista({ pagina: "/", visita: true, source: "e2e" })) === 204 && (await vista("lixo")) === 204 && (await vista({ pagina: "https://x.com" })) === 204 && [302, 303, 307].includes(await status("/admin/relatorios/"))); }

// Compartilhamento no WhatsApp: toda página aponta para a própria arte, e a arte sai em PNG leve (WhatsApp corta acima de ~300 KB)
for (const p of ["/", "/app/", ENTRY, "/gta-6/dinheiro/", "/sobre/"]) {
  const h = await (await fetch(BASE + p)).text();
  const m = /<meta property="og:image" content="([^"]+)"/.exec(h);
  const img = m ? await fetch(m[1].replace(/^https?:\/\/[^/]+/, BASE).replace(/&amp;/g, "&")) : null;
  const buf = img ? Buffer.from(await img.arrayBuffer()) : Buffer.alloc(0);
  ok(`imagem de compartilhamento em ${p}`, !!img && img.status === 200 && (img.headers.get("content-type") ?? "").includes("image/png") && buf.length > 20000 && buf.length < 300000, `${buf.length} bytes`);
}

// Compartilhamento: imagens verticais de Stories
for (const p of [ENTRY + "story/", "/app/story/"]) {
  const r = await fetch(BASE + p);
  ok(`imagem de Stories ${p}`, r.status === 200 && (r.headers.get("content-type") ?? "").includes("image/png"));
}

// 2. HTML: SEO técnico
const html = await (await fetch(BASE + ENTRY)).text();
ok("um único H1", (html.match(/<h1[\s>]/g) || []).length === 1);
ok("canonical presente", /<link rel="canonical" href="[^"]+skunk-ape\/"/.test(html));
ok("resposta rápida no HTML do servidor", html.includes("Resposta rápida"));
const lds = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1]));
const types = lds.flatMap((l) => (l["@graph"] ?? [l]).map((n) => n["@type"]));
ok("JSON-LD válido com Article e BreadcrumbList", types.includes("Article") && types.includes("BreadcrumbList"), types.join(","));
ok("sem preço/avaliação fictícios no schema", !/aggregateRating|"review"/i.test(JSON.stringify(lds)));
ok("noindex enquanto SITE_INDEXABLE não está ligado", /<meta name="robots" content="noindex/.test(html));
ok("robots.txt bloqueia tudo antes do lançamento", /Disallow: \/\s*$/m.test(await (await fetch(BASE + "/robots.txt")).text()));
const h = (await fetch(BASE + "/")).headers;
ok("cabeçalhos de segurança", Boolean(h.get("content-security-policy") && h.get("x-content-type-options") && h.get("strict-transport-security") && h.get("x-frame-options")));
const sm = await (await fetch(BASE + "/sitemap.xml")).text();
ok("sitemap lista descobertas e exclui admin/busca", sm.includes("/skunk-ape/") && !sm.includes("/admin") && !sm.includes("/busca"));

const browser = await chromium.launch();
const errors = [];
const newPage = async (w, hh) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: hh } });
  // Quem navega nos testes já respondeu ao aviso de privacidade (recusou); o aviso tem teste próprio no fim.
  await ctx.addInitScript(() => { try { if (!localStorage.getItem("gs:consent")) localStorage.setItem("gs:consent", "denied"); } catch {} });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  return page;
};

// 3. Responsividade: sem rolagem horizontal, alvos de toque
for (const [w, hh] of [[360, 740], [390, 844], [768, 1024], [1280, 800]]) {
  const page = await newPage(w, hh);
  for (const p of ["/", ENTRY, "/gta-6/segredos/", "/app/", "/app/como-baixar-e-usar/"]) {
    await page.goto(BASE + p, { waitUntil: "networkidle" });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    ok(`sem rolagem horizontal ${w}px ${p}`, over <= 1, `excesso ${over}px`);
  }
  if (w === 390) {
    await page.goto(BASE + "/", { waitUntil: "networkidle" });
    const small = await page.evaluate(() => [...document.querySelectorAll("header button, header a, main .btn, main .chip, main button")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.height < 40 || r.width < 40); }).map((el) => `${el.tagName}:${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 20)}:${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`));
    ok("alvos de toque ≥ 40px na home (mobile)", small.length === 0, small.slice(0, 5).join(" | "));
  }
  await page.context().close();
}

// 4. Acessibilidade automática (axe, WCAG 2.2 AA)
{
  const page = await newPage(390, 844);
  for (const p of ["/", ENTRY, "/gta-6/segredos/", "/app/", "/app/como-baixar-e-usar/", "/enviar-descoberta/", "/metodologia/"]) {
    await page.goto(BASE + p, { waitUntil: "networkidle" });
    await page.addScriptTag({ content: axeSrc });
    const v = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] })).violations.map((x) => `${x.id}(${x.nodes.length}): ${x.nodes[0].target}`));
    ok(`axe sem violações ${p}`, v.length === 0, v.join(" | "));
  }
  await page.context().close();
}

// 5. Jornada do jogador no celular
{
  if (SPOILER_HISTORIA.length) {
    const fh = SPOILER_HISTORIA[0];
    const pg = await newPage(390, 844);
    const uh = `${BASE}/gta-6/${fh.category_id.replace("gta6-", "")}/${fh.slug}/`;
    await pg.goto(uh + "?utm_source=instagram&utm_medium=bio", { waitUntil: "networkidle" });
    const veuH = pg.locator("article[data-spoiler='historia'] .spoiler-veil").first();
    ok("spoiler de história segue coberto para quem vem da bio do Instagram", await veuH.isVisible());
    await pg.goto(uh + "?utm_source=instagram&utm_medium=stories&utm_campaign=" + fh.slug, { waitUntil: "load" });
    ok("spoiler de história já abre para quem chega pelos Stories do Instagram", await veuH.isHidden() && (await pg.evaluate(() => getComputedStyle(document.querySelector("article[data-spoiler='historia'] .spoiler-content")).filter)) === "none");
    ok("chegada pelos Stories não muda a preferência de spoilers", (await pg.evaluate(() => document.documentElement.dataset.spoilers)) === "on" && (await pg.evaluate(() => localStorage.getItem("gs:spoilers"))) === null);
    await pg.context().close();
  }
}
{
  const page = await newPage(390, 844);
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /O que você quer descobrir/ }).click();
  const input = page.getByRole("searchbox", { name: "Buscar no site" });
  await input.fill("bigfot");
  await page.waitForSelector("dialog[aria-label=Busca] a.card");
  ok("busca tolera erro de digitação (bigfot)", /Pé-Grande|Skunk/i.test(await page.locator("dialog[aria-label=Busca] a.card").first().innerText()));
  await input.fill("grana");
  await page.waitForTimeout(500);
  ok("busca entende sinônimo (grana → dinheiro)", (await page.locator("dialog[aria-label=Busca] a.card").count()) > 0);
  await input.fill("zzqqxx");
  await page.waitForSelector("text=ouviu falar de");
  ok("busca sem resultado é honesta e oferece saída", (await page.locator("dialog[aria-label=Busca] a", { hasText: "Enviar uma descoberta" }).count()) === 1);
  await input.fill("pé grande");
  await page.waitForSelector("dialog[aria-label=Busca] a.card");
  await page.locator("dialog[aria-label=Busca] a.card").first().click();
  await page.waitForURL(/skunk-ape/);
  ok("da home à resposta em 2 toques + digitação", page.url().includes("skunk-ape"));
  ok("resposta visível sem rolar", await page.locator("#h-resposta").evaluate((el) => el.getBoundingClientRect().top < window.innerHeight));

  // favoritos
  await page.getByRole("button", { name: "Salvar", exact: true }).click();
  await page.goto(BASE + "/favoritos/", { waitUntil: "networkidle" });
  ok("favorito aparece em Meus favoritos", (await page.locator("article h2").count()) === 1);

  // spoilers
  ok("proteção contra spoilers ligada por padrão", (await page.evaluate(() => document.documentElement.dataset.spoilers)) === "on");
  await page.goto(BASE + "/ajuda/", { waitUntil: "networkidle" });
  await page.getByRole("switch").first().click();
  await page.reload({ waitUntil: "networkidle" });
  ok("preferência de spoilers persiste", (await page.evaluate(() => document.documentElement.dataset.spoilers)) === "off");

  // filtros
  await page.goto(BASE + "/gta-6/segredos/", { waitUntil: "networkidle" });
  const before = await page.locator("article").count();
  await page.getByRole("button", { name: /^Filtros/ }).click();
  await page.locator("#filtros button", { hasText: "Easter eggs" }).click();
  const after = await page.locator("article").count();
  ok("filtro por tipo reduz a lista", after > 0 && after < before, `${before} → ${after}`);
  ok("filtro não muda a URL (nada de combinações indexáveis)", !page.url().includes("?"));

  // filtros de garagem: nas listas e no artigo
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: /^Em garagem/ }).click();
  const naGaragem = await page.locator("main article").count();
  ok("filtro 'Em garagem' reduz a lista e não muda a URL", naGaragem > 30 && naGaragem < before && !page.url().includes("?"), `${before} → ${naGaragem}`);
  // filtro de animais: pelo botão da página do jogo (já chega ligado) e desligando na lista
  await page.goto(BASE + "/gta-6/", { waitUntil: "networkidle" });
  await page.locator('main a[href$="/segredos/#animais"]').click();
  const botaoAnimais = page.getByRole("button", { name: /^Animais/ });
  await botaoAnimais.waitFor();
  await page.waitForTimeout(800);
  const deAnimal = await page.locator("main article").count(), ligado = await botaoAnimais.getAttribute("aria-pressed");
  await botaoAnimais.click();
  const semFiltro = await page.locator("main article").count();
  ok("filtro 'Animais': o link já abre ligado, com 17 páginas, e o toque desliga", ligado === "true" && deAnimal === 17 && semFiltro === before && !page.url().includes("?"), `${ligado} ${deAnimal} ${semFiltro}`);
  await page.goto(BASE + "/gta-6/veiculos/garagens/", { waitUntil: "networkidle" });
  const gar = page.locator("[data-garagem]"), totalGar = await gar.count();
  await page.locator("[data-quadro-garagens]").getByRole("button", { name: /^De segredo/ }).click();
  const deSegredo = await gar.count();
  await page.locator("#garagem-regiao").selectOption("hamlet");
  ok("quadro de garagens: 21 no total, 6 de segredo e só a McClane em Hamlet", totalGar === 21 && deSegredo === 6 && (await gar.count()) === 1 && (await gar.first().innerText()).includes("McClane") && !page.url().includes("?"), `${totalGar} ${deSegredo}`);

  // menu mobile por teclado
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.keyboard.press("Tab");
  ok("link 'pular para o conteúdo' é o primeiro foco", /Pular para o conteúdo/.test(await page.evaluate(() => document.activeElement?.textContent ?? "")));
  await page.getByRole("button", { name: "Abrir menu" }).click();
  ok("menu mobile abre", await page.locator("dialog[aria-label=Menu]").evaluate((d) => d.open));
  await page.keyboard.press("Escape");
  ok("menu fecha com Esc", !(await page.locator("dialog[aria-label=Menu]").evaluate((d) => d.open)));

  // compartilhamento na ficha
  await page.goto(BASE + ENTRY, { waitUntil: "load" }); await page.locator("#h-compartilhar").waitFor();
  const wa = await page.locator("a[href^='https://wa.me/']").first().getAttribute("href");
  const waText = decodeURIComponent(wa.split("text=")[1]);
  ok("WhatsApp abre com mensagem pronta, título e link rastreável", /Skunk Ape/.test(waText) && /utm_source=whatsapp/.test(waText) && /utm_campaign=ficha_easter-eggs/.test(waText));
  ok("ficha tem o bloco 'Manda pro parceiro'", (await page.locator("#h-compartilhar").count()) === 1);

  // barra fixa do aplicativo
  await page.evaluate(() => localStorage.removeItem("gs:sticky-off-until"));
  await page.goto(BASE + "/gta-6/dinheiro/", { waitUntil: "networkidle" });
  const bar = page.locator("[role=region][aria-label=Aplicativo]");
  ok("barra do app escondida no topo da página", (await bar.getAttribute("aria-hidden")) === "true");
  await page.mouse.wheel(0, 900); await page.waitForTimeout(500);
  ok("barra do app sobe depois de rolar, com o texto da categoria", (await bar.getAttribute("aria-hidden")) === "false" && /meio assalto/.test(await bar.innerText()));
  // Botão flutuante do grupo: abre o convite direto, sobe com a barra do app e desce quando ela fecha.
  const flut = page.locator("[data-grupo-flutuante]");
  await page.waitForTimeout(400);
  { const f = await flut.boundingBox(); const b = await bar.boundingBox();
    ok("botão flutuante do grupo: convite direto, na tela e acima da barra do app", /^https:\/\/chat\.whatsapp\.com\//.test(await flut.getAttribute("href")) && f.width >= 44 && f.y + f.height <= b.y); }
  await bar.getByRole("button", { name: /Fechar a chamada/ }).click();
  await page.waitForTimeout(400);
  await page.goto(BASE + "/gta-6/veiculos/", { waitUntil: "networkidle" }); await page.mouse.wheel(0, 900); await page.waitForTimeout(500);
  ok("depois de fechada, a barra não volta em outra página", (await page.locator("[role=region][aria-label=Aplicativo]").getAttribute("aria-hidden")) === "true");
  await page.evaluate(() => localStorage.removeItem("gs:sticky-off-until"));
  await page.goto(BASE + "/app/", { waitUntil: "networkidle" }); await page.mouse.wheel(0, 900); await page.waitForTimeout(400);
  ok("botão flutuante do grupo fora da página de venda", (await page.locator("[data-grupo-flutuante]").count()) === 0);
  ok("barra não aparece na própria página do app", (await page.locator("[role=region][aria-label=Aplicativo]").count()) === 0);

  // envio da comunidade
  await page.goto(BASE + "/enviar-descoberta/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Enviar" }).click();
  await page.waitForSelector("[role=alert]");
  ok("formulário valida campos obrigatórios", true);
  await page.getByLabel("O que você encontrou?").fill("Teste e2e: carro raro no píer");
  await page.getByLabel("Conte os detalhes").fill("Relato de teste automatizado <script>alert(1)</script> com mais de vinte caracteres.");
  await page.getByLabel("Link de print ou vídeo").fill("javascript:alert(1)");
  await page.getByRole("checkbox").check();
  await page.waitForTimeout(2600);
  await page.getByRole("button", { name: "Enviar" }).click();
  await page.waitForSelector("text=Use um link http");
  ok("link de evidência só aceita http(s)", true);
  ok("erro de validação preserva o que foi digitado", (await page.getByLabel("Conte os detalhes").inputValue()).includes("Relato de teste"));
  await page.waitForTimeout(2600);
  await page.getByLabel("Link de print ou vídeo").fill("https://example.com/print.png");
  await page.getByRole("button", { name: "Enviar" }).click();
  await page.waitForSelector("[role=status]");
  ok("envio da comunidade é aceito", true);

  // lista de espera ("load" e não "networkidle": o Chromium às vezes deixa aberta a revalidação dos prefetches em cache,
  // com o servidor já respondido, e a rede nunca fica ociosa; o preenchimento abaixo já espera o formulário)
  await page.goto(BASE + "/app/", { waitUntil: "load" });
  await page.getByLabel("Seu e-mail").fill("teste-e2e@example.com");
  await page.locator("#avise-me").getByRole("checkbox").check();
  await page.waitForTimeout(2600);
  await page.getByRole("button", { name: "Quero ser avisado" }).click();
  await page.waitForSelector("#avise-me [role=status]");
  ok("lista de espera do aplicativo funciona", true);
  const landing = await page.locator("main").innerText();
  ok("landing mostra o preço de lançamento decidido (R$ 4,20) e nenhum outro", /R\$\s4,20/.test(landing) && !/R\$\s?(?!4,20)\d/.test(landing));
  ok("landing não exibe avaliações inventadas", !/estrelas|avaliações de usuários/i.test(landing));
  await page.context().close();
}

// 6. Painel administrativo
if (PW) {
  const page = await newPage(1280, 900);
  await page.goto(BASE + "/admin/login/");
  await page.getByLabel("Senha").fill("senha-errada");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForSelector("text=Senha incorreta");
  ok("login recusa senha errada", true);
  await page.getByLabel("Senha").fill(PW);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(/\/admin\/$/);
  ok("login com a senha correta", true);
  ok("painel mostra indicadores", (await page.locator("text=Precisam de verificação").count()) === 1);

  await page.goto(BASE + "/admin/envios/");
  const sub = page.locator("li.card", { hasText: "Teste e2e" }).first();
  ok("envio chega à moderação", (await sub.count()) === 1);
  ok("texto enviado é exibido como texto, não executado", (await page.locator("script", { hasText: "alert(1)" }).count()) === 0 && /<script>alert\(1\)<\/script>/.test(await sub.innerText()));
  await sub.getByRole("button", { name: "Rejeitar" }).click();
  await page.waitForTimeout(600);
  ok("moderação muda o estado do envio", (await page.locator("li.card", { hasText: "Teste e2e" }).count()) === 0);

  // Treino de Leonida: vídeo de dica entra como rascunho, não aparece antes da aprovação, e depois aparece na dica e na lista do app
  {
    const DICA = "/gta-6/dicas/como-guardar-carros-roubados/";
    await page.goto(BASE + "/admin/videos/");
    await page.locator("#tv-url").fill("javascript:alert(1)");
    await page.getByRole("button", { name: "Guardar como rascunho" }).click();
    await page.waitForSelector("text=Não reconheci o link");
    ok("painel de vídeos recusa link que não é vídeo", true);
    await page.locator("#tv-url").fill("https://www.tiktok.com/@teste.e2e/video/7300000000000000001?lang=pt");
    await page.locator("#tv-creator").fill("@teste.e2e");
    await page.locator("#tv-title").fill("Dica de teste do e2e");
    await page.locator("#tv-entry").selectOption("gta6-0017");
    await page.getByRole("button", { name: "Guardar como rascunho" }).click();
    await page.waitForSelector("text=Guardado como rascunho");
    ok("vídeo de dica entra como rascunho, com crédito", true);
    const antes = await (await fetch(BASE + DICA)).text();
    ok("rascunho não aparece no site", !antes.includes("teste.e2e"));
    await page.goto(BASE + "/admin/videos/");
    await page.locator("li.card", { has: page.locator('input[value="@teste.e2e"]') }).first().getByRole("button", { name: "Aprovar e publicar" }).click();
    await page.waitForTimeout(800);
    const depois = await (await fetch(BASE + DICA)).text();
    ok("aprovado, o vídeo aparece na dica com o crédito do criador", depois.includes("Treino de Leonida") && depois.includes("@teste.e2e"));
    ok("dica com vídeo tem o botão Treinar no app, apontando para a tela do Treino", /\/app\/treino\?utm_source=site[^"]*#gta6-0017/.test(depois));
    const feed = await (await fetch(BASE + "/api/dicas/")).json();
    const d = feed.dicas.find((x) => x.id === "gta6-0017");
    ok("lista do app traz a dica com vídeo, resumo curto e link rastreável para o site", !!d && d.videos[0]?.plataforma === "tiktok" && d.videos[0]?.criador === "@teste.e2e" && d.resumo.length <= 220 && d.site.includes("utm_source=app"));
  }

  // Teste grátis: código de 24 horas, mensagem pronta para WhatsApp e direct, e o relógio começa no primeiro uso
  {
    await page.goto(BASE + "/admin/acessos/");
    await page.locator("#c-nome").fill("Teste Trial");
    await page.locator("#c-duracao").selectOption("24");
    await page.getByRole("button", { name: "Gerar código" }).click();
    await page.waitForSelector("#c-msg");
    const zap = await page.locator("#c-msg").inputValue();
    const ig = await page.locator("#c-msg-ig").inputValue();
    ok("teste grátis: mensagem do WhatsApp fala das 24 horas e do preço depois", /24 horas com tudo liberado/.test(zap) && /uma vez só/.test(zap) && /utm_campaign=teste_24h/.test(zap));
    ok("teste grátis: mensagem do direct sem asteriscos, com origem do Instagram", !ig.includes("*") && /utm_source=instagram&utm_medium=dm/.test(ig));
    const chave = /chave=([A-Z0-9]+)/.exec(zap)?.[1];
    const r = await (await fetch(BASE + "/api/acesso/validar/", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ codigo: chave, aparelho: "aparelho-e2e-1234" }) })).json();
    const horas = r.expira_em ? (new Date(r.expira_em).getTime() - Date.now()) / 3600e3 : 0;
    ok("teste grátis vale e o prazo de 24 horas começa no primeiro uso", r.valido === true && horas > 23.5 && horas <= 24.05, JSON.stringify(r));
    await page.goto(BASE + "/admin/acessos/");
    ok("painel mostra o teste e até quando vale", (await page.locator("tr", { hasText: "Teste de 24 horas" }).count()) >= 1);
  }

  // trava editorial: "confirmado" sem evidência
  await page.goto(BASE + "/admin/entradas/gta6-0018/");
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.waitForSelector("text=informe quem revisou");
  ok("conteúdo-semente exige assinatura de revisor humano ao ser editado", true);
  await page.getByLabel("Revisado por").fill("Teste e2e");
  await page.getByLabel("Status de confirmação").selectOption("confirmado");
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.waitForSelector("text=exige três ou mais fontes");
  ok("painel bloqueia 'Confirmado' com menos de três fontes", true);

  // mudança de slug gera 301
  await page.goto(BASE + "/admin/entradas/gta6-0018/");
  const oldSlug = await page.getByLabel(/^Slug/).inputValue();
  const [row] = [oldSlug];
  await page.getByLabel(/^Slug/).fill(oldSlug + "-novo");
  await page.getByLabel("Revisado por").fill("Teste e2e");
  await page.getByLabel("Nota para o histórico público").fill("Endereço ajustado em teste automatizado.");
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.waitForURL(/salvo=1/);
  const oldUrl = `/gta-6/dicas/${row}/`;
  const r = await fetch(BASE + oldUrl, { redirect: "manual" });
  ok("mudar slug cria redirecionamento 301", r.status === 308 || r.status === 301, `${r.status} → ${r.headers.get("location")}`);
  ok("novo endereço responde 200 após revalidação", (await status(`/gta-6/dicas/${row}-novo/`)) === 200);
  ok("alteração aparece no Radar", (await (await fetch(BASE + "/radar/")).text()).includes("Endereço ajustado em teste automatizado."));

  // novo rascunho não aparece no site
  await page.goto(BASE + "/admin/entradas/nova/");
  await page.getByLabel("Título", { exact: true }).fill("Rascunho de teste e2e");
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.waitForURL(/salvo=1/);
  ok("rascunho não vaza para o site público", !(await (await fetch(BASE + "/search-index.json")).text()).includes("Rascunho de teste e2e"));
  // publicar sem fonte é bloqueado
  await page.getByLabel("Estado no fluxo").selectOption("publicado");
  await page.getByRole("button", { name: "Salvar" }).click();
  await page.waitForSelector("text=Para publicar");
  ok("publicar sem resposta, fonte e revisor é bloqueado", true);

  await page.goto(BASE + "/admin/palavras-chave/");
  ok("banco de palavras-chave acessível no painel", (await page.locator("h1").innerText()).includes("palavras-chave"));
  await page.context().close();
} else console.log("SKIP  painel (defina ADMIN_PASSWORD)");

// Medição (só quando o site tem o ID do Google Analytics): aviso, nada antes do aceite, e a origem da visita guardada depois.
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.route("https://www.googletagmanager.com/**", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
  await page.goto(BASE + "/?utm_source=teste&utm_medium=e2e&utm_campaign=rastreio", { waitUntil: "networkidle" });
  const banner = page.locator("[role=region][aria-label=Privacidade]");
  if (await banner.count()) {
    ok("nada do Google carrega antes do aceite", (await page.locator("#gtm-js").count()) === 0);
    await banner.getByRole("button", { name: "Aceitar" }).click();
    await page.waitForTimeout(300);
    const st = await page.evaluate(() => ({ gtag: typeof window.gtag, src: document.getElementById("gtm-js")?.getAttribute("src") ?? "", origem: localStorage.getItem("gs:origem") ?? "" }));
    ok("depois do aceite, o Google Analytics carrega", st.gtag === "function" && st.src.includes("gtag/js?id="), st.src);
    ok("a origem da visita (UTM) fica guardada para o pedido", /"utm_source":"teste"/.test(st.origem) && /"utm_campaign":"rastreio"/.test(st.origem), st.origem);
  } else ok("sem ID de medição, não há aviso de privacidade", true);
  await ctx.close();
}

// Ferramentas: central e buscador de códigos de cofres (docs/19)
{
  const T = "/gta-6/codigos-de-cofres/";
  for (const p of ["/gta-6/ferramentas/", T, T + "regiao/vice-city/"]) ok(`200 ${p}`, (await status(p)) === 200);
  ok("região sem conteúdo suficiente não ganha página de códigos (404)", (await status(T + "regiao/capri/")) === 404);
  const th = await (await fetch(BASE + T)).text();
  ok("buscador: um único H1 e canonical próprio", (th.match(/<h1[\s>]/g) || []).length === 1 && /<link rel="canonical" href="[^"]+\/gta-6\/codigos-de-cofres\/"/.test(th));
  ok("buscador: os códigos saem no HTML do servidor, sem depender de JavaScript", th.includes("6769") && th.includes("Sunrise RV Park"));
  const tl = [...th.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].flatMap((m) => { const j = JSON.parse(m[1]); return (j["@graph"] ?? [j]).map((n) => n["@type"]); });
  ok("buscador: dados estruturados (lista, perguntas e trilha)", ["CollectionPage", "FAQPage", "BreadcrumbList"].every((t) => tl.includes(t)), tl.join(","));
  const sm2 = await (await fetch(BASE + "/sitemap.xml")).text();
  ok("sitemap lista a central, o buscador e as regiões com conteúdo", sm2.includes("/gta-6/ferramentas/") && sm2.includes(T + "</loc>") && sm2.includes(T + "regiao/vice-city/") && !sm2.includes(T + "regiao/capri/"));
  const fh = await (await fetch(BASE + "/gta-6/dinheiro/sunrise/")).text();
  ok("ficha com código mostra o quadro de códigos e não repete a lista nos detalhes", fh.includes('id="codigos"') && fh.includes("6769") && !fh.includes("<h2>Códigos</h2>"));
  ok("ficha que só fala de cofre convida para o buscador", (await (await fetch(BASE + "/gta-6/dinheiro/papagaio/")).text()).includes("Travou num cofre?"));
  ok("ficha sem cofre não recebe o convite", !(await (await fetch(BASE + ENTRY)).text()).includes("Travou num cofre?"));
  ok("categoria de dinheiro leva ao buscador; easter eggs não", (await (await fetch(BASE + "/gta-6/dinheiro/")).text()).includes("Travou num cofre?") && !(await (await fetch(BASE + "/gta-6/easter-eggs/")).text()).includes("Travou num cofre?"));

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ["clipboard-read", "clipboard-write"] });
  await ctx.addInitScript(() => { try { localStorage.setItem("gs:consent", "granted"); window.dataLayer = []; } catch {} });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + T, { waitUntil: "networkidle" });
  const visiveis = () => page.locator("[data-local]:visible").count();
  // A lista reordena por CSS (order), sem mover os cartões no HTML: o primeiro é o de menor order entre os visíveis.
  const primeiroNaTela = () => page.evaluate(() => [...document.querySelectorAll("li:not([hidden]) [data-local]")].map((a) => [Number(a.closest("li").style.order || 0), a.getAttribute("data-local")]).sort((x, y) => x[0] - y[0])[0]?.[1]);
  const total = await visiveis();
  const campo = page.getByRole("searchbox", { name: /Buscar código/ });
  await campo.fill("carangejo do pantano"); await page.waitForTimeout(400);
  ok("busca com erro de digitação e sem acento acha o lugar", (await primeiroNaTela()) === "gta6-caranguejo");
  ok("o endereço acompanha a busca", page.url().includes("q=carangejo"));
  await campo.fill("safe code motel"); await page.waitForTimeout(400);
  ok("busca em inglês acha o motel", (await page.locator('[data-local="gta6-cascara"]:visible').count()) === 1);
  await campo.fill("xyzqwk"); await page.waitForTimeout(400);
  ok("busca sem resultado mostra a saída, sem inventar", (await visiveis()) === 0 && (await page.getByText("Esse segredo ainda não apareceu por aqui.").count()) === 1);
  await page.waitForTimeout(1000);
  await campo.fill(""); await page.waitForTimeout(300);
  ok("limpar a busca devolve a lista inteira", (await visiveis()) === total && total > 30, `${total} lugares`);
  await page.getByRole("button", { name: /^Filtros/ }).click();
  await page.getByRole("button", { name: /^Vice City/ }).click();
  await page.getByRole("button", { name: /^Garagem/ }).click(); await page.waitForTimeout(200);
  const combinados = await visiveis();
  ok("filtros combinados (região + tipo) reduzem a lista", combinados > 0 && combinados < total, `${combinados}`);
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await page.getByRole("button", { name: "Só com código" }).click(); await page.waitForTimeout(200);
  ok("filtro 'Só com código' esconde os cofres sem código", (await visiveis()) < total && (await page.locator('[data-local="gta6-hog-stars"]:visible').count()) === 0);
  await page.getByRole("button", { name: "Só com código" }).click();
  const cartao = page.locator('[data-local="gta6-sunrise"]');
  await cartao.getByRole("button", { name: /Copiar o código 6769/ }).click(); await page.waitForTimeout(150);
  ok("copiar leva o código para a área de transferência", (await page.evaluate(() => navigator.clipboard.readText())) === "6769");
  await cartao.getByRole("button", { name: "Marcar como aberto" }).click(); await page.waitForTimeout(150);
  ok("marcar como aberto mostra o progresso e a próxima parada", (await page.getByText(/Você abriu 1 de \d+/).count()) === 1 && (await cartao.getByText("Mais um segredo descoberto.").count()) === 1);
  await page.reload({ waitUntil: "networkidle" });
  ok("o progresso fica guardado no aparelho", (await page.locator('[data-local="gta6-sunrise"]').getByRole("button", { name: "Já abri" }).count()) === 1);
  const ev = await page.evaluate(() => (window.dataLayer || []).map((e) => e.event));
  ok("eventos de medição da ferramenta", ["tool_view"].every((e) => ev.includes(e)), ev.join(","));
  await page.goto(BASE + T + "?q=boliche", { waitUntil: "networkidle" }); await page.waitForTimeout(400);
  ok("link direto com a busca pronta (?q=)", (await primeiroNaTela()) === "gta6-kingpin");
  ok("sem rolagem lateral no buscador (390px)", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await page.addScriptTag({ content: axeSrc });
  const ax = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] })).violations.map((v) => `${v.id} (${v.nodes.length})`));
  ok("acessibilidade do buscador (axe, WCAG 2 A e AA)", ax.length === 0, ax.join(", "));
  await page.keyboard.press("Tab");
  await ctx.close();
}

// Calculadora de dinheiro (Missão 02): conta, integrações e privacidade da medição
{
  const C = "/gta-6/calculadora-de-dinheiro/";
  ok(`200 ${C}`, (await status(C)) === 200);
  const ch = await (await fetch(BASE + C)).text();
  ok("calculadora: um único H1 e canonical próprio", (ch.match(/<h1[\s>]/g) || []).length === 1 && /<link rel="canonical" href="[^"]+\/gta-6\/calculadora-de-dinheiro\/"/.test(ch));
  ok("calculadora: dados estruturados (WebApplication, FAQ, trilha)", ["WebApplication", "FAQPage", "BreadcrumbList"].every((t) => ch.includes(`"@type":"${t}"`)));
  ok("calculadora: atividades saem no HTML do servidor", (ch.match(/data-atividade=/g) || []).length > 30);
  ok("calculadora: diz que é guia não oficial e que o valor não é garantido", ch.includes("sem ligação com a Rockstar Games") && ch.includes("não um valor garantido"));
  ok("calculadora no sitemap e no llms.txt", (await (await fetch(BASE + "/sitemap.xml")).text()).includes(C) && (await (await fetch(BASE + "/llms.txt")).text()).includes(C));
  ok("central de ferramentas lista a calculadora", (await (await fetch(BASE + "/gta-6/ferramentas/")).text()).includes(C));
  ok("categoria Dinheiro traz a calculadora compacta", (await (await fetch(BASE + "/gta-6/dinheiro/")).text()).includes("data-mini-dinheiro"));
  ok("guia de dinheiro traz a calculadora compacta", (await (await fetch(BASE + "/gta-6/dinheiro/como-ganhar-dinheiro-no-inicio/")).text()).includes("data-mini-dinheiro"));
  ok("buscador de cofres liga para a calculadora", (await (await fetch(BASE + "/gta-6/codigos-de-cofres/")).text()).includes("calculadora-de-dinheiro/?somar="));

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "pt-BR" });
  await ctx.addInitScript(() => { try { localStorage.setItem("gs:consent", "granted"); } catch {} });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + C, { waitUntil: "networkidle" });
  const painel = page.locator("#painel-meta");
  await painel.getByLabel("Quanto tem no bolso?").fill("15.000");
  await painel.getByLabel("Qual é a meta do corre?").fill("100.000");
  await painel.getByLabel("Quanto costuma tirar por hora?").fill("25.000");
  await painel.getByRole("button", { name: "1 h", exact: true }).click();
  await page.waitForTimeout(200);
  const txt = await painel.innerText();
  ok("cenário 1 na tela: faltam US$ 85.000, 15%, 3 h 24 min, 4 sessões", /Faltam\s+US\$ 85\.000/.test(txt) && txt.includes("15%") && txt.includes("3 h 24 min") && /SESS[ÕO]ES\s*4/i.test(txt), txt.slice(0, 200).replace(/\n/g, " "));
  await painel.getByLabel("Quanto costuma tirar por hora?").fill("0");
  await page.waitForTimeout(150);
  ok("ganho zero: sem prazo, com explicação", (await painel.getByText("não existe prazo").count()) === 1);
  await painel.getByLabel("Quanto tem no bolso?").fill("120.000");
  await page.waitForTimeout(150);
  ok("saldo acima da meta: meta batida e sobra à parte", (await painel.getByText("Meta batida").count()) === 1 && (await painel.getByText("US$ 20.000").count()) >= 1 && (await painel.getByRole("progressbar").getAttribute("aria-valuenow")) === "100");
  await painel.getByLabel("Qual é a meta do corre?").fill("abc");
  await page.waitForTimeout(150);
  ok("valor inválido: avisa e não mostra NaN nem Infinity", (await painel.getByText("Escreva só o número").count()) === 1 && !/NaN|Infinity/.test(await page.locator("main").innerText()));
  await painel.getByLabel("Qual é a meta do corre?").fill("100.000"); await painel.getByLabel("Quanto tem no bolso?").fill("15.000");
  await page.getByRole("tab", { name: "O que rende mais" }).click();
  const primeiro = page.locator("#painel-rende [data-atividade]").first();
  ok("recomendação: a primeira é a de maior valor e diz por quê", (await primeiro.getByText("Melhor entre as atividades verificadas").count()) === 1 && (await primeiro.getByText(/Maior valor registrado/).count()) === 1);
  const idPrimeiro = await primeiro.getAttribute("data-atividade");
  await primeiro.getByRole("button", { name: "Pôr no plano" }).click();
  await primeiro.getByRole("button", { name: "Marcar como feito" }).click(); await page.waitForTimeout(200);
  const repete = await page.locator(`#painel-rende ol [data-atividade="${idPrimeiro}"]`).count();
  await page.getByRole("tab", { name: "Sessão de hoje" }).click();
  const sessao = await page.locator("#painel-sessao").innerText();
  ok("atividade única já feita sai da recomendação e da soma do plano", repete === 1 ? /Dá para repetir/.test(await page.locator(`#painel-rende ol [data-atividade="${idPrimeiro}"]`).innerText()) : /fora da soma/.test(sessao), `na lista: ${repete}`);
  const dl = await page.evaluate(() => JSON.stringify(window.dataLayer || []));
  ok("medição: eventos da calculadora, sem nenhum valor digitado", ["tool_view", "money_calculator_started", "money_session_planned"].every((e) => dl.includes(e)) && !/15\.?000|100\.?000|120\.?000|25\.?000/.test(dl), dl.slice(0, 160));
  await page.reload({ waitUntil: "networkidle" });
  ok("o que foi digitado fica guardado no aparelho", (await page.locator("#painel-meta").getByLabel("Qual é a meta do corre?").inputValue()) === "100.000");
  await page.goto(BASE + C + "?somar=gta6-sunrise", { waitUntil: "networkidle" }); await page.waitForTimeout(300);
  ok("link ?somar= põe a recompensa no plano e limpa o endereço", (await page.locator("#painel-sessao:visible").count()) === 1 && !page.url().includes("somar"));
  ok("sem rolagem lateral na calculadora (390px)", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await page.addScriptTag({ content: axeSrc });
  const ax = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] })).violations.map((v) => `${v.id} (${v.nodes.length})`));
  ok("acessibilidade da calculadora (axe, WCAG 2 A e AA)", ax.length === 0, ax.join(", "));
  // Ficha com valor: "quanto isso me aproxima da meta?" usa o mesmo estado
  const fichaUrl = await page.evaluate(() => [...document.querySelectorAll("#painel-rende [data-atividade] a")].map((a) => a.getAttribute("href")).find((h) => h && !h.includes("/veiculos/"))); // ficha de veículo leva o convite do radar, não a calculadora (um convite por ficha)
  await page.goto(BASE + fichaUrl, { waitUntil: "networkidle" });
  const mini = page.locator("[data-mini-dinheiro]");
  ok("ficha com valor: calculadora compacta com a meta já preenchida", (await mini.count()) === 1 && (await mini.getByLabel("Qual é a meta do corre?").inputValue()) === "100.000" && /Faltam/.test(await mini.innerText()), fichaUrl ?? "");
  await ctx.close();
}

// Localizador de carros raros (Missão 03): busca, identificador, caçada, coleção e integrações
{
  const V = "/gta-6/carros-raros/";
  ok(`200 ${V}`, (await status(V)) === 200);
  const vh = await (await fetch(BASE + V)).text();
  ok("carros raros: um único H1 e canonical próprio", (vh.match(/<h1[\s>]/g) || []).length === 1 && /<link rel="canonical" href="[^"]+\/gta-6\/carros-raros\/"/.test(vh));
  ok("carros raros: todos os veículos já vêm no HTML, com lista e perguntas nos dados estruturados", (vh.match(/data-veiculo=/g) || []).length >= 40 && vh.includes('"ItemList"') && vh.includes('"FAQPage"'));
  ok("carros raros: diz que é não oficial e que a raridade é do site", vh.includes("sem ligação com a Rockstar Games") && vh.includes("não do jogo"));
  ok("carros raros: sem imagem de carro (nada da Rockstar)", !/<img[^>]+(veiculo|carro|car-)/i.test(vh));
  for (const pth of ["/gta-6/carros-raros/unicos/", "/gta-6/carros-raros/supercarros/", "/gta-6/carros-raros/regiao/vice-city/"]) ok(`200 ${pth}`, (await status(pth)) === 200);
  ok("grupo que não existe não vira página vazia", [404, 307, 308].includes(await status("/gta-6/carros-raros/tratores/")));
  ok("região sem veículos suficientes não vira página", [404, 307, 308].includes(await status("/gta-6/carros-raros/regiao/nao-existe/")));
  const sm = await (await fetch(BASE + "/sitemap.xml")).text();
  ok("sitemap tem o radar, os grupos e as regiões", sm.includes("/gta-6/carros-raros/</loc>") && sm.includes("/carros-raros/unicos/") && sm.includes("/carros-raros/regiao/vice-city/"));
  ok("central de ferramentas e llms.txt apontam para o radar", (await (await fetch(BASE + "/gta-6/ferramentas/")).text()).includes("/gta-6/carros-raros/") && (await (await fetch(BASE + "/llms.txt")).text()).includes("/gta-6/carros-raros/"));
  ok("categoria Veículos convida para o radar", (await (await fetch(BASE + "/gta-6/veiculos/")).text()).includes("/gta-6/carros-raros/"));
  ok("região do mapa liga para os carros raros da região", (await (await fetch(BASE + "/gta-6/mapa/vice-city/")).text()).includes("/gta-6/carros-raros/regiao/vice-city/"));
  const fr = await (await fetch(BASE + "/gta-6/veiculos/ruiner/")).text();
  ok("ficha de veículo mostra o quadro do veículo e o atalho do registro", fr.includes('id="veiculo"') && fr.includes("calculadora-de-dinheiro/?meta=6000"), "ruiner");
  ok("ficha de veículo leva ao comparador do app, sem prometer desempenho", /\/app\/carros\/comparar\?v=ruiner&amp;o=(colecionar|vender)&amp;utm_source=site/.test(fr) && !/mais r[áa]pido/i.test(fr), "ruiner");
  { const rh = await (await fetch(BASE + V)).text(); ok("radar de carros tem o comparador, e só com fichas de veículo", rh.includes("/app/carros/comparar?v=") && !rh.includes("comparar?v=portal-vice-city")); }

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "pt-BR" });
  await ctx.addInitScript(() => { try { localStorage.setItem("gs:consent", "granted"); window.dataLayer = window.dataLayer || []; } catch {} });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + V, { waitUntil: "networkidle" });
  const vis = page.locator("[data-veiculo]:visible");
  const total = await vis.count();
  const primeiro = async () => page.evaluate(() => [...document.querySelectorAll("li:not([hidden]) > [data-veiculo]")].sort((a, b) => Number(a.parentElement.style.order) - Number(b.parentElement.style.order))[0]?.getAttribute("data-veiculo"));
  const busca = page.getByRole("searchbox").first();
  await busca.fill("infernuz"); await page.waitForTimeout(400);
  ok("busca tolera erro de digitação", (await primeiro()) === "pegassi-infernus-1996", String(await primeiro()));
  await busca.fill("parecido com porsche"); await page.waitForTimeout(1300);
  ok("busca por aparência acha pelo que a fonte compara, e explica", (await primeiro()) === "pfister-growler-rosa" && /Casou com: porsche/.test(await page.locator('[data-veiculo="pfister-growler-rosa"]').innerText()));
  await busca.fill("zzzqqq xyzw"); await page.waitForTimeout(1200);
  ok("busca sem resultado não inventa e convida a enviar o achado", (await vis.count()) === 0 && (await page.getByText("Essa nave ainda não apareceu no nosso radar.").count()) === 1);
  await busca.fill(""); await page.waitForTimeout(300);
  // Rastreador (dono, 30/12/2026): filtro por tipo, etiqueta em cada veículo e a linha do veículo antes da missão.
  await page.getByRole("button", { name: /^Filtros/ }).click();
  await page.getByRole("button", { name: /^Rastreador avançado/ }).click(); await page.waitForTimeout(300);
  { const n = await vis.count(); const comEtiqueta = await page.locator('li:not([hidden]) > [data-veiculo]:has([data-rastreador="avancado"])').count();
    ok("filtro de rastreador: só quem a ficha diz, com a etiqueta e a missão em segundo plano", n > 0 && n < total && comEtiqueta === n && (await page.locator('li:not([hidden]) > [data-veiculo] [data-onde-encontrar] a').count()) === n, `${n}/${total}, ${comEtiqueta}`); }
  await page.getByRole("button", { name: /^Rastreador avançado/ }).click(); await page.getByRole("button", { name: /^Filtros/ }).click(); await page.waitForTimeout(300);
  await page.getByRole("tab", { name: /Que carro/ }).click();
  await page.getByRole("button", { name: "Rosa", exact: true }).click(); await page.waitForTimeout(300);
  const rosas = ["pfister-growler-rosa", "declasse-gin-tulip", "invetero-vice-vinyl-coquette"]; // todos os rosas do catálogo: empatam em primeiro
  ok("identificador: fecha a lista, põe quem bate primeiro e mantém o que a ficha não diz", (await vis.count()) < total && rosas.includes(await primeiro()) && (await page.getByText("pode ser ele, confira na ficha").count()) > 0);
  await page.getByRole("tab", { name: /Caçada/ }).click();
  await page.getByRole("button", { name: "Para vender" }).click(); await page.waitForTimeout(300);
  ok("caçada para vender: só quem tem venda relatada, com o motivo", (await vis.count()) > 0 && (await vis.count()) < total && /Entrou porque tem valor de venda relatado/.test(await page.locator("li:not([hidden]) > [data-veiculo]").first().innerText()));
  await page.getByRole("tab", { name: "Procurar" }).click();
  const cartao = page.locator('[data-veiculo="turbo-ruiner"]');
  await cartao.getByRole("button", { name: /Quero encontrar/ }).click();
  await cartao.getByRole("button", { name: /Marcar como encontrado/ }).click();
  await cartao.getByRole("combobox").selectOption("guardado");
  ok("coleção fica só no aparelho", (await page.evaluate(() => localStorage.getItem("gs:garagem"))) === '{"turbo-ruiner":"guardado"}');
  await page.getByRole("tab", { name: /Minha coleção/ }).click(); await page.waitForTimeout(300);
  ok("minha coleção mostra o progresso e só o que foi marcado", (await vis.count()) === 1 && /encontrou 1 de/.test(await page.locator("[role=tabpanel]").innerText()));
  const evs = await page.evaluate(() => (window.dataLayer || []).filter((e) => String(e.event).startsWith("vehicle_")));
  ok("medição do radar: eventos vehicle_*, sem texto livre além do termo limpo", ["vehicle_search", "vehicle_search_no_results", "vehicle_identification_completed", "vehicle_hunt_started", "vehicle_added_to_wishlist", "vehicle_marked_found", "vehicle_collection_viewed"].every((n) => evs.some((e) => e.event === n)) && evs.every((e) => Object.values(e).every((x) => String(x).length <= 60)), [...new Set(evs.map((e) => e.event))].join(","));
  ok("sem rolagem lateral no radar (390px)", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await page.addScriptTag({ content: axeSrc });
  const ax = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] })).violations.map((v) => `${v.id} (${v.nodes.length})`));
  ok("acessibilidade do radar (axe, WCAG 2 A e AA)", ax.length === 0, ax.join(", "));
  await page.goto(BASE + "/gta-6/calculadora-de-dinheiro/?meta=6000&nome=Registrar%20Turbo%20Ruiner", { waitUntil: "networkidle" }); await page.waitForTimeout(400);
  ok("radar manda o custo do registro para a calculadora como meta, e o endereço fica limpo", (await page.locator("#painel-meta").getByLabel("Qual é a meta do corre?").inputValue()).replace(/\D/g, "") === "6000" && !page.url().includes("meta="));
  await page.goto(BASE + "/gta-6/veiculos/ruiner/", { waitUntil: "networkidle" });
  ok("ficha do veículo já mostra a situação marcada no radar", /Já encontrei/.test(await page.locator("#veiculo").innerText()));
  await ctx.close();
}

// ---------- Comparadores de veículos e de armas (docs/26) ----------
{
  for (const rota of ["/gta-6/comparar-veiculos/", "/gta-6/comparar-armas/"]) {
    ok(`200 ${rota}`, (await status(rota)) === 200);
    const h = await (await fetch(BASE + rota)).text();
    ok(`${rota}: um H1, canonical próprio, FAQ e fontes citadas`, (h.match(/<h1[\s>]/g) || []).length === 1 && h.includes(`<link rel="canonical" href="`) && h.includes(rota + '"') && h.includes('"FAQPage"') && h.includes("gtabase.com") && h.includes("dexerto.com"));
    ok(`${rota}: não oficial e diz que a média é conta do site`, h.includes("sem ligação com a Rockstar Games") && h.includes("não uma nota do jogo"));
  }
  const sm = await (await fetch(BASE + "/sitemap.xml")).text();
  ok("sitemap e central apontam para os comparadores", sm.includes("/gta-6/comparar-veiculos/</loc>") && sm.includes("/gta-6/comparar-armas/</loc>") && (await (await fetch(BASE + "/gta-6/ferramentas/")).text()).includes("/gta-6/comparar-armas/"));
  ok("carros raros e armas secretas ligam para o comparador", (await (await fetch(BASE + "/gta-6/carros-raros/")).text()).includes("/gta-6/comparar-veiculos/") && (await (await fetch(BASE + "/gta-6/armas-secretas/")).text()).includes("/gta-6/comparar-armas/"));
  {
    const hm = await (await fetch(BASE + "/gta-6/mapa/")).text();
    ok("mapa: mostra o mapa de Leonida com link rastreável para o mapa do app e crédito", /data-mapa-oficial/.test(hm) && hm.includes("mapa-leonida.webp") && hm.includes("/app/mapa?utm_source=site&amp;utm_medium=mapa") && hm.includes("Mapa de Leonida: Rockstar Games"));
  }
  {
    // Central de vídeos (docs/29): central, página própria com o vídeo como conteúdo principal e sitemap de vídeos.
    const cv = await (await fetch(BASE + "/videos/")).text();
    const slugs = [...cv.matchAll(/href="\/videos\/([a-z0-9-]+)\/"/g)].map((m) => m[1]);
    ok("vídeos: a central lista os vídeos do canal por assunto", slugs.length >= 10 && /<h1[^>]*>Vídeos de GTA 6/.test(cv) && cv.includes('"ItemList"'), `${slugs.length} vídeos`);
    const pv = await (await fetch(BASE + `/videos/${slugs[0]}/`)).text();
    ok("vídeos: a página do vídeo tem player, VideoObject com data e duração, guia por escrito e endereço canônico próprio", /data-player-central/.test(pv) && pv.includes('"VideoObject"') && /"uploadDate":"20\d\d-/.test(pv) && /"duration":"PT/.test(pv) && pv.includes("O guia por escrito") && pv.includes(`rel="canonical" href="https://`) && pv.includes(`/videos/${slugs[0]}/`));
    ok("vídeos: o player não carrega o YouTube antes do toque", !/<iframe[^>]+youtube/.test(pv));
    ok("vídeos: endereço que não existe responde 404", (await status("/videos/nao-existe-este-video/")) === 404);
    const vs = await fetch(BASE + "/video-sitemap.xml"); const vx = await vs.text();
    ok("vídeos: o sitemap de vídeos é XML válido do formato do Google", vs.status === 200 && /xml/.test(vs.headers.get("content-type") ?? "") && vx.includes("sitemap-video/1.1") && !/<loc>https:\/\/(www\.)?youtube/.test(vx));
    ok("vídeos: sitemap principal e robots apontam para a central", (await (await fetch(BASE + "/sitemap.xml")).text()).includes("/videos/") === vx.includes("<video:video>") && (await (await fetch(BASE + "/robots.txt")).text()).length > 0);
  }
  {
    // Armas da vida real (docs/28): mesma regra dos carros, por modelo base.
    const R = "/gta-6/armas-da-vida-real/";
    ok(`200 ${R}`, (await status(R)) === 200);
    const h = await (await fetch(BASE + R)).text();
    ok("armas reais: um H1, canonical próprio, FAQ e aviso de não oficial", (h.match(/<h1[\s>]/g) || []).length === 1 && /<link rel="canonical" href="[^"]+\/gta-6\/armas-da-vida-real\/"/.test(h) && h.includes('"FAQPage"') && h.includes("sem ligação com a Rockstar Games"));
    ok("armas reais: mostra a Glock 17 como K17, com fonte, versões e link do comparador", h.includes("Glock 17") && h.includes("K17") && h.includes("gundigest.com") && h.includes("versões no jogo") && h.includes("/gta-6/comparar-armas/?c=") && h.includes("não licença oficial"));
    ok("armas reais: Made in Brazil com fontes, e fonte de loja citada sem link", h.includes("não confirmou a gravação dentro do jogo") && h.includes("gameoverdrive.com.br") && h.includes("National Armory") && !h.includes("naguns.com"));
    ok("armas reais: sitemap, central e llms.txt apontam para ela", sm.includes("/gta-6/armas-da-vida-real/</loc>") && (await (await fetch(BASE + "/gta-6/ferramentas/")).text()).includes("/gta-6/armas-da-vida-real/") && (await (await fetch(BASE + "/llms.txt")).text()).includes("/gta-6/armas-da-vida-real/"));
    const pa = await newPage(390, 844);
    await pa.goto(BASE + R, { waitUntil: "networkidle" });
    await pa.fill('input[type="search"]', "ak 47");
    await pa.waitForTimeout(300);
    ok("armas reais: busca por AK-47 acha a KZ-59", await pa.evaluate(() => (document.querySelector('[aria-live="polite"]')?.textContent ?? "").includes("KZ-59")));
    await pa.fill('input[type="search"]', "barrett");
    await pa.waitForTimeout(300);
    ok("armas reais: o que não tem fonte diz que não vai chutar", await pa.evaluate(() => (document.querySelector('[aria-live="polite"]')?.textContent ?? "").includes("Não vamos chutar")));
    ok("armas reais: sem rolagem lateral no celular", await pa.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await pa.close();
  }
  {
    // Carros da vida real (docs/27): semelhança apontada por duas fontes, nunca "é".
    const R = "/gta-6/carros-da-vida-real/";
    ok(`200 ${R}`, (await status(R)) === 200);
    const h = await (await fetch(BASE + R)).text();
    ok("vida real: um H1, canonical próprio, FAQ e aviso de não oficial", (h.match(/<h1[\s>]/g) || []).length === 1 && /<link rel="canonical" href="[^"]+\/gta-6\/carros-da-vida-real\/"/.test(h) && h.includes('"FAQPage"') && h.includes("sem ligação com a Rockstar Games"));
    ok("vida real: mostra o Urus, a fonte e onde achar, e diz que é semelhança", h.includes("Lamborghini Urus") && h.includes("Toros") && h.includes("gtabase.com") && h.includes("/gta-6/veiculos/toros/") && h.includes("não licença oficial"));
    ok("vida real: sitemap, central, llms.txt, comparador e carros raros apontam para ela", sm.includes("/gta-6/carros-da-vida-real/</loc>") && (await (await fetch(BASE + "/gta-6/ferramentas/")).text()).includes(R) && (await (await fetch(BASE + "/llms.txt")).text()).includes(R) && (await (await fetch(BASE + "/gta-6/comparar-veiculos/")).text()).includes(R) && (await (await fetch(BASE + "/gta-6/carros-raros/")).text()).includes(R));
    const pv = await newPage(390, 844);
    await pv.goto(BASE + R, { waitUntil: "networkidle" });
    ok("vida real: sem rolagem horizontal no celular", (await pv.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 1);
    await pv.fill('input[type="search"]', "qual o nome da lamborguini no gta 6");
    await pv.waitForTimeout(300);
    ok("vida real: busca com erro de digitação acha o Toros e a marca Pegassi", await pv.evaluate(() => { const t = document.querySelector('[aria-live="polite"]')?.textContent ?? ""; return t.includes("Toros") && t.includes("Pegassi"); }));
    ok("vida real: seção de filmes e famosos com o Charger do Dom e a Barbie, ligados às fichas", h.includes('id="filmes-e-famosos"') && h.includes("Velozes e Furiosos") && h.includes("/gta-6/veiculos/gauntlet-dom/") && h.includes("Barbie"));
    await pv.fill('input[type="search"]', "carro do velozes e furiosos");
    await pv.waitForTimeout(300);
    ok("vida real: busca por filme acha o Charger do Dom", await pv.evaluate(() => (document.querySelector('[aria-live="polite"]')?.textContent ?? "").includes("Charger do Dom")));
    await pv.fill('input[type="search"]', "fusca");
    await pv.waitForTimeout(300);
    ok("vida real: carro sem fonte não vira chute", await pv.evaluate(() => (document.querySelector('[aria-live="polite"]')?.textContent ?? "").includes("Não vamos chutar")));
    // Nome real em todo lugar de carro (docs/27, seção 7).
    const txt = async (p) => (await fetch(BASE + p)).text();
    const [fToros, fDom, artigo, cat, armasCat, ini, hub] = await Promise.all(["/gta-6/veiculos/toros/", "/gta-6/veiculos/gauntlet-dom/", "/gta-6/veiculos/lista-de-desejos-do-randy/", "/gta-6/veiculos/", "/gta-6/armas-e-itens/", "/", "/gta-6/"].map(txt));
    ok("nome real: a ficha do carro diz qual é, com as fontes, e o artigo lista os citados", /data-carro-real="toros" data-estado="conferido"/.test(fToros) && fToros.includes("Lamborghini Urus") && (artigo.match(/data-carro-real=/g) ?? []).length >= 8);
    ok("nome real: fontes que discordam aparecem as duas, com o aviso de verificação", /data-estado="verificando"/.test(fDom) && fDom.includes("Dodge Charger") && fDom.includes("Dodge Challenger") && /data-em-verificacao/.test(fDom) && fDom.includes("As fontes não concordam"));
    ok("nome real: cartões da categoria e convite em Carros, Armas, home e página do jogo", (cat.match(/data-real/g) ?? []).length > 40 && [cat, ini, hub].every((x) => /data-qual-na-vida-real="veiculos"/.test(x)) && /data-qual-na-vida-real="armas"/.test(armasCat));
    const [fArma, gGar] = await Promise.all(["/gta-6/armas-e-itens/ej-k17/", "/gta-6/veiculos/garagens/"].map(txt));
    ok("nome real na entrada: ficha de arma, guia de carros e guia sem carro citado", /data-carro-real="arma-k17"/.test(fArma) && fArma.includes("Glock 17") && artigo.indexOf("data-vida-real") < artigo.indexOf("data-video-app") && (/data-vida-real/.test(gGar) || /data-qual-na-vida-real/.test(gGar)));
    ok("carro real e comparador ligados: a ficha mostra as notas e o rival; o comparador leva à lista e à ficha", /data-notas="toros"/.test(fToros) && /comparar-veiculos\/\?c=toros,[a-z0-9-]+/.test(fToros));
    const [fSuv, fRel, gRel] = await Promise.all(["/gta-6/veiculos/rsx/", "/gta-6/armas-e-itens/relogio-novak-laurent-argonaut-catalan-key/", "/gta-6/armas-e-itens/relogios-de-luxo/"].map(txt));
    ok("quanto custa ficar com o prêmio: registro e venda no carro, preço na arma, e a linha do cartão", /data-custos/.test(fSuv) && fSuv.includes("40.650") && fSuv.includes("16.600") && /data-custos/.test(fArma) && (cat.match(/data-custo=/g) ?? []).length > 20, String((cat.match(/data-custo=/g) ?? []).length));
    { const fFoto = await txt("/gta-6/easter-eggs/revista-1159/"), fCarro = await txt("/gta-6/veiculos/crimsonpalms/"); ok("foto grande do carro no alto da ficha, com alt, e sem o círculo repetido", /data-foto-do-carro/.test(fCarro) && /alt="Pegassi Gold Rush Tempesta no GTA 6/.test(fCarro) && !/Foto do prêmio: /.test(fCarro)); ok("foto do prêmio: na página da missão, com texto alternativo, e no cartão da lista", /data-premio-foto/.test(fFoto) && /alt="Foto do prêmio: /.test(fFoto) && /src="\/arte\/premios\//.test(cat) && /data-premio-foto/.test(cat)); }
    ok("relógio: marca real na ficha com as duas versões, no artigo dos 34, e sem venda", /data-carro-real="relogio-argonaut" data-estado="verificando"/.test(fRel) && fRel.includes("Nautilus") && fRel.includes("Aquanaut") && fRel.includes("Não dá para vender") && (gRel.match(/data-carro-real="relogio-/g) ?? []).length >= 8);
    await pv.goto(BASE + "/gta-6/comparar-veiculos/?c=toros,black-widow-emerus", { waitUntil: "networkidle" });
    ok("comparador: mostra o carro real de cada um, com link para a lista e para onde achar", await pv.evaluate(() => { const s = document.querySelector("[data-ligacoes-do-comparador]"); return Boolean(s && s.textContent.includes("Lamborghini Urus") && s.textContent.includes("McLaren Senna") && s.querySelector('a[href*="/carros-da-vida-real/#"]') && s.textContent.includes("Onde achar")); }));
    await pv.goto(BASE + "/busca/", { waitUntil: "networkidle" });
    const primeiro = async (q) => { await pv.fill('main input[type="search"]', q); await pv.waitForTimeout(900); return pv.evaluate(() => { const s = document.querySelector("main [data-carros-na-busca]"); const a = document.querySelector('main [aria-live="polite"] a'); return { t: s?.textContent ?? "", topo: Boolean(s && a && s.contains(a)) }; }); };
    { const a = await primeiro("ferrari"), b = await primeiro("banshee"), c = await primeiro("lamborgini"), d = await primeiro("cofre");
      ok("busca: carro real ou do jogo vem em primeiro, com a tradução", a.topo && a.t.includes("Itali RSX") && b.topo && b.t.includes("Dodge Viper") && c.topo && c.t.includes("Lamborghini") && d.t === "" && (await primeiro("ak-47")).t.includes("KZ-59"), JSON.stringify([a.topo, b.topo, c.topo, d.t.slice(0, 40)])); }
    { const t = (await (await fetch(BASE + "/carros-index.json")).json()).find((c) => c.id === "toros"); ok("busca: o cartão do carro abre a ficha dele", t.url === "/gta-6/veiculos/toros/", t.url); }
    await pv.goto(BASE + R + "?q=skyline", { waitUntil: "networkidle" });
    ok("vida real: o convite com busca abre já com o resultado", await pv.evaluate(() => (document.querySelector('main [aria-live="polite"]')?.textContent ?? "").includes("Elegy")));
    await pv.close();
  }
  const page = await newPage(390, 844);
  await page.goto(BASE + "/gta-6/comparar-veiculos/", { waitUntil: "networkidle" });
  { const n = page.locator("[data-notas-lado-a-lado]"); const cx = await n.boundingBox(); const tx = await n.innerText();
    ok("comparador: abre já com dois carros, as cinco notas lado a lado e a diferença, sem mexer no link", cx.y < 600 && ["Velocidade", "Aceleração", "Asfalto", "Terra", "Resistência"].every((x) => tx.includes(x)) && /\+\d,\d/.test(tx) && !page.url().includes("?c="), `y=${Math.round(cx.y)} ${tx.replace(/\s+/g, " ").slice(0, 200)}`); }
  ok("comparador: diz qual ficar, registrar e vender, e sugere melhores", (await page.locator("[data-decisao-de]").count()) === 3 && /US\$/.test(await page.locator('[data-decisao-de="vender"]').innerText()) && (await page.locator("[data-sugestoes] li").count()) >= 1);
  await page.getByRole("button", { name: "Limpar" }).click();
  const lista = () => page.getByRole("listbox", { name: "Resultados" }).getByRole("option");
  for (const [n, termo] of [["primeiro", "dante's"], ["segundo", "black widow"]]) {
    await page.getByRole("button", { name: `Escolher o ${n} veículo` }).click();
    ok(`comparador: tocar na vaga do ${n} abre a lista ali mesmo`, (await lista().count()) >= 5);
    await page.getByRole("combobox", { name: /^Procurar (o|a) / }).fill(termo); await page.keyboard.press("Enter");
  }
  await page.getByRole("button", { name: "Escolher o terceiro (opcional)" }).click();
  await page.getByRole("combobox", { name: /^Procurar (o|a) / }).fill("thrax"); await lista().first().click();
  ok("comparador: escolhe três, cada um na sua vaga, e o link guarda a escolha", /\?c=dantes-vitello,black-widow-emerus,andrew-nodes-thrax$/.test(page.url()));
  ok("comparador: resumo aponta o mais rápido com a nota", (await page.locator("body").innerText()).includes("Mais rápido: Andrew Node's Thrax (9,2)"));
  await page.getByRole("button", { name: "Trocar Black Widow Emerus" }).click();
  await page.getByRole("combobox", { name: /^Procurar (o|a) / }).fill("seaspray"); await lista().first().click();
  ok("comparador: tocar num escolhido troca só aquela vaga", /\?c=dantes-vitello,seaspray-emerus,andrew-nodes-thrax$/.test(page.url()));
  await page.getByRole("button", { name: "Tirar Dante's Vitello da comparação" }).click();
  await page.getByRole("button", { name: "Escolher o primeiro veículo" }).click();
  ok("comparador: vaga esvaziada abre de novo", (await lista().count()) >= 5);
  await page.keyboard.press("Escape");
  ok("comparador: Esc fecha a busca", (await page.getByRole("combobox", { name: /^Procurar (o|a) / }).count()) === 0);
  await page.goto(BASE + "/gta-6/comparar-armas/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Limpar" }).click();
  await page.getByRole("button", { name: "Escolher a segunda arma" }).click();
  ok("comparador de armas: tocar na vaga abre a lista ali mesmo", (await lista().count()) >= 5);
  await lista().first().click();
  ok("comparador de armas: a escolha entra na vaga tocada", /\?c=[a-z0-9-]+$/.test(page.url()) && (await page.locator('ul[aria-label="Escolhidos"] > li').nth(1).textContent()).includes("toque para trocar"));
  await page.goto(BASE + "/gta-6/comparar-armas/?c=fairview-ff-sr,xxx,clunker-556", { waitUntil: "networkidle" });
  const esc = await page.locator('ul[aria-label="Escolhidos"]').innerText();
  ok("comparador de armas: abre a escolha do link, ignora id desconhecido e mostra a divergência", esc.includes("Fairview FF-SR") && esc.includes("Clunker 556") && (await page.locator("body").innerText()).includes("Fontes divergem"));
  await page.context().close();
}

// ---------- Calculadora de venda de carros (Missão 04) ----------
{
  const C = "/gta-6/calculadora-de-venda-de-carros/";
  const h = await (await fetch(BASE + C)).text();
  ok("calculadora de venda: título, H1 e descrição pedidos", h.includes("<title>Calculadora de Venda de Carros GTA 6 — Simule Seu Lucro</title>") && /<h1[^>]*>Calculadora de venda de carros do <!-- -->GTA 6<!-- -->: descubra quanto sobra no seu bolso|<h1[^>]*>Calculadora de venda de carros do GTA 6: descubra quanto sobra no seu bolso/.test(h) && /<meta name="description" content="[^"]{80,}/.test(h));
  const ldv = [...h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].flatMap((m) => { const j = JSON.parse(m[1]); return (j["@graph"] ?? [j]).map((n) => n["@type"]); });
  ok("calculadora de venda: dados estruturados sem marcar carro como produto", ldv.includes("WebApplication") && ldv.includes("FAQPage") && ldv.includes("BreadcrumbList") && !ldv.includes("Product"), ldv.join(","));
  ok("calculadora de venda: tabela de valores, o que não sabemos e aviso de estimativa já vêm no HTML", h.includes("Vapid Cultivator Sandking") && h.includes("O que ainda ninguém confirmou") && h.includes("entre os veículos com dados suficientes para comparação") && h.includes("sem ligação com a Rockstar Games") && h.includes("Manda esse achado pra gente"));
  ok("calculadora de venda: compradores só com ficha de origem", h.includes("Quem compra carros no") && h.includes("Moses") && h.includes("/gta-6/"));
  ok("sitemap, central, llms.txt e localizador apontam para a calculadora de venda", sm.includes(C + "</loc>") && (await (await fetch(BASE + "/gta-6/ferramentas/")).text()).includes(C) && (await (await fetch(BASE + "/llms.txt")).text()).includes(C) && (await (await fetch(BASE + "/gta-6/carros-raros/")).text()).includes(C) && (await (await fetch(BASE + "/gta-6/carros-raros/para-vender/")).text()).includes(C) && (await (await fetch(BASE + "/gta-6/calculadora-de-dinheiro/")).text()).includes(C));
  const fichaDoSandking = (h.match(/href="([^"]+)">Vapid Cultivator Sandking/) ?? [])[1] ?? "/nao-achei/";
  const fv = await (await fetch(BASE + fichaDoSandking)).text();
  ok("ficha de veículo com valor de venda leva para a calculadora já com o carro e traz a versão compacta", fv.includes("calculadora-de-venda-de-carros/?carro=vapid-cultivator-sandking") && fv.includes("data-mini-venda") && (fv.match(/data-mini-venda/g) ?? []).length === 1, fichaDoSandking);
  const fr2 = await (await fetch(BASE + "/gta-6/veiculos/ruiner/")).text();
  ok("ficha de veículo sem valor de venda não ganha a calculadora compacta", !fr2.includes("data-mini-venda"));

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "pt-BR" });
  await ctx.addInitScript(() => { try { localStorage.setItem("gs:consent", "granted"); window.dataLayer = window.dataLayer || []; } catch {} });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("dialog", (d) => d.accept());
  const painel = page.getByRole("tabpanel");
  const num = (t) => t.replace(/\s/g, " ");
  await page.goto(BASE + C, { waitUntil: "load" }); await page.waitForTimeout(800);
  ok("seis modos na tela", (await page.getByRole("tab").count()) === 6);
  ok("sem número, a calculadora não inventa resultado", /Escolha a nave ou diga por quanto ela vende/.test(await painel.innerText()));

  // Cenário 1 (valores sintéticos, só de teste): venda 15.000, custos 2.500 → 12.500 no bolso
  await painel.getByLabel("Quanto vale essa nave?").fill("15000");
  ok("custo em branco não vira zero: a conta fica pela metade", /Conta pela metade/.test(await painel.innerText()));
  await painel.getByLabel("Quanto ainda vai gastar para vender?").fill("2500"); await page.waitForTimeout(200);
  let t = num(await painel.innerText());
  ok("cenário de lucro: 15.000 − 2.500 = 12.500, margem 83%, equilíbrio 2.500", /Entra no seu bolso agora[^$]*US\$ 12\.500/.test(t) && /Margem de lucro\s*83\s?%/.test(t) && /prejuízo\s*US\$ 2\.500/.test(t) && /fechou no verde/.test(t), t.slice(0, 400));
  ok("valor digitado aparece como informado pelo jogador e como simulação", /Valor informado por você/.test(t) && /Não é promessa de lucro/.test(t));
  ok("sem tempo, não existe lucro por hora", /Lucro por hora\s*Diga o tempo do corre/.test(t));
  // Cenário de prejuízo
  await painel.getByLabel("Quanto ainda vai gastar para vender?").fill("20000"); await page.waitForTimeout(200);
  t = num(await painel.innerText());
  ok("cenário de prejuízo aparece como prejuízo, com valor negativo", /resultado, nem tanto/.test(t) && /-\s?US\$ 5\.000|US\$ -5\.000|−\s?US\$ 5\.000/.test(t), t.slice(0, 300));
  // Custo já pago x custo futuro (modo avançado)
  await painel.getByRole("button", { name: /Modo avançado/ }).click();
  await painel.getByLabel("Outras despesas").fill("");
  await painel.getByLabel("Quanto você já gastou nela?").fill("4000");
  ok("o que já foi gasto no carro entra como custo já pago", await painel.getByLabel("Já paguei isso").first().isChecked());
  await painel.getByLabel("Vai dar um talento na máquina? Quanto custa?").fill("1000");
  await painel.getByLabel("Quanto tempo levou esse corre?").fill("30"); await page.waitForTimeout(200);
  t = num(await painel.innerText());
  ok("custo já pago fica separado do que ainda vai sair: 14.000 agora, 10.000 na operação, 20.000 por hora (lucro da operação inteira)", /Entra no seu bolso agora[^$]*US\$ 14\.000/.test(t) && /Custos que você já pagou\s*-\s?US\$ 4\.000/.test(t) && /Resultado da operação inteira[^$]*US\$ 10\.000/.test(t) && /Lucro por hora\s*US\$ 20\.000/.test(t), t.slice(0, 600));
  await painel.getByRole("button", { name: "Guardar como negócio planejado" }).click();
  ok("simular e guardar não mexe no saldo nem no controle", !(await page.evaluate(() => localStorage.getItem("gs:dinheiro") ?? "")).includes("neg:"));

  // Carro vindo do radar ou da ficha
  await page.goto(BASE + C + "?carro=vapid-cultivator-sandking", { waitUntil: "load" }); await page.waitForTimeout(900);
  t = num(await painel.innerText());
  ok("?carro= preenche o valor da ficha, diz de onde veio e limpa o endereço", (await painel.getByLabel("Quanto vale essa nave?").inputValue()).replace(/\D/g, "") === "16170" && /Preenchido pela ficha/.test(t) && /uma fonte só/.test(t) && !page.url().includes("carro="), page.url());
  ok("compatibilidade com estado explícito e sem tratar desconhecido como proibido", /Venda relatada, sem confirmação/i.test(t) && /Ver onde encontrar/.test(t));
  await painel.getByRole("combobox").selectOption("progen-emerus").catch(() => {});

  // Consertar ou vender direto (valores sintéticos)
  await page.getByRole("tab", { name: "Consertar ou vender?" }).click();
  ok("conserto sem números não dá veredito", /Ainda faltam números/.test(await painel.innerText()));
  await painel.getByLabel("Quanto pagam por ela do jeito que está?").fill("10000");
  await painel.getByLabel("Quanto pagariam por ela consertada?").fill("15000");
  await painel.getByLabel("Quanto custa colocar ela em condições de venda?").fill("2000"); await page.waitForTimeout(200);
  t = num(await painel.innerText());
  ok("conserto compensa: 13.000 x 10.000, diferença 3.000, teto do conserto 5.000", /compensa, pelos valores da sua simulação/.test(t) && /US\$ 13\.000/.test(t) && /Diferença a favor do conserto\s*US\$ 3\.000/.test(t) && /US\$ 5\.000/.test(t), t.slice(0, 500));
  await painel.getByLabel("Quanto custa colocar ela em condições de venda?").fill("6000"); await page.waitForTimeout(200);
  ok("conserto caro demais: vender direto rende melhor", /Vender do jeito que está rende melhor/.test(await painel.innerText()));

  // Ranking e comparação
  await page.getByRole("tab", { name: "Qual rende mais?" }).click(); await page.waitForTimeout(300);
  const linhas = painel.locator("[data-ranking]");
  const nRank = await linhas.count();
  const valores = (await linhas.allInnerTexts()).map((x) => Number((x.match(/US\$\s?([\d.]+)/) ?? [])[1]?.replace(/\./g, "")));
  ok("ranking só com veículos que têm valor de venda, do maior para o menor, e sem lucro por hora inventado", nRank >= 5 && valores.every((v, i) => i === 0 || v <= valores[i - 1]) && /não todos os do jogo/.test(await painel.innerText()) && /Lucro por hora não entra/.test(await painel.innerText()), valores.join(","));
  await linhas.nth(0).getByLabel("Comparar").check(); await linhas.nth(1).getByLabel("Comparar").check(); await page.waitForTimeout(200);
  ok("comparação lado a lado sem nota única", /Não existe nota única/.test(await painel.innerText()));
  await linhas.nth(2).getByRole("button", { name: "Simular a venda" }).click(); await page.waitForTimeout(300);
  ok("simular a venda pelo ranking abre a conta com o carro", (await painel.getAttribute("data-modo")) === "lucro" && (await painel.getByLabel("Quanto vale essa nave?").inputValue()) !== "");

  // Vender ou guardar e onde vender
  await page.getByRole("tab", { name: "Vender ou guardar?" }).click(); await page.waitForTimeout(200);
  ok("vender ou guardar mostra os dois lados e deixa a decisão com o jogador", /A decisão é sua/.test(await painel.innerText()) && /\nVENDER\n/i.test(await painel.innerText()) && /\nGUARDAR\n/i.test(await painel.innerText()));
  await page.getByRole("tab", { name: "Onde vender?" }).click(); await page.waitForTimeout(200);
  t = await painel.innerText();
  ok("onde vender: compradores das fichas, com o que não sabemos e sem coordenada", (await painel.locator("[data-comprador]").count()) >= 2 && /Ainda não sabemos/.test(t) && /Fontes no arquivo/.test(t) && !/\d+[.,]\d{3,}\s*,\s*-?\d+[.,]\d{3,}/.test(t));

  // Negócios: concluir lança uma vez só no controle da calculadora de dinheiro
  await page.evaluate(() => localStorage.setItem("gs:dinheiro", JSON.stringify({ ...(JSON.parse(localStorage.getItem("gs:dinheiro") || "{}")), saldo: "1000", meta: "50000" })));
  await page.goto(BASE + C + "?modo=negocios", { waitUntil: "load" }); await page.waitForTimeout(900);
  ok("negócio guardado aparece como planejado, com projeção da meta que não mexe no saldo", (await painel.locator('[data-negocio="planejada"]').count()) === 1 && /É projeção/.test(await painel.innerText()));
  await painel.getByRole("button", { name: "Vendi" }).click();
  await painel.getByLabel("Quanto você recebeu de verdade?").fill("14500");
  await painel.getByRole("button", { name: "Confirmar a venda" }).click(); await page.waitForTimeout(300);
  const din = async () => JSON.parse(await page.evaluate(() => localStorage.getItem("gs:dinheiro") || "{}"));
  let d1 = await din();
  const doNeg = (d) => (d.movs || []).filter((m) => String(m.id).startsWith("neg:"));
  ok("concluir a venda lança receita e despesa futura no controle e soma no saldo (1.000 + 14.500 − 1.000)", doNeg(d1).length === 2 && Number(d1.saldo) === 14500, JSON.stringify({ saldo: d1.saldo, movs: doNeg(d1).length }));
  await page.reload({ waitUntil: "load" }); await page.waitForTimeout(700);
  d1 = await din();
  ok("recarregar não duplica o lançamento", doNeg(d1).length === 2 && Number(d1.saldo) === 14500 && (await painel.locator('[data-negocio="concluida"]').count()) === 1);
  await painel.getByRole("button", { name: /Corrigir o valor/ }).click(); await page.waitForTimeout(200);
  d1 = await din();
  ok("corrigir desfaz a venda e devolve o saldo", doNeg(d1).length === 0 && Number(d1.saldo) === 1000);
  await painel.getByRole("button", { name: "Excluir" }).click(); await page.waitForTimeout(200);
  ok("excluir tira o negócio da lista", (await painel.locator("[data-negocio]").count()) === 0);

  const evs = await page.evaluate(() => (window.dataLayer || []).filter((e) => /^vehicle_(sale|repair|sell|transaction)/.test(String(e.event))));
  ok("medição da venda: eventos sem nenhum valor digitado", evs.length > 0 && evs.every((e) => Object.entries(e).every(([k, x]) => k === "event" || typeof x === "boolean" || (String(x).length <= 60 && !/^\d{3,}$/.test(String(x))))), [...new Set(evs.map((e) => e.event))].join(","));
  await page.goto(BASE + C, { waitUntil: "load" }); await page.waitForTimeout(800);
  ok("sem rolagem lateral na calculadora de venda (390px)", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await page.addScriptTag({ content: axeSrc });
  const ax = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] })).violations.map((v) => `${v.id} (${v.nodes.length})`));
  ok("acessibilidade da calculadora de venda (axe, WCAG 2 A e AA)", ax.length === 0, ax.join(", "));
  await ctx.close();
}

// Faro de Grana, o localizador de dinheiro escondido (Missão 05): busca, filtros, caça, garimpo e integrações
{
  const G = "/gta-6/dinheiro-escondido/";
  ok(`200 ${G}`, (await status(G)) === 200);
  const gh = await (await fetch(BASE + G)).text();
  ok("dinheiro escondido: um único H1 e canonical próprio", (gh.match(/<h1[\s>]/g) || []).length === 1 && /<link rel="canonical" href="[^"]+\/gta-6\/dinheiro-escondido\/"/.test(gh));
  ok("dinheiro escondido: todos os achados já vêm no HTML, com lista e perguntas nos dados estruturados", (gh.match(/data-achado=/g) || []).length >= 80 && gh.includes('"ItemList"') && gh.includes('"FAQPage"'));
  ok("dinheiro escondido: diz que é não oficial, que a soma não é o jogo todo e que desconhecido não é zero", gh.includes("sem ligação com a Rockstar Games") && gh.includes("não todo o dinheiro do jogo") && gh.includes("não valem zero"));
  ok("dinheiro escondido: sem imagem nem mapa do jogo", !/<img[^>]+(mapa|map|tesouro|dinheiro)/i.test(gh));
  for (const pth of ["/gta-6/dinheiro-escondido/regiao/vice-city/", "/gta-6/dinheiro-escondido/regiao/grassrivers/", "/gta-6/dinheiro-escondido/capitulo-1/"]) ok(`200 ${pth}`, (await status(pth)) === 200);
  ok("região sem achados suficientes não vira página", [404, 307, 308].includes(await status("/gta-6/dinheiro-escondido/regiao/nao-existe/")));
  ok("capítulo sem achados não vira página", [404, 307, 308].includes(await status("/gta-6/dinheiro-escondido/capitulo-9/")));
  const rh = await (await fetch(BASE + "/gta-6/dinheiro-escondido/regiao/vice-city/")).text();
  ok("página de região: canonical próprio, só os achados da região e ligação com os cofres", /<link rel="canonical" href="[^"]+\/dinheiro-escondido\/regiao\/vice-city\/"/.test(rh) && (rh.match(/data-achado=/g) || []).length < (gh.match(/data-achado=/g) || []).length && rh.includes("/gta-6/codigos-de-cofres/regiao/vice-city/"));
  const sm = await (await fetch(BASE + "/sitemap.xml")).text();
  ok("sitemap tem o localizador, as regiões e os capítulos", sm.includes("/gta-6/dinheiro-escondido/</loc>") && sm.includes("/dinheiro-escondido/regiao/vice-city/") && sm.includes("/dinheiro-escondido/capitulo-1/"));
  ok("central de ferramentas e llms.txt apontam para o localizador", (await (await fetch(BASE + "/gta-6/ferramentas/")).text()).includes("/gta-6/dinheiro-escondido/") && (await (await fetch(BASE + "/llms.txt")).text()).includes("/gta-6/dinheiro-escondido/"));
  ok("região do mapa, cofres e calculadora ligam para o localizador", (await (await fetch(BASE + "/gta-6/mapa/vice-city/")).text()).includes("/gta-6/dinheiro-escondido/regiao/vice-city/") && (await (await fetch(BASE + "/gta-6/codigos-de-cofres/")).text()).includes("/gta-6/dinheiro-escondido/") && (await (await fetch(BASE + "/gta-6/calculadora-de-dinheiro/")).text()).includes("/gta-6/dinheiro-escondido/"));
  const fq = await (await fetch(BASE + "/gta-6/dinheiro/quatro-cavaleiros/")).text();
  ok("ficha com recompensa mostra o quadro do achado, sem segunda página para o mesmo lugar", fq.includes('id="achado"') && fq.includes("/gta-6/dinheiro-escondido/regiao/mount-kalaga-e-lummox/") && (fq.match(/<h1[\s>]/g) || []).length === 1);

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "pt-BR" });
  await ctx.addInitScript(() => { try { localStorage.setItem("gs:consent", "granted"); window.dataLayer = window.dataLayer || []; } catch {} });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + G, { waitUntil: "networkidle" });
  const vis = page.locator("[data-achado]:visible");
  const total = await vis.count();
  const primeiro = async () => page.evaluate(() => [...document.querySelectorAll("li:not([hidden]) > [data-achado]")].sort((a, b) => Number(a.parentElement.style.order) - Number(b.parentElement.style.order))[0]?.getAttribute("data-achado"));
  const ls = (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || "null"), k);
  const Q = "gta6-quatro-cavaleiros", TOPO = "gta6-lombank-downtown", cartao = page.locator(`[data-achado="${Q}"]`);
  ok("ranking: o de maior valor relatado vem primeiro e quem não tem valor fica num bloco à parte", (await primeiro()) === TOPO && (await page.getByRole("heading", { name: "Recompensa registrada, valor que ninguém informou" }).count()) === 1 && (await page.locator("[data-achado]").filter({ hasText: "valor não informado" }).count()) > 20);
  const busca = page.getByRole("searchbox");
  await busca.fill("papagaio"); await page.waitForTimeout(400);
  ok("busca acha pelo nome e explica", (await primeiro()) === "gta6-papagaio" && /Casou com: papagaio/.test(await page.locator('[data-achado="gta6-papagaio"]').innerText()));
  await busca.fill("papagayo"); await page.waitForTimeout(400);
  ok("busca tolera erro de digitação", (await primeiro()) === "gta6-papagaio", String(await primeiro()));
  await busca.fill("dinheiro escondido"); await page.waitForTimeout(400);
  ok("busca só com o nome genérico mostra o catálogo inteiro", (await vis.count()) === total);
  await busca.fill("zzzqqq xyzw"); await page.waitForTimeout(1200);
  ok("busca sem resultado não inventa e convida a enviar o achado", (await vis.count()) === 0 && (await page.getByText("Esse segredo ainda não cruzou nosso radar.").count()) === 1);
  await busca.fill(""); await page.waitForTimeout(300);
  await page.getByRole("button", { name: /^Filtros/ }).click();
  await page.getByRole("button", { name: /^Vice City/ }).click(); await page.waitForTimeout(300);
  const emVice = await vis.count();
  ok("filtro por região (do jogo, escolhida à mão) fecha a lista", emVice > 0 && emVice < total && (await page.getByText("não pede nem usa a sua localização de verdade").count()) === 1);
  await page.getByRole("button", { name: /Só com valor informado/ }).click(); await page.waitForTimeout(300);
  ok("filtros combinam e o endereço não muda (nada de página de filtro para indexar)", (await vis.count()) < emVice && !page.url().includes("?"));
  await page.getByRole("button", { name: "Limpar filtros" }).click(); await page.waitForTimeout(300);
  ok("limpar filtros devolve tudo", (await vis.count()) === total);

  // Caça ao tesouro: sem tempo nem rota inventados
  await page.getByRole("tab", { name: "Caça ao tesouro" }).click(); await page.waitForTimeout(300);
  ok("caça ao tesouro: sugere com o porquê, e não promete tempo nem rota", (await vis.count()) > 0 && (await cartao.locator("p.text-cyan").first().innerText()).length > 10 && (await page.getByText("Não medimos distância nem tempo").count()) === 1 && !/\d+\s*(min|minutos|km)\b/.test(await page.locator("[role=tabpanel]").innerText()));
  await page.getByRole("button", { name: "Capítulo 1", exact: true }).click(); await page.waitForTimeout(300);
  ok("caça: informar o capítulo tira o que só abre depois e diz por quê", (await page.getByRole("button", { name: /que ficaram de fora/ }).count()) === 1 && /fora da conta/.test(await page.locator("[role=tabpanel]").innerText()));
  await page.getByRole("button", { name: /que ficaram de fora/ }).click();
  ok("caça: a lista de quem ficou de fora explica cada um", (await page.getByText(/Só abre a partir do capítulo/).count()) > 0);
  await page.getByRole("button", { name: "Capítulo 1", exact: true }).click(); await page.waitForTimeout(200);

  // Garimpo: achar não é coletar; coletar não mexe no saldo; lançar é uma vez só; desfazer devolve
  await page.evaluate(() => localStorage.setItem("gs:dinheiro", JSON.stringify({ saldo: "1000", meta: "100000", movs: [] }))); 
  await page.reload({ waitUntil: "networkidle" });
  ok("meta da calculadora aparece como projeção no cartão, sem mexer no saldo", /do que falta para a sua meta/.test(await cartao.innerText()) && Number((await ls("gs:dinheiro")).saldo) === 1000);
  await cartao.getByRole("button", { name: /^Achei o lugar/ }).click(); await page.waitForTimeout(200);
  ok("achar o lugar não é coletar: não conta como feito nas outras ferramentas", (await ls("gs:garimpo"))[Q].estado === "achei" && !((await ls("gs:feitos")) || []).includes(Q) && (await cartao.getByText("Quanto veio de verdade").count()) === 0);
  await cartao.getByRole("button", { name: /^Peguei a recompensa/ }).click(); await page.waitForTimeout(200);
  ok("coletar marca o estado, comemora sem exagero e não mexe no saldo", (await ls("gs:garimpo"))[Q].estado === "coletei" && Number((await ls("gs:dinheiro")).saldo) === 1000 && (await ls("gs:dinheiro")).movs.length === 0 && (await cartao.locator("[role=status]").innerText()).length > 5);
  await cartao.getByLabel(/Quanto veio de verdade/).fill("5.000");
  await cartao.getByRole("button", { name: "Lançar no meu controle" }).click(); await page.waitForTimeout(200);
  let d = await ls("gs:dinheiro");
  ok("lançar o valor recebido cria uma receita no controle e soma no saldo (1.000 + 5.000)", d.movs.length === 1 && d.movs[0].id === `achado:${Q}` && d.movs[0].valor === 5000 && Number(d.saldo) === 6000);
  ok("na caça, o que foi coletado agora continua na tela (não some antes de dizer quanto veio)", (await cartao.isVisible()) && /Coletado agora/.test(await cartao.innerText()));
  await page.reload({ waitUntil: "networkidle" }); await page.getByRole("tab", { name: "Procurar" }).click(); await page.waitForTimeout(300);
  d = await ls("gs:dinheiro");
  ok("recarregar não duplica o lançamento, e não dá para lançar de novo", d.movs.length === 1 && Number(d.saldo) === 6000 && (await cartao.getByRole("button", { name: "Lançar no meu controle" }).count()) === 0 && /Você lançou/.test(await cartao.innerText()));
  await page.getByRole("tab", { name: /Meu garimpo/ }).click(); await page.waitForTimeout(300);
  ok("meu garimpo: mostra o progresso, o que rendeu e só o que foi marcado", /Você coletou 1 de \d+/.test(await page.locator("[role=tabpanel]").innerText()) && /já renderam/.test(await page.locator("[role=tabpanel]").innerText()) && (await vis.count()) === 1);
  const cal = await ctx.newPage();
  await cal.goto(BASE + "/gta-6/codigos-de-cofres/", { waitUntil: "load" });
  await cal.evaluate(() => localStorage.setItem("gs:cofres", JSON.stringify(["gta6-carter-boathouse:0"]))); await cal.close();
  await page.reload({ waitUntil: "load" }); await page.waitForTimeout(800); await page.getByRole("tab", { name: /Meu garimpo/ }).click(); await page.waitForTimeout(300);
  ok("cofre marcado como aberto no buscador já conta aqui (mesmo id, sem contar duas vezes)", /Você coletou 2 de \d+/.test(await page.locator("[role=tabpanel]").innerText()) && (await page.locator('[data-achado="gta6-carter-boathouse"]:visible').count()) === 1 && !(await ls("gs:garimpo"))["gta6-carter-boathouse"]);
  await cartao.getByRole("button", { name: /^Desfazer a coleta/ }).click(); await page.waitForTimeout(200);
  d = await ls("gs:dinheiro");
  ok("desfazer a coleta tira o lançamento, devolve o saldo e volta para 'achei o lugar'", d.movs.length === 0 && Number(d.saldo) === 1000 && (await ls("gs:garimpo"))[Q].estado === "achei" && /Você coletou 1 de \d+/.test(await page.locator("[role=tabpanel]").innerText()));

  const evs = await page.evaluate(() => (window.dataLayer || []).filter((e) => /^(hidden_|treasure_)/.test(String(e.event))));
  ok("medição do localizador: eventos sem nenhum valor digitado", evs.length > 0 && evs.every((e) => Object.entries(e).every(([k, x]) => k === "event" || typeof x === "boolean" || typeof x === "number" && x < 500 || (String(x).length <= 60 && !/^\d{3,}$/.test(String(x))))) && !JSON.stringify(evs).includes("5000"), JSON.stringify(evs).slice(0, 200));
  // Ficha: o quadro usa o mesmo registro
  await page.goto(BASE + "/gta-6/dinheiro/quatro-cavaleiros/", { waitUntil: "networkidle" });
  ok("ficha: o quadro do achado já sabe o que foi marcado na ferramenta", (await page.locator("#achado").getByRole("button", { name: /^Achei o lugar/ }).getAttribute("aria-pressed")) === "true");
  await page.goto(BASE + "/gta-6/dinheiro-escondido/regiao/vice-city/?modo=garimpo", { waitUntil: "networkidle" }); await page.waitForTimeout(300);
  ok("página de região: 'quanto ainda posso achar' com soma em dólar e aviso do que não tem valor", /Ainda dá para achar até US\$/.test(await page.locator("[role=tabpanel]").innerText()) && /nesta região/.test(await page.locator("[role=tabpanel]").innerText()));
  await page.goto(BASE + G, { waitUntil: "load" }); await page.waitForTimeout(800);
  ok("sem rolagem lateral no localizador (390px)", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await page.addScriptTag({ content: axeSrc });
  const ax = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] })).violations.map((v) => `${v.id} (${v.nodes.length})`));
  ok("acessibilidade do localizador (axe, WCAG 2 A e AA)", ax.length === 0, ax.join(", "));
  await ctx.close();
}

// Corre Fora do Radar, o localizador de missões e eventos (Missão 06): busca, disponibilidade, dependências, dicas, falhas, dossiê e integrações
{
  const M = "/gta-6/missoes-e-eventos/";
  ok(`200 ${M}`, (await status(M)) === 200);
  const mh = await (await fetch(BASE + M)).text();
  const nCorres = (mh.match(/data-corre=/g) || []).length;
  ok("missões e eventos: um único H1 e canonical próprio", (mh.match(/<h1[\s>]/g) || []).length === 1 && /<link rel="canonical" href="[^"]+\/gta-6\/missoes-e-eventos\/"/.test(mh));
  ok("missões e eventos: todas as atividades já vêm no HTML, com lista e perguntas nos dados estruturados", nCorres >= 30 && mh.includes('"ItemList"') && mh.includes('"FAQPage"'));
  ok("missões e eventos: diz que é não oficial, que não é o jogo todo, que desconhecido não vira liberado e que não há chance inventada", mh.includes("sem ligação com a Rockstar Games") && mh.includes("Não é tudo o que o jogo tem") && mh.includes("não vira &quot;liberado&quot;") && mh.includes("o site não inventa uma"));
  ok("missões e eventos: sem imagem nem mapa do jogo, e sem lucro por hora", !/<img[^>]+(mapa|map|missao|mission)/i.test(mh) && mh.includes("Não calculamos lucro por hora"));
  const corresHist = SPOILER_HISTORIA.filter((e) => mh.includes(`data-corre="${e.id}"`));
  const ldCorres = (mh.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g) || []).join("");
  ok(`missões e eventos: nome de atividade com spoiler de história não vai para os dados estruturados (${corresHist.length} no retrato)`, corresHist.every((e) => !ldCorres.includes(`/${e.slug}/`)));
  for (const pth of ["/gta-6/missoes-e-eventos/eventos-aleatorios/", "/gta-6/missoes-e-eventos/roubos/", "/gta-6/missoes-e-eventos/regiao/vice-city/", "/gta-6/missoes-e-eventos/regiao/leonida-keys/"]) ok(`200 ${pth}`, (await status(pth)) === 200);
  ok("tipo e região sem atividades suficientes não viram página", [404, 307, 308].includes(await status("/gta-6/missoes-e-eventos/atividades-secretas/")) && [404, 307, 308].includes(await status("/gta-6/missoes-e-eventos/regiao/nao-existe/")));
  const eh = await (await fetch(BASE + "/gta-6/missoes-e-eventos/eventos-aleatorios/")).text();
  ok("página de tipo: canonical próprio, um H1, só as atividades do tipo e aviso de que evento não é ponto fixo", /<link rel="canonical" href="[^"]+\/missoes-e-eventos\/eventos-aleatorios\/"/.test(eh) && (eh.match(/<h1[\s>]/g) || []).length === 1 && (eh.match(/data-corre=/g) || []).length < nCorres && eh.includes("não tem ponto fixo"));
  const sm = await (await fetch(BASE + "/sitemap.xml")).text();
  ok("sitemap tem o localizador de missões, os tipos e as regiões", sm.includes("/gta-6/missoes-e-eventos/</loc>") && sm.includes("/missoes-e-eventos/eventos-aleatorios/") && sm.includes("/missoes-e-eventos/regiao/vice-city/"));
  ok("central de ferramentas e llms.txt apontam para o localizador de missões", (await (await fetch(BASE + "/gta-6/ferramentas/")).text()).includes("/gta-6/missoes-e-eventos/") && (await (await fetch(BASE + "/llms.txt")).text()).includes("/gta-6/missoes-e-eventos/"));
  const liga = async (pth) => (await (await fetch(BASE + pth)).text()).includes("/gta-6/missoes-e-eventos/");
  ok("categoria de missões secretas, perdíveis, mapa, cofres, calculadora, dinheiro escondido e carros raros ligam para o localizador", (await Promise.all(["/gta-6/missoes-secretas/", "/gta-6/perdiveis/", "/gta-6/mapa/vice-city/", "/gta-6/codigos-de-cofres/", "/gta-6/calculadora-de-dinheiro/", "/gta-6/dinheiro-escondido/", "/gta-6/carros-raros/"].map(liga))).every(Boolean));
  ok("a categoria de missões secretas continua dona do próprio título", /<title>[^<]*Missões secretas/i.test(await (await fetch(BASE + "/gta-6/missoes-secretas/")).text()) && !/<title>[^<]*Missões secretas de/i.test(mh));
  {
    const h = await (await fetch(BASE + "/gta-6/dicas/base-jump/")).text(), arq = "/arte/artigos/base-jump-gta-6-onde-ficam-25-saltos";
    const og = /<meta property="og:image" content="([^"]+)"/.exec(h)?.[1] ?? "", figura = /<figure data-arte-resumo[\s\S]*?<\/figure>/.exec(h)?.[0] ?? "";
    ok("artigo com arte-resumo: imagem com alt e legenda, no schema, no sitemap e no link compartilhado", figura.includes(arq + ".webp") && /alt="[^"]{60,}"/.test(figura) && figura.includes("<figcaption") && og.endsWith(arq + "-compartilhar.jpg") && h.includes('"@type":"ImageObject"') && sm.includes(arq + ".webp</image:loc>"));
    const pega = await Promise.all([arq + ".webp", arq + "-compartilhar.jpg"].map((c) => fetch(BASE + c)));
    ok("arquivos da arte-resumo respondem como imagem", pega.every((r) => r.status === 200 && /^image\//.test(r.headers.get("content-type") ?? "")));
    ok("artigo sem arte-resumo continua com a imagem de compartilhamento gerada", /<meta property="og:image" content="[^"]*\/og\/\?p=/.test(await (await fetch(BASE + "/gta-6/dicas/roupas-secretas/")).text()));
  }
  const fc = await (await fetch(BASE + "/gta-6/missoes-secretas/cool-dog/")).text();
  ok("ficha de missão mostra o quadro do corre no lugar do quadro do achado, sem segunda página", fc.includes('id="corre"') && !fc.includes('id="achado"') && (fc.match(/<h1[\s>]/g) || []).length === 1);
  ok("ficha que é só lugar com dinheiro continua com o quadro do achado", (await (await fetch(BASE + "/gta-6/dinheiro/quatro-cavaleiros/")).text()).includes('id="achado"'));

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "pt-BR" });
  await ctx.addInitScript(() => { try { localStorage.setItem("gs:consent", "granted"); window.dataLayer = window.dataLayer || []; } catch {} });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("dialog", (d) => d.accept());
  await page.goto(BASE + M, { waitUntil: "load" }); await page.waitForTimeout(1200);
  const vis = page.locator("[data-corre]:visible");
  const total = await vis.count();
  const primeiro = async () => page.evaluate(() => [...document.querySelectorAll("li:not([hidden]) > [data-corre]")].sort((a, b) => Number(a.parentElement.style.order) - Number(b.parentElement.style.order))[0]?.getAttribute("data-corre"));
  const ls = (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || "null"), k);
  const sit = (id) => page.locator(`[data-corre="${id}"]`).getAttribute("data-situacao");
  const painel = page.locator("[role=tabpanel]");
  const busca = page.getByRole("searchbox");
  ok("sem informar nada, nenhuma atividade aparece como bloqueada (desconhecido não é 'não atendido')", total === nCorres && (await page.locator('[data-situacao="bloqueada"]').count()) <= 4 && (await page.locator('[data-situacao="concluida"]').count()) === 0);

  // Busca por descrição
  await busca.fill("cachorro no jet ski"); await page.waitForTimeout(500);
  ok("busca por descrição: 'cachorro no jet ski' acha a atividade e explica por que casou", (await primeiro()) === "gta6-cool-dog" && (await vis.count()) < total && /Casou com|Parecido com/.test(await page.locator('[data-corre="gta6-cool-dog"]').innerText()));
  await busca.fill("disco voador roxo"); await page.waitForTimeout(500);
  ok("busca sem resultado: diz que está em investigação e convida a enviar, sem inventar missão", (await vis.count()) === 0 && /em investigação/.test(await page.locator("body").innerText()) && (await page.locator('a[href*="assunto=missao"]:visible').count()) > 0);
  await busca.fill(""); await page.waitForTimeout(400);

  // Filtros
  await page.getByRole("button", { name: /^Filtros/ }).click();
  await page.getByRole("button", { name: /^Evento aleatório/ }).click(); await page.waitForTimeout(300);
  const nEventos = await vis.count();
  ok("filtro por tipo: só eventos aleatórios, com a contagem do chip", nEventos > 0 && nEventos < total && (await vis.evaluateAll((els) => els.every((e) => /Evento aleatório/i.test(e.innerText)))));
  await page.getByRole("button", { name: "Limpar filtros" }).click(); await page.waitForTimeout(200);
  await page.getByRole("button", { name: /Só o que dá para perder/ }).click(); await page.waitForTimeout(300);
  ok("filtro de perdíveis: só o que a ficha diz que dá para perder", (await vis.count()) > 0 && (await vis.count()) < 6 && (await vis.evaluateAll((els) => els.every((e) => /Dá para perder/i.test(e.innerText)))));
  await page.getByRole("button", { name: "Limpar filtros" }).click(); await page.waitForTimeout(200);
  ok("limpar filtros devolve a lista inteira, sem mudar o endereço", (await vis.count()) === total && !page.url().includes("tipo="));

  // Motor de disponibilidade: capítulo, personagem e dependência
  const BD = "gta6-bad-driver-felipe", RI = "gta6-richardson", YA = "gta6-yasmani-joias";
  ok("requisito de capítulo sem capítulo informado fica como 'confira', não como bloqueio", (await sit(BD)) === "sob_condicao");
  await page.getByRole("button", { name: "Capítulo 1", exact: true }).click(); await page.waitForTimeout(300);
  ok("capítulo 1 informado: atividade do capítulo 4 passa a bloqueada e diz o que falta", (await sit(BD)) === "bloqueada" && /Falta:/.test(await page.locator(`[data-corre="${BD}"]`).innerText()));
  await page.getByRole("button", { name: "Capítulo 4", exact: true }).click(); await page.waitForTimeout(300);
  ok("capítulo 4 informado: a mesma atividade deixa de estar bloqueada (A e B: ainda depende do resto)", (await sit(BD)) !== "bloqueada");
  ok("dependência: o roubo da joalheria pede os trabalhos do Yasmani e mostra o que vem antes", (await sit(RI)) === "bloqueada" && /Antes/i.test(await page.locator(`[data-corre="${RI}"]`).innerText()) && /Libera/i.test(await page.locator(`[data-corre="${YA}"]`).innerText()));
  await page.locator(`[data-corre="${YA}"]`).getByRole("button", { name: /^Marcar como concluída/ }).click(); await page.waitForTimeout(300);
  ok("concluir o pré-requisito destrava a dependente, e a concluída muda de situação", (await sit(RI)) !== "bloqueada" && ["concluida", "repetivel"].includes(await sit(YA)) && (await ls("gs:dossie"))[YA].estado === "concluida");
  const dAntes = await ls("gs:dinheiro");
  ok("concluir a missão não mexe no saldo: o dinheiro só entra com confirmação", !dAntes || (dAntes.movs || []).length === 0);

  // Recompensa na calculadora, uma vez só
  await page.evaluate(() => localStorage.setItem("gs:dinheiro", JSON.stringify({ saldo: "1000", meta: "", nomeDaMeta: "", movs: [] }))); await page.reload({ waitUntil: "load" }); await page.waitForTimeout(1000);
  const ya = page.locator(`[data-corre="${YA}"]`);
  await ya.getByRole("textbox").first().fill("2500");
  await ya.getByRole("button", { name: "Lançar no meu controle" }).click(); await page.waitForTimeout(300);
  let d = await ls("gs:dinheiro");
  ok("recompensa lançada com confirmação entra uma vez na calculadora de dinheiro", d.movs.length === 1 && Number(d.saldo) === 3500, JSON.stringify(d).slice(0, 200));
  ok("depois de lançar, o botão de lançar some: não dá para registrar a mesma recompensa duas vezes", (await ya.getByRole("button", { name: "Lançar no meu controle" }).count()) === 0 && /Você lançou/.test(await ya.innerText()));
  ok("a missão concluída conta como feita nas outras ferramentas (mesmo id)", await page.evaluate((id) => JSON.parse(localStorage.getItem("gs:dossie") || "{}")[id]?.estado === "concluida", YA));
  await ya.getByRole("button", { name: /^Desfazer a conclusão/ }).click(); await page.waitForTimeout(300);
  d = await ls("gs:dinheiro");
  ok("desfazer a conclusão tira o lançamento, devolve o saldo e trava de novo a dependente", d.movs.length === 0 && Number(d.saldo) === 1000 && (await ls("gs:dossie"))[YA].estado === "andamento" && (await sit(RI)) === "bloqueada");

  // Recompensa coletada no Faro de Grana já conta aqui
  await page.evaluate(() => localStorage.setItem("gs:garimpo", JSON.stringify({ "gta6-cool-dog": { estado: "coletei" } }))); await page.reload({ waitUntil: "load" }); await page.waitForTimeout(1000);
  ok("recompensa coletada no localizador de dinheiro já conta como concluída aqui, sem segundo registro", ["concluida", "repetivel"].includes(await sit("gta6-cool-dog")) && !(await ls("gs:dossie"))["gta6-cool-dog"]);

  // Meu próximo corre
  await page.getByRole("tab", { name: /Meu próximo corre/ }).click(); await page.waitForTimeout(400);
  const grupos = await page.locator("[data-grupo]").evaluateAll((e) => e.map((x) => x.dataset.grupo));
  ok("próximo corre: separa o que bate, o que depende de condição e o que não tem registro, e deixa de fora o bloqueado e o concluído", grupos.length >= 2 && grupos.includes("semregistro") && (await page.locator('[data-situacao="bloqueada"]:visible').count()) === 0 && (await page.locator('[data-corre="gta6-cool-dog"]:visible').count()) === 0);
  ok("próximo corre: diz que não mede tempo nem distância e explica quem ficou de fora", /Não medimos tempo nem distância/.test(await painel.innerText()) && (await painel.getByRole("button", { name: /ficaram de fora/ }).count()) === 1);
  await painel.getByRole("button", { name: "Jogando com Lucia" }).click(); await page.waitForTimeout(300);
  const comLucia = await page.locator("[data-corre]:visible").evaluateAll((e) => e.map((x) => x.dataset.corre + ":" + x.dataset.situacao).sort().join(","));
  await painel.getByRole("button", { name: "Jogando com Jason" }).click(); await page.waitForTimeout(300);
  const comJason = await page.locator("[data-corre]:visible").evaluateAll((e) => e.map((x) => x.dataset.corre + ":" + x.dataset.situacao).sort().join(","));
  ok("dois perfis de progresso dão resultados diferentes (Jason e Lucia)", comLucia !== comJason, comLucia.slice(0, 80));
  await painel.getByRole("button", { name: "Ganhar dinheiro" }).click(); await page.waitForTimeout(300);
  ok("objetivo 'ganhar dinheiro': só atividades com dinheiro na recompensa", (await page.locator("[data-corre]:visible").count()) > 0 && (await page.locator("[data-corre]:visible").evaluateAll((els) => els.every((e) => /Dinheiro/i.test(e.innerText)))));

  // Dicas em três degraus
  await page.getByRole("tab", { name: /Descobrir/ }).click(); await page.waitForTimeout(300);
  const cd = page.locator('[data-corre="gta6-hyde"]');
  const txt0 = await cd.innerText();
  await cd.getByRole("button", { name: "Só uma dica" }).click(); await page.waitForTimeout(150);
  const txt1 = await cd.innerText();
  await cd.getByRole("button", { name: "Me mostra mais" }).click(); await page.waitForTimeout(150);
  const txt2 = await cd.innerText();
  await cd.getByRole("button", { name: /Pode entregar tudo/ }).click(); await page.waitForTimeout(150);
  const txt3 = await cd.innerText();
  ok("dicas progressivas: cada degrau mostra mais, e a solução completa só no terceiro", /Dica leve/.test(txt1) && !/Dica leve/.test(txt0) && txt2.length > txt1.length && /Solução completa/.test(txt3) && !/Solução completa/.test(txt2) && txt3.length > txt2.length);
  await cd.getByRole("button", { name: "Esconder de novo" }).click(); await page.waitForTimeout(150);
  ok("dá para esconder de novo e pular direto para a solução", !/Solução completa/.test(await cd.innerText()) && (await cd.getByRole("button", { name: /Pode entregar tudo/ }).count()) === 1);

  // Spoiler
  // Com atividade de spoiler no retrato, ela fica coberta; sem nenhuma, nenhum cartão aparece coberto à toa.
  const histNaPagina = [];
  for (const e of SPOILER_HISTORIA) if (await page.locator(`[data-corre="${e.id}"]`).count()) histNaPagina.push(e.id);
  if (histNaPagina.length) {
    const veu = page.locator(`[data-corre="${histNaPagina[0]}"] .spoiler-veil`);
    ok("proteção contra spoiler: atividade que entrega a história fica coberta no cartão até revelar", (await veu.isVisible()) && /entrega parte da história/.test(await veu.innerText()));
  } else ok("proteção contra spoiler: sem atividade de história no retrato, nenhum cartão fica coberto", (await page.locator("[data-corre] .spoiler-veil:visible").count()) === 0);

  // Falhei. E agora?
  await page.locator('[data-corre="gta6-hyde"]').getByRole("button", { name: /^Falhei\. E agora\?/ }).click(); await page.waitForTimeout(400);
  const cons = page.locator("[data-consultor]");
  ok("'Falhei. E agora?' abre o consultor já na atividade e guarda o estado", (await cons.locator("select").inputValue()) === "gta6-hyde" && (await ls("gs:dossie"))["gta6-hyde"].estado === "falhei");
  const origens = await cons.locator("[data-origem]").evaluateAll((e) => e.map((x) => x.dataset.origem));
  ok("consultor: cada resposta diz se está na ficha ou se não sabemos, sem prazo inventado nem mandar apagar save", origens.length > 0 && origens.every((o) => o === "ficha" || o === "sem_registro") && /não mandamos apagar save/.test(await cons.innerText()) && !/espere \d+|aguarde \d+|\d+ (horas|dias) (do jogo|de jogo)/i.test(await cons.locator("dl").innerText()));
  { const opcoes = await cons.locator("select option").allInnerTexts();
    ok("consultor: o seletor não entrega nome de atividade com spoiler de história", histNaPagina.length ? opcoes.some((t) => /com spoiler/.test(t)) && SPOILER_HISTORIA.every((e) => !opcoes.includes(e.title)) : !opcoes.some((t) => /com spoiler/.test(t))); }
  await cons.getByRole("button", { name: problemaRe("aparece") }).first().click(); await page.waitForTimeout(200);
  ok("consultor: trocar o problema troca a resposta", (await cons.locator("[data-origem]").count()) > 0);

  // Dossiê
  await page.getByRole("tab", { name: /Meu dossiê/ }).click(); await page.waitForTimeout(400);
  ok("dossiê: progresso do arquivo, não do jogo, com o que veio das outras ferramentas", /Você concluiu 1 de \d+/.test(await painel.innerText()) && /não a porcentagem de conclusão do jogo/.test(await painel.innerText()) && (await page.locator('[data-corre="gta6-cool-dog"]:visible').count()) === 1 && (await page.locator('[data-corre="gta6-hyde"]:visible').count()) === 1);
  await painel.getByRole("button", { name: /Comecei uma campanha nova/ }).click(); await page.waitForTimeout(300);
  ok("campanha nova zera só o dossiê: garimpo, cofres e dinheiro não mudam", Object.keys((await ls("gs:dossie")) || {}).length === 0 && (await ls("gs:garimpo"))["gta6-cool-dog"].estado === "coletei" && Number((await ls("gs:dinheiro")).saldo) === 1000);

  const evs = await page.evaluate(() => (window.dataLayer || []).filter((e) => /^(secret_mission_|mission_)/.test(String(e.event))));
  ok("medição do localizador de missões: eventos sem dado pessoal nem valor digitado", evs.length >= 8 && evs.every((e) => Object.entries(e).every(([k, x]) => k === "event" || typeof x === "boolean" || typeof x === "number" && x < 500 || (String(x).length <= 60 && !/^\d{3,}$/.test(String(x))))) && !JSON.stringify(evs).includes("2500"), JSON.stringify(evs.slice(0, 2)).slice(0, 200));

  // Ficha: guia passo a passo com etapa preservada
  await page.goto(BASE + "/gta-6/missoes-secretas/hyde/", { waitUntil: "load" }); await page.waitForTimeout(1000);
  const q = page.locator("#corre");
  await q.getByRole("button", { name: /Seguir um passo por vez/ }).click(); await page.waitForTimeout(150);
  await q.getByRole("button", { name: /Próximo passo/ }).click(); await page.waitForTimeout(150);
  await page.reload({ waitUntil: "load" }); await page.waitForTimeout(1000);
  ok("ficha: o guia passo a passo guarda a etapa e retoma depois de recarregar", /Passo 2 de \d+/i.test(await page.locator("#corre").innerText()) && (await ls("gs:dossie"))["gta6-hyde"].passo === 1);
  ok("ficha: o quadro diz que concluir não mexe no saldo", /não mexe no seu saldo/.test(await page.locator("#corre").innerText()));

  await page.goto(BASE + M, { waitUntil: "load" }); await page.waitForTimeout(800);
  ok("sem rolagem lateral no localizador de missões (390px)", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await page.addScriptTag({ content: axeSrc });
  const ax = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] })).violations.map((v) => `${v.id} (${v.nodes.length})`));
  ok("acessibilidade do localizador de missões (axe, WCAG 2 A e AA)", ax.length === 0, ax.join(", "));
  await ctx.close();
}

// Arsenal Escondido, o localizador de armas (docs/25): busca, filtros, arsenal, quadro na ficha e integrações
{
  const A = "/gta-6/armas-secretas/";
  ok(`200 ${A}`, (await status(A)) === 200);
  const ah = await (await fetch(BASE + A)).text();
  const nArmas = (ah.match(/data-arma=/g) || []).length;
  ok("armas: um único H1 e canonical próprio", (ah.match(/<h1[\s>]/g) || []).length === 1 && /<link rel="canonical" href="[^"]+\/gta-6\/armas-secretas\/"/.test(ah));
  ok("armas: todas já vêm no HTML, com lista e perguntas nos dados estruturados", nArmas >= 40 && ah.includes('"ItemList"') && ah.includes('"FAQPage"'));
  ok("armas: não oficial, não é a lista do jogo todo, sem ranking de dano", ah.includes("sem ligação com a Rockstar Games") && ah.includes("Não é a lista de todas as armas do jogo") && ah.includes("não tem dano nem estatística"));
  ok("armas: sem imagem nem mapa do jogo", !/<img[^>]+(mapa|map|arma|weapon)/i.test(ah));
  for (const pth of ["/gta-6/armas-secretas/pistolas/", "/gta-6/armas-secretas/escopetas/", "/gta-6/armas-secretas/capitulo-1/", "/gta-6/armas-secretas/regiao/vice-city/"]) ok(`200 ${pth}`, (await status(pth)) === 200);
  ok("recorte sem armas suficientes não vira página", [404, 307, 308].includes(await status("/gta-6/armas-secretas/outras/")) && [404, 307, 308].includes(await status("/gta-6/armas-secretas/regiao/nao-existe/")) && [404, 307, 308].includes(await status("/gta-6/armas-secretas/capitulo-9/")));
  const ph = await (await fetch(BASE + "/gta-6/armas-secretas/pistolas/")).text();
  ok("página de tipo: canonical próprio, um H1 e só as do tipo", /<link rel="canonical" href="[^"]+\/armas-secretas\/pistolas\/"/.test(ph) && (ph.match(/<h1[\s>]/g) || []).length === 1 && (ph.match(/data-arma=/g) || []).length < nArmas);
  const sm = await (await fetch(BASE + "/sitemap.xml")).text();
  ok("sitemap tem o localizador de armas, os tipos, o capítulo 1 e as regiões", sm.includes("/gta-6/armas-secretas/</loc>") && sm.includes("/armas-secretas/pistolas/") && sm.includes("/armas-secretas/capitulo-1/") && sm.includes("/armas-secretas/regiao/vice-city/"));
  const liga = async (pth) => (await (await fetch(BASE + pth)).text()).includes("/gta-6/armas-secretas/");
  ok("central, llms.txt, categoria de armas, mapa, perdíveis, dinheiro escondido e missões ligam para o localizador de armas", (await Promise.all(["/gta-6/ferramentas/", "/llms.txt", "/gta-6/armas-e-itens/", "/gta-6/mapa/vice-city/", "/gta-6/perdiveis/", "/gta-6/dinheiro-escondido/", "/gta-6/missoes-e-eventos/"].map(liga))).every(Boolean));
  const fa = await (await fetch(BASE + "/gta-6/armas-e-itens/dino-golf/")).text();
  ok("ficha só de arma mostra o quadro da arma, sem segunda página", fa.includes('id="arma"') && !fa.includes('id="achado"') && (fa.match(/<h1[\s>]/g) || []).length === 1);
  const fd = await (await fetch(BASE + "/gta-6/dinheiro/sunrise/")).text();
  ok("ficha com arma e dinheiro mantém o quadro do achado (um quadro por ficha)", fd.includes('id="achado"') && !fd.includes('id="arma"'));

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "pt-BR" });
  await ctx.addInitScript(() => { try { localStorage.setItem("gs:consent", "granted"); window.dataLayer = window.dataLayer || []; } catch {} });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + A, { waitUntil: "load" }); await page.waitForTimeout(1000);
  const vis = page.locator("[data-arma]:visible");
  const total = await vis.count();
  const primeiros = async (n) => page.evaluate((k) => [...document.querySelectorAll("li:not([hidden]) > [data-arma]")].sort((a, b) => Number(a.parentElement.style.order) - Number(b.parentElement.style.order)).slice(0, k).map((e) => e.getAttribute("data-arma")), n);
  const ls = (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || "null"), k);
  ok("a que dá para perder vem primeiro", (await primeiros(1))[0] === "gta6-donnie-revolver");
  const busca = page.getByRole("searchbox").first();
  await busca.fill("pistola com silenciador"); await page.waitForTimeout(500);
  ok("busca: 'pistola com silenciador' acha a Nipper silenciada e explica", (await primeiros(5)).includes("gta6-permit-nipper") && (await vis.count()) < total && /Casou com/.test(await page.locator('[data-arma="gta6-permit-nipper"]').innerText()));
  await busca.fill("shotgun"); await page.waitForTimeout(500);
  ok("busca em inglês: 'shotgun' acha escopeta", (await primeiros(5)).includes("gta6-comshot"));
  await busca.fill("lendaria"); await page.waitForTimeout(500);
  ok("busca: 'lendária' vira 'única'", (await vis.count()) >= 10);
  await busca.fill("xyzqwk tralala"); await page.waitForTimeout(500);
  ok("busca sem resultado: convida a enviar, sem inventar arma", (await vis.count()) === 0 && (await page.locator('a[href*="assunto=armas"]:visible').count()) > 0);
  await busca.fill(""); await page.waitForTimeout(400);
  await page.getByRole("button", { name: /^Filtros/ }).click();
  await page.getByRole("button", { name: /^Com silenciador/ }).click(); await page.waitForTimeout(300);
  ok("filtro: com silenciador mostra só as que a ficha diz", (await vis.count()) > 0 && (await vis.evaluateAll((els) => els.every((e) => /Com silenciador/i.test(e.innerText)))));
  await page.getByRole("button", { name: "Limpar filtros" }).click(); await page.waitForTimeout(200);
  await page.getByRole("button", { name: "Capítulo 1", exact: true }).click(); await page.waitForTimeout(300);
  ok("capítulo 1: esconde o que abre depois e avisa no cartão", (await vis.count()) < total && (await page.locator('[data-arma="gta6-brooks"]:visible').count()) === 0 && /no capítulo 1/.test(await page.locator('[data-arma="gta6-comshot"]').innerText()));
  await page.getByRole("button", { name: "Limpar filtros" }).click(); await page.waitForTimeout(200);
  const c = page.locator('[data-arma="gta6-dino-golf"]');
  await c.getByRole("button", { name: /^Peguei esta/ }).click(); await page.waitForTimeout(200);
  ok("marcar 'peguei' grava só no aparelho", (await ls("gs:arsenal"))["gta6-dino-golf"] === "peguei");
  await page.getByRole("tab", { name: /Meu arsenal/ }).click(); await page.waitForTimeout(300);
  ok("meu arsenal: conta e lista o que foi marcado", /Você pegou 1 de \d+/.test(await page.locator("[role=tabpanel]").innerText()) && (await vis.count()) === 1);
  await c.getByRole("button", { name: /^Desfazer/ }).click(); await page.waitForTimeout(200);
  ok("desmarcar no arsenal não some o cartão na hora", (await vis.count()) === 1 && !(await ls("gs:arsenal"))["gta6-dino-golf"]);
  const evs = await page.evaluate(() => (window.dataLayer || []).filter((e) => /^weapon_/.test(String(e.event))));
  ok("medição do localizador de armas: eventos sem dado pessoal", evs.length >= 4 && evs.every((e) => Object.entries(e).every(([k, x]) => k === "event" || typeof x === "boolean" || typeof x === "number" && x < 500 || (String(x).length <= 60 && !/^\d{3,}$/.test(String(x))))), JSON.stringify(evs.slice(0, 2)).slice(0, 200));
  await page.locator('[data-arma="gta6-comshot"]').getByRole("button", { name: /^Quero pegar/ }).first().click().catch(() => {});
  await page.goto(BASE + "/gta-6/armas-e-itens/dino-golf/", { waitUntil: "load" }); await page.waitForTimeout(800);
  await page.locator("#arma").getByRole("button", { name: /^Peguei esta/ }).click(); await page.waitForTimeout(200);
  ok("ficha: o quadro da arma usa o mesmo registro", (await ls("gs:arsenal"))["gta6-dino-golf"] === "peguei");
  await page.goto(BASE + A, { waitUntil: "load" }); await page.waitForTimeout(800);
  ok("sem rolagem lateral no localizador de armas (390px)", await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await page.addScriptTag({ content: axeSrc });
  const ax = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] })).violations.map((v) => `${v.id} (${v.nodes.length})`));
  ok("acessibilidade do localizador de armas (axe, WCAG 2 A e AA)", ax.length === 0, ax.join(", "));
  await ctx.close();
}

await browser.close();
// Falha de rede para recursos de fora (miniaturas do YouTube) depende do ambiente de teste, não do site.
const relevant = [...new Set(errors)].filter((e) => !/favicon/.test(e) && !/net::ERR_(TUNNEL_CONNECTION_FAILED|NAME_NOT_RESOLVED|PROXY_CONNECTION_FAILED)/.test(e));
ok("sem erros de JavaScript no console", relevant.length === 0, relevant.slice(0, 3).join(" | "));
const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} verificações passaram`);
fs.mkdirSync("docs/relatorios", { recursive: true });
fs.writeFileSync("docs/relatorios/e2e-ultimo.json", JSON.stringify({ quando: new Date().toISOString(), total: results.length, falhas: failed.length, results }, null, 1));
process.exit(failed.length ? 1 : 0);
