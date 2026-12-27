import { storyCard } from "@/app/story-card";
import { ehPreco420 } from "@/lib/preco-420";
import { saleConfig } from "@/server/mercadopago";

export const revalidate = 600;

export async function GET() {
  const sale = await saleConfig();
  return storyCard({
    hook: "O GTA 6 esconde muito.",
    title: "Agora cada segredo tem pino no mapa.",
    chips: ["Missão nova todo dia", "Marque o que já fez", ehPreco420(sale.priceLabel) ? `${sale.priceLabel}. Sim, 4,20.` : sale.priceLabel ?? ""],
    footer: "Conheça o aplicativo:",
    accent: "#a98bff",
    art: "hero",
  });
}
