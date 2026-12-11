import { describe, expect, it } from "vitest";
import { tituloLimpo, videoDoGuiaLd } from "@/lib/videos-do-canal";

describe("Shorts do canal na página da ficha", () => {
  it("limpa a caixa alta e os emojis do título do YouTube", () => {
    expect(tituloLimpo("CARRO DO HOMEM-ARANHA DE GRAÇA NO GTA 6 🕷️ Código 092319 (Spiderweb Coquette)")).toBe("Carro do Homem-Aranha de graça no GTA 6: Código 092319 (Spiderweb Coquette)");
    expect(tituloLimpo("70 MIL DÓLARES EM JOIAS NO GTA 6 💰 Cofre secreto da cabana (Código 7304)")).toBe("70 mil dólares em joias no GTA 6: Cofre secreto da cabana (Código 7304)");
    expect(tituloLimpo("US$ 10 mil escondidos no GTA 6: os 3 códigos do posto do caranguejo")).toBe("US$ 10 mil escondidos no GTA 6: os 3 códigos do posto do caranguejo");
  });
  it("monta o VideoObject com data e duração do YouTube", () => {
    const ld = videoDoGuiaLd({ video_id: "Axy0qQu0sUI", title: "US$ 10 mil escondidos no GTA 6" }, "Resumo");
    expect(ld).toMatchObject({ "@type": "VideoObject", uploadDate: "2026-12-10T07:38:46-08:00", duration: "PT40S", url: "https://www.youtube.com/shorts/Axy0qQu0sUI" });
    expect(ld?.thumbnailUrl[0]).toContain("Axy0qQu0sUI");
  });
  it("sem data conhecida, não monta", () => {
    expect(videoDoGuiaLd({ video_id: "naoexiste00", title: "x" }, "y")).toBeNull();
  });
});
