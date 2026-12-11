// Tipo de veículo de uma ficha (pedido do Montinho em 11/12/2026: filtro de carros e motos no site e no app).
// A regra é a mesma do app (D-076), para os dois mostrarem o mesmo resultado: junta nome + prêmio da ficha,
// sem acento e em minúsculas. Uma ficha pode ter dois tipos (ex.: contêineres = carro + moto).
export type TipoVeiculo = "carro" | "moto" | "outro";

export const TIPOS_VEICULO: { key: TipoVeiculo; label: string }[] = [
  { key: "carro", label: "Carros" },
  { key: "moto", label: "Motos" },
  { key: "outro", label: "Barcos e outros" },
];

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const MOTO = /\b(motos?|motocicletas?|scooters?|choppers?)\b/;
const OUTRO = /\b(barcos?|iates?|lanchas?|helicopteros?|tanques?|avioes|aviao|jet ?skis?)\b|\bcacas?\b(?!-)/;
const CARRO = /\b(carros?|picapes?|sedas?|suvs?|supercarros?|hipercarros?|conversive(l|is)|muscle cars?|peruas?)\b/;

export function tiposDeVeiculo(nome: string, premio?: string | null): TipoVeiculo[] {
  const t = semAcento(`${nome} ${premio ?? ""}`);
  const moto = MOTO.test(t);
  const outro = OUTRO.test(t);
  const carro = (!moto && !outro) || CARRO.test(t);
  return TIPOS_VEICULO.map((x) => x.key).filter((k) => (k === "carro" ? carro : k === "moto" ? moto : outro));
}
