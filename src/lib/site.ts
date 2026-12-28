// Fonte única de identidade do site. Domínio definido pelo fundador:
// missoessecretasgta.com.br. Nome exibido: Missões Secretas GTA 6, o mesmo do aplicativo.
export const DOMAIN = "missoessecretasgta.com.br";
const defaultUrl = process.env.NODE_ENV === "production" ? `https://${DOMAIN}` : "http://localhost:3000";

export const site = {
  name: "Missões Secretas GTA 6",
  wordmark: ["MISSÕES SECRETAS", "GTA 6"] as const,
  tagline: "A paixão de descobrir aquilo que o jogo não te conta.",
  description:
    "Portal independente de fãs sobre os segredos de GTA 6: missões secretas, lugares escondidos, easter eggs, mistérios e recompensas, com fontes e status de verificação em cada descoberta.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || defaultUrl).replace(/\/$/, ""),
  locale: "pt-BR",
  indexable: process.env.SITE_INDEXABLE === "true",
  contactEmail: null as string | null, // definir antes do lançamento
  independence:
    "Este é um portal independente, criado por fãs. Não é afiliado, patrocinado nem endossado pela Rockstar Games ou pela Take-Two Interactive. Grand Theft Auto e GTA são marcas de seus respectivos titulares, citadas aqui apenas para identificar o jogo sobre o qual escrevemos.",
};

/** Canal do YouTube do Montinho. O link de inscrição abre o pedido de inscrição do próprio YouTube. */
export const canal = {
  nome: "Missões Secretas GTA",
  url: "https://www.youtube.com/@missoessecretasgta",
  inscrever: "https://www.youtube.com/@missoessecretasgta?sub_confirmation=1",
};

/** Perfil do Instagram do Montinho (pedido de 11/12/2026). */
export const instagram = {
  usuario: "@missoessecretasgta",
  url: "https://www.instagram.com/missoessecretasgta/",
};

/** Grupo de WhatsApp da comunidade (pedido do Montinho em 28/12/2026). Se o convite for redefinido no WhatsApp, troque só aqui. */
export const grupo = {
  nome: "Missões Secretas GTA 6",
  url: "https://chat.whatsapp.com/FrR3ToRUaebLZqeauZSBTe",
  pagina: "/grupo/",
};

export const abs = (path: string) => `${site.url}${path.startsWith("/") ? path : `/${path}`}`;

// Navegação principal: poucos itens, rótulos de jogador.
export const mainNav = [
  { href: "/gta-6/segredos/", label: "Todos os segredos" },
  { href: "/gta-6/missoes-secretas/", label: "Missões secretas" },
  { href: "/gta-6/dinheiro/", label: "Dinheiro" },
  { href: "/gta-6/veiculos/", label: "Carros" },
  { href: "/gta-6/dicas/", label: "Dicas" },
  { href: "/gta-6/ferramentas/", label: "Ferramentas" },
  { href: "/radar/", label: "Radar" },
];
