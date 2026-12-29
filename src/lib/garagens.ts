// Garagens do GTA 6: os dados do quadro com filtros do artigo /gta-6/veiculos/garagens/ e a regra do botão "Em garagem" das listas.
// Fontes: KeenGamer, Critical Hits e GTABase (lista de 21 garagens, conferida em 29/12/2026).

export type ComoConsegue = "venda" | "historia" | "segredo" | "edicao";
export const COMO_CONSEGUE: { key: ComoConsegue; label: string }[] = [
  { key: "venda", label: "À venda" },
  { key: "historia", label: "Grátis da história" },
  { key: "segredo", label: "De segredo" },
  { key: "edicao", label: "Edição especial" },
];

export interface Garagem {
  id: string; nome: string; bairro: string;
  /** Slug da região do site (content/seed/regions.json). */
  regiao: string; como: ComoConsegue; vagas: number;
  /** Só as à venda: preço cheio em US$. */
  preco?: number;
  /** Como libera, numa frase curta. */
  libera: string;
  /** Ficha ou artigo com o passo a passo. */
  url?: string;
}

const REGIAO_NOME: Record<string, string> = {
  "leonida-keys": "Leonida Keys", hamlet: "Hamlet", "watson-bay-e-big-pine": "Watson Bay e Big Pine", capri: "Capri",
  "port-gellhorn-e-kelly": "Port Gellhorn e Kelly", "ambrosia-e-leonard": "Ambrosia e Leonard", "vice-city": "Vice City", "vice-beach": "Vice Beach",
};
export const nomeDaRegiao = (slug: string) => REGIAO_NOME[slug] ?? slug;

const APP = "Compra no aplicativo Vice City Real Estate, a partir do Capítulo 2.";
const venda = (id: string, nome: string, bairro: string, regiao: string, preco: number): Garagem => ({ id, nome, bairro, regiao, como: "venda", vagas: 1, preco, libera: APP });

export const GARAGENS: Garagem[] = [
  venda("mitchell-auto-center", "Mitchell Auto Center", "Port Gellhorn", "port-gellhorn-e-kelly", 5000),
  venda("persistence-road", "Persistence Road Garage", "Belville", "ambrosia-e-leonard", 9500),
  venda("7th-avenue", "7th Avenue Garage", "Salton", "vice-city", 15000),
  venda("store-n-bolt", "Store n' Bolt", "Ambrosia", "ambrosia-e-leonard", 21000),
  venda("wyatt-motors", "Wyatt Motors", "Ambrosia", "ambrosia-e-leonard", 27000),
  venda("vela-rota-drive", "Vela Rota Drive Garage", "Capri", "capri", 30000),
  venda("bonita-court", "Bonita Court Garage", "Washington Beach", "vice-beach", 42500),
  venda("atlantic-court", "Atlantic Court Garage", "Ocean Beach", "vice-beach", 50000),
  { id: "port-gellhorn-station", nome: "Port Gellhorn Station Garage", bairro: "Port Gellhorn", regiao: "port-gellhorn-e-kelly", como: "historia", vagas: 1, libera: "Termine Daily Driver, no Capítulo 2." },
  { id: "thompson-court", nome: "Thompson Court Garage", bairro: "Ocean Beach", regiao: "vice-beach", como: "historia", vagas: 2, libera: "Termine Carros da companhia (Company Cars), no Capítulo 4.", url: "/gta-6/veiculos/carro-gratis-status-auto-imports/" },
  { id: "ne-15th-street", nome: "NE 15th Street Garage", bairro: "Stockyard", regiao: "vice-city", como: "historia", vagas: 2, libera: "Termine Operation Savage Glory, no Capítulo 5." },
  { id: "pegassi-residences", nome: "Pegassi Residences Garage", bairro: "Tequesta Retreat", regiao: "vice-city", como: "historia", vagas: 3, libera: "Termine Operation Savage Glory, no Capítulo 5." },
  { id: "del-rio-boulevard", nome: "Del Rio Boulevard Garage", bairro: "La Perle", regiao: "vice-city", como: "segredo", vagas: 1, libera: "Pegue o Growler rosa da Vanessa, a partir do Capítulo 3.", url: "/gta-6/veiculos/growler-rosa-da-vanessa/" },
  { id: "southside-storage", nome: "Southside Storage", bairro: "Salton", regiao: "vice-city", como: "segredo", vagas: 1, libera: "Ache os cinco murais 1010. O Cheetah vem dentro.", url: "/gta-6/veiculos/murais-1010/" },
  { id: "domestic-timbers", nome: "Domestic Timbers", bairro: "Balsero", regiao: "vice-city", como: "segredo", vagas: 1, libera: "Complete a lista de desejos do Randy. O Tempesta vem dentro.", url: "/gta-6/veiculos/lista-de-desejos-do-randy/" },
  { id: "diablo-roofing", nome: "Diablo Roofing Garage", bairro: "Salton", regiao: "vice-city", como: "segredo", vagas: 1, libera: "Escaneie as 112 artes de rua Ahol com o WAiNK. O Ahol Blista e US$ 25.000 vêm junto.", url: "/gta-6/veiculos/artes-de-rua-ahol/" },
  { id: "scuttlebutt-drive", nome: "Scuttlebutt Drive Garage", bairro: "Key Lento", regiao: "leonida-keys", como: "segredo", vagas: 1, libera: "Termine os desafios de pesca do Cal, com o Jason.", url: "/gta-6/veiculos/pesca-cal-phoenix/" },
  { id: "mcclane", nome: "McClane Garage", bairro: "Hamlet", regiao: "hamlet", como: "segredo", vagas: 1, libera: "Abra a porta depois do fim da história. O Ganado do Jason está dentro.", url: "/gta-6/veiculos/ganado-mcclane/" },
  { id: "shore-court", nome: "Shore Court Garage", bairro: "Vice Beach", regiao: "vice-beach", como: "edicao", vagas: 1, libera: "Bônus de pré-venda." },
  { id: "paradise", nome: "Paradise Garage", bairro: "Watson Bay", regiao: "watson-bay-e-big-pine", como: "edicao", vagas: 1, libera: "Vem na Ultimate Edition." },
  { id: "caledonia-boulevard", nome: "Caledonia Boulevard Garage", bairro: "Crosstown", regiao: "vice-city", como: "edicao", vagas: 1, libera: "Para assinantes do GTA+, a partir do Capítulo 3." },
];

