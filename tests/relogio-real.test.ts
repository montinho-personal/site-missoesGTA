import { describe, expect, test } from "vitest";
import relogios from "../content/vida-real/relogios.json";
import { buscarCarros, carrosDaFicha, faqDoCarroReal, linkDaLista, montarRelogios, paraBusca, realDe, reaisDaPagina, realDoCartao, type ModeloBruto } from "@/lib/carro-real";
const R = montarRelogios(relogios.modelos as ModeloBruto[]);
const ficha = (reward: string, kind = "descoberta") => ({ kind, title: "Uma casa", reward, body_md: "" });
const ids = (reward: string) => carrosDaFicha(ficha(reward), R).principais.map((c) => c.id);
const por = (id: string) => R.find((c) => c.id === id)!;
describe("relógio real", () => {
  test("todo relógio tem fonte com link e nunca aparece como certo quando as fontes discordam", () => {
    for (const c of R) { expect(c.leituras.length, c.id).toBeGreaterThan(0); for (const l of c.leituras) for (const f of l.fontes) expect(f.url).toMatch(/^https:/); if (c.leituras.length > 1) expect(c.estado, c.id).toBe("verificando"); }
    expect(por("relogio-octane-kaleidoscope").estado).toBe("conferido"); expect(por("relogio-octane-elite").estado).toBe("verificando");
  });
  test("acha a versão certa nos textos do app, com aspas e parênteses", () => {
    expect(ids("Relógio Crowex Octane 'Midas' e o cofre")).toEqual(["relogio-octane-midas"]);
    expect(ids("relógio B&G Ark Royal Ashore Chrono")).toEqual(["relogio-ark-royal-chrono"]);
    expect(ids("Relógio Novak Laurent Haute Grandeur (Platinum)")).toEqual(["relogio-haute-grandeur"]);
    expect(ids('relógio Crowex Ambassador "Breakfast"')).toEqual(["relogio-ambassador-breakfast"]);
  });
  test("a joalheria Covgari não vira relógio", () => expect(ids("Joias da Covgari")).toEqual([]));
  test("cartão, pergunta e destino", () => {
    expect(realDoCartao(ficha("Relógio Novak Laurent Argonaut"), R)).toBe("Patek Philippe Nautilus ou Patek Philippe Aquanaut (em verificação)");
    expect(faqDoCarroReal([por("relogio-argonaut")], true)[0].q).toContain("relógio"); expect(linkDaLista("gta-6", por("relogio-argonaut"), "relogio")).toBe("/gta-6/armas-e-itens/relogios-de-luxo/");
    expect(realDe(por("relogio-takio"))).toBe("Casio");
  });
  test("busca: pela marca de verdade; a palavra relógio sozinha fica como estava", () => {
    const B = R.map((c) => paraBusca(c, []));
    expect(buscarCarros(B, "rolex").length).toBeGreaterThan(5); expect(buscarCarros(B, "relógio patek philippe")[0].real).toContain("Patek"); expect(buscarCarros(B, "relógio")).toEqual([]);
  });
  test("na página, relógio vem depois do carro e só é citado em página de armas e itens", () => {
    const e = { kind: "descoberta", title: "Casa", reward: "Dinheiro", body_md: "Há um Argonaut no cofre." };
    expect(reaisDaPagina(e, [], [], true, R).citados.length).toBe(1); expect(reaisDaPagina(e, [], [], false, R).citados.length).toBe(0);
  });
});
