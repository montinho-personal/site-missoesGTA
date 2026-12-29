// Reels do Instagram do próprio canal, por ficha ou artigo (pedido do dono em 29/12/2026).
// Origem: a planilha que ele exportou do Meta Business Suite (Reels de 10 a 28/12/2026), ligados pela legenda; os seguintes, pelos links que ele manda.
// Viram só um link que abre no Instagram: o player de lá pesa na página e às vezes pede login.
// O da RSX mostra o segundo ponto da ficha (Peacock Bay), não o principal: por isso o rótulo.
// Reel repetido da mesma missão: fica o mais visto (ou o mais novo, quando o antigo foi trocado). Reel sem ficha não entra.
export interface Reel { codigo: string; rotulo?: string }

const r = (codigo: string, rotulo?: string): Reel => ({ codigo, rotulo });

export const REELS_DO_CANAL: Record<string, Reel[]> = {
  "gta6-batmovel": [r("DhgbtN9IloQ")],
  "gta6-ocean-view-trofeu": [r("DhiafTSpCRr")],
  "gta6-chapeu-arthur": [r("Dhgyi9eu1_i")],
  "gta6-portal-vice-city": [r("DhgGOq6FDAj")],
  "gta6-circulos-inferno": [r("DheKmYSh96Z")],
  "gta6-alvan-west": [r("DhdU22dBWzV")],
  "gta6-isca-candy-cane": [r("DhYvC6HAEnx")],
  "gta6-casa-natal": [r("DhYEXL9xAQp", "a casa"), r("DhVl7ebSBHb", "o poodle"), r("DhVJ0OyRDpe", "a lancha")],
  "gta6-policiais-de-capri": [r("DhTwheEpVWv")],
  "gta6-mascaras-onde-pegar": [r("DhTixumSLPp")],
  "gta6-wendy-ronny": [r("DhRxKVwCCw5")],
  "gta6-driveshaft-marshall": [r("DhRsBbdiLSO")],
  "gta6-banco-sinfrontera": [r("DhReSfkie76")],
  "gta6-alvino-starfish": [r("DhRPW2ySIs2")],
  "gta6-comet-buttermilk": [r("DhQ8bt5y3HC")],
  "gta6-black-eagle-armazem": [r("DhQfPvyi_pi")],
  "gta6-lovers-lookout": [r("DhQVqUyC9rp")],
  "gta6-old-goliath": [r("DhQR8hiitPe")],
  "gta6-roda-gigante": [r("DhQQoImCbeN")],
  "gta6-armazem-bluegrass": [r("DhMGNWYRiyh")],
  "gta6-emerus-ocean-beach": [r("DhLBX56xFRo")],
  "gta6-fr36-gellhorn": [r("DhIWDT6y_uC")],
  "gta6-alien": [r("DhF1gnfCqJv")],
  "gta6-ufo": [r("DhDgkQMBQPq")],
  "gta6-chameleon-elegy": [r("DhDeBf-BZsW")],
  "gta6-pixel-elegy": [r("DhDWoDLhof5")],
  "gta6-casanova": [r("DhDQ4cTBCnz")],
  "gta6-status-rsx": [r("DhDLuvpBWjk")],
  "gta6-picape-palafita-gellhorn": [r("DhDHiT0BZkO")],
  "gta6-rsx": [r("DhBtpa1hb3E", "outro ponto, em Peacock Bay")],
  "gta6-schutzen-catalan": [r("DhAeVashx_b")],
  "gta6-terminal-e-porto": [r("Dg9_IfWRhxA")],
  "gta6-ritual-capri": [r("Dg7PJ0HRG5b")],
  "gta6-lombank-downtown": [r("Dg5_6EAPuzq")],
  "gta6-gauntlet-dom": [r("Dg5Aj8dRjdM")],
  "gta6-dante-vitello": [r("Dg46W1TRSnT")],
  "gta6-emerus-black-widow": [r("Dg3jhwTvVlx")],
  "gta6-hog-stars": [r("Dg23wAfBJe7")],
  "gta6-papagaio": [r("Dg2NckTRuC7")],
  "gta6-hyde": [r("Dg1_6IWC8tp")],
  "gta6-hung-carbon-rs": [r("Dg0X2qQS77Y")],
  "gta6-cool-dog": [r("Dg0MRTahDJY")],
  "gta6-sunlite": [r("DgzR-3qhEIF")],
  "gta6-weed-big-pine": [r("DgzOG5dhYKJ")],
  "gta6-spiderweb-coquette": [r("DgzNnd-Bgi5")],
  "gta6-growler-vanessa": [r("Dgyu5ZuxNdl")],
  "gta6-caranguejo": [r("DgytyTSx0Lw")],
  "gta6-torre-badger": [r("Dgytfq4RA2a")],
  "gta6-apollo": [r("DgyrAlOxjYy")],
  "gta6-quatro-cavaleiros": [r("Dgybo3jxplC")],
  "gta6-murais-1010": [r("DgyXz1kxGQz")],
  "gta6-plug-ins-do-celular": [r("Dhc7qIxqBE7")],
  "gta6-0019": [r("DhapdeiAsRO")],
  "gta6-modo-foco": [r("DhBA6u6R4T1")],
  "gta6-dica-comandos": [r("DgzdJsdhrTj", "mais 7 botões"), r("Dg004FoxqMh", "mais 5 botões")],
  "gta6-g009": [r("DgzxvT1RiTs", "a praia"), r("Dgz7xpfBMh1", "2002 e hoje")],
};

export const reelsDe = (id: string): Reel[] => REELS_DO_CANAL[id] ?? [];
export const enderecoDoReel = (codigo: string) => `https://www.instagram.com/reel/${codigo}/`;
