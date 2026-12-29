import { expect, it } from "vitest";
import { escondeFlutuante } from "@/components/BotaoFlutuante";

it("botão do WhatsApp não aparece na compra, com ou sem a barra final", () => {
  for (const p of ["/app", "/app/", "/app/acesso", "/grupo", "/grupo/"]) expect(escondeFlutuante(p)).toBe(true);
  for (const p of ["/", "/gta-6/", "/aplicativos", "/gta-6/dicas/pesca"]) expect(escondeFlutuante(p)).toBe(false);
});
