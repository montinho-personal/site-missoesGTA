// Gera as artes-resumo dos artigos. Uso, na raiz do projeto: npm run artes  (ou: npm run artes -- gta6-pesca)
// Precisa do Playwright com o Chromium e do sharp. Confere texto cortado e peso antes de gravar.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { statSync } from "node:fs";
import sharp from "sharp";
import { ALTURA_COMPARTILHAR, ARTES_RESUMO, COR_PADRAO, LADO, type ArteResumo, type ItemDaArte } from "../src/lib/artes-resumo";

const { chromium } = createRequire(import.meta.url)("playwright");
const arq = (p: string) => pathToFileURL(resolve(p)).href;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/(US\$) (?=\d)|(\d) (?=(?:kg|lb|oz)\b)/g, (_m, u, n) => `${u ?? n}\u00a0`);
const BASE = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:A;font-weight:800;src:url(${arq("src/fonts/archivo-800.woff")})}
@font-face{font-family:A;font-weight:600;src:url(${arq("src/fonts/archivo-600.woff")})}
*{box-sizing:border-box;margin:0}body{font-family:A;font-weight:600;color:#fdf4ff;background:#150d2b;position:relative;overflow:hidden}
.bg{position:absolute;inset:0;background-size:cover}.v{position:absolute;inset:0}
.in{position:relative;height:100%;display:flex;flex-direction:column}
.m{font-weight:800}.m b{color:#ff5c9d}h1{font-weight:800;letter-spacing:-.02em;line-height:1.02;text-wrap:balance}.s{color:#ffc457}
.g{display:grid}.c{background:#21154af2;border:2px solid #6d4bd0;display:flex;align-items:center}.n{font-weight:800;line-height:1;flex:none}.t{font-weight:800;line-height:1.12}.d{color:#d9ccf0;line-height:1.2;text-wrap:balance}
.f{display:flex;justify-content:space-between;color:#d9ccf0}`;
const fundo = (a: ArteResumo) => `background-image:url(${arq(a.fundo)});background-position:${a.posicao ?? "center"}`;
const celulas = (itens: ItemDaArte[], detalhe: boolean) => itens.map((i) => `<div class="c"><div class="n" style="color:${i.cor ?? COR_PADRAO}">${esc(i.n)}</div><div><div class="t">${esc(i.t)}</div>${detalhe ? `<div class="d">${esc(i.d)}</div>` : ""}</div></div>`).join("");
const marca = `<div class="m">MISSÕES SECRETAS <b>GTA 6</b></div>`;

const quadrada = (a: ArteResumo) => `${BASE}
body{width:${LADO}px;height:${LADO}px}.bg{height:640px;bottom:auto}.v{background:linear-gradient(180deg,#150d2be0 0%,#150d2bb8 24%,#150d2b2e 38%,#150d2b 53%)}
.in{padding:46px 44px 34px}.m{font-size:32px}h1{font-size:88px;margin-top:26px}.s{font-size:42px;margin-top:14px}
.g{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;margin-top:auto}.c{border-radius:24px;padding:18px 22px;gap:18px;min-height:146px}.c:last-child:nth-child(odd){grid-column:1/3}
.n{font-size:68px;min-width:52px}.t{font-size:42px}.d{font-size:36px;margin-top:6px}.f{font-size:30px;margin-top:24px}</style>
<div class="bg" style="${fundo(a)}"></div><div class="v"></div><div class="in">${marca}<h1>${esc(a.titulo)}</h1><div class="s">${esc(a.sub)}</div><div class="g">${celulas(a.itens, true)}</div><div class="f"><span>missoessecretasgta.com.br</span><span>Guia não oficial de fãs</span></div></div>`;

// Vista no WhatsApp a imagem tem uns 7 cm: título, a ilustração à mostra e três dados, em letra grande.
// O miolo fica livre nas laterais: alguns aplicativos cortam a imagem em quadrado, pelo centro.
const deitada = (a: ArteResumo) => `${BASE}
body{width:${LADO}px;height:${ALTURA_COMPARTILHAR}px}.v{background:linear-gradient(180deg,#150d2bf0 0%,#150d2bc4 30%,#150d2b33 52%,#150d2b66 66%,#150d2bf5 100%)}
.in{padding:38px 48px 40px}.m{font-size:32px}h1{font-size:82px;margin-top:14px;text-shadow:0 2px 18px #150d2b}.s{font-size:40px;margin-top:12px;text-shadow:0 0 14px #150d2b,0 0 14px #150d2b}
.g{grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;margin-top:auto}.c{border-radius:22px;padding:18px 20px;gap:16px;min-height:140px}.n{font-size:${a.link.some((l) => l[0].includes("%")) ? 58 : 72}px}.t{font-size:38px}</style>
<div class="bg" style="${fundo(a)}"></div><div class="v"></div><div class="in">${marca}<h1>${esc(a.titulo)}</h1><div class="s">${esc(a.sub)}</div><div class="g">${celulas(a.link.map(([n, t, cor]) => ({ n, t, d: "", cor })), false)}</div></div>`;

async function main() {
  const so = process.argv.slice(2);
  const nav = await chromium.launch();
  const page = await nav.newPage();
  let ruim = 0;
  for (const [id, a] of Object.entries(ARTES_RESUMO).filter(([k]) => so.length === 0 || so.includes(k))) {
    for (const [html, h, saida] of [[quadrada(a), LADO, `${a.arquivo}.webp`], [deitada(a), ALTURA_COMPARTILHAR, `${a.arquivo}-compartilhar.jpg`]] as const) {
      await page.setViewportSize({ width: LADO, height: h });
      await page.goto(arq("package.json")); // origem file:, para as fontes e ilustrações carregarem
      await page.setContent(html, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const erro: string = await page.evaluate(`(() => {
        const cab = document.querySelector(".g").previousElementSibling.getBoundingClientRect().bottom, g = document.querySelector(".g").getBoundingClientRect();
        if (![...document.fonts].some((f) => f.weight === "800" && f.status === "loaded") || [...document.fonts].some((f) => f.status === "error")) return "fonte não carregou";
        if (g.top < cab + 12) return "título encosta nos quadros";
        if (document.querySelector(".in").scrollHeight > innerHeight) return "conteúdo maior que a imagem";
        for (const c of document.querySelectorAll(".c")) if (c.scrollWidth > c.clientWidth + 1) return "texto cortado: " + c.textContent;
        return "";
      })()`);
      const img = sharp(await page.screenshot());
      const destino = `public/arte/artigos/${saida}`;
      await (saida.endsWith(".webp") ? img.webp({ quality: 82 }) : img.jpeg({ quality: 84, mozjpeg: true })).toFile(destino);
      const kb = Math.round(statSync(destino).size / 1024);
      if (erro) ruim++;
      console.log(`${id} ${saida} ${kb} KB ${erro || "ok"}`);
    }
  }
  await nav.close();
  if (ruim) process.exit(1);
}
main();
