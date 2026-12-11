import { describe, expect, it } from "vitest";
import { tiposDeVeiculo } from "@/lib/tipo-veiculo";

describe("tipo de veículo (mesma regra do app, D-076)", () => {
  it("carro quando não é moto nem outro", () => {
    expect(tiposDeVeiculo("Pegassi Infernus da delegacia", "Pegassi Infernus")).toEqual(["carro"]);
  });
  it("moto", () => {
    expect(tiposDeVeiculo("Booty FCR 1000", "Moto Western FCR 1000 com pintura única")).toEqual(["moto"]);
    expect(tiposDeVeiculo("Esconderijo dos motoqueiros", "Motocicleta e cofre")).toEqual(["moto"]);
  });
  it("barcos, helicópteros, tanques e caças", () => {
    expect(tiposDeVeiculo("Mile Zero Air Station: tanque e caças", "")).toEqual(["outro"]);
    expect(tiposDeVeiculo("Helicóptero do Maven", "Helicóptero e paraquedas")).toEqual(["outro"]);
  });
  it("caça-fantasmas é carro", () => {
    expect(tiposDeVeiculo("Ecto-1 (Declasse Ghosts Exposed Parkland)", "Perua dos Caça-Fantasmas")).toEqual(["carro"]);
  });
  it("dois tipos na mesma ficha", () => {
    expect(tiposDeVeiculo("Carros de contêiner (Royal Sanchez, Caliente Picador)", "Moto Royal Sanchez e picape Caliente Picador")).toEqual(["carro", "moto"]);
  });
});