export interface FiltroDeGaragens { como?: ComoConsegue | null; regiao?: string | null; maisDeUma?: boolean }
export function filtrarGaragens(lista: Garagem[], f: FiltroDeGaragens): Garagem[] {
  return lista.filter((g) => (!f.como || g.como === f.como) && (!f.regiao || g.regiao === f.regiao) && (!f.maisDeUma || g.vagas > 1));
}

// Botão "Em garagem": fichas em que o carro, a arma ou o código está dentro de uma garagem, conferidas uma a uma em 29/12/2026.
// Edifício-garagem (estacionamento de vários andares) e "ao lado da garagem" ficam de fora de propósito.
const EM_GARAGEM = new Set([
  "watson-mansao", "circulos-inferno", "sultan-moses", "belville", "vitello", "sunrise-motel", "furia", "penumbra", "vespucci-mansao", "casanova", "rsx",
  "starfish", "flusher", "paragon", "ocean-beach-lab", "vamos-dom", "vamos-moses", "emilios-lectro", "tunel-prisao", "dubsta-dourado", "dubsta-red-queen",
  "windsor-gold-scarab", "baller-pink-sunset", "comet-buttermilk", "emerus-seaspray", "murais-1010", "ganado-mcclane", "emerus-ocean-beach", "dante-vitello",
  "terminal-e-porto", "dolce-vita-rsx", "driveshaft-devanity", "casa-barbie", "crawler-nancy", "alvino-starfish", "mamba-gt-wyman", "isca-candy-cane",
  "pesca-cal-phoenix", "serial-killer-waning-sands", "irons-building-supply", "vice-vinyl-coquette", "bareback-cypher", "growler-vanessa", "spiderweb-coquette", "m7-junkyard",
].map((x) => `gta6-${x}`));
export const FICHAS_EM_GARAGEM: ReadonlySet<string> = EM_GARAGEM;

/** Ficha nova com "garagem" no título entra sozinha; artigo não entra, porque não é um achado. */
export function ficaEmGaragem(e: { id: string; title?: string | null; kind?: string | null }): boolean {
  if (e.kind === "guia") return false;
  return EM_GARAGEM.has(e.id) || /(?<!edif[ií]cio-)\bgarage(m|ns)\b/i.test(e.title ?? "");
}
