import { describe, expect, it } from "vitest";
import { novasDaSemana, seloDoPremio, ultimasDoApp } from "@/lib/novidades";

const f = (id: string, app_ref: string | null, published_at: string | null, verification_status = "confirmado") => ({ id, app_ref, published_at, verification_status });

describe("novidades do app na home", () => {
  const fichas = [
    f("a", "a", "2026-12-08T12:00:00Z"), f("b", "b", "2026-12-10T12:00:00Z"), f("c", "c", "2026-12-10T12:00:00Z"),
    f("site", null, "2026-12-11T12:00:00Z"), f("falsa", "falsa", "2026-12-11T12:00:00Z", "desmentido"),
    f("velha", "velha", "2026-11-25T12:00:00Z"), f("b-artigo", "b", "2026-12-09T12:00:00Z"),
  ];
  it("põe as mais novas primeiro, sem as do site, sem as desmentidas e uma por ficha do app", () => {
    expect(ultimasDoApp(fichas).map((x) => x.id)).toEqual(["b", "c", "a", "velha"]);
    expect(ultimasDoApp(fichas, 2).map((x) => x.id)).toEqual(["b", "c"]);
  });
  it("conta as que entraram nos 7 dias até a mais nova", () => {
    expect(novasDaSemana(fichas)).toBe(3);
    expect(novasDaSemana([])).toBe(0);
  });
});

describe("selo do prêmio no cartão", () => {
  it("diz o tipo e o valor que a ficha tem, sem inventar", () => {
    expect(seloDoPremio({ reward_type: "veiculo", reward_value: 8500 })).toBe("Veículo · US$ 8.500");
    expect(seloDoPremio({ reward_type: "arma", reward_value: null })).toBe("Prêmio: arma");
    expect(seloDoPremio({ reward_type: "dinheiro", reward_value: 1000 })).toBe("US$ 1.000");
    expect(seloDoPremio({ reward_type: "dinheiro", reward_value: 0 })).toBe("Prêmio: dinheiro");
    expect(seloDoPremio({ reward_type: "cena" })).toBeNull();
    expect(seloDoPremio({ reward_type: null })).toBeNull();
  });
});
