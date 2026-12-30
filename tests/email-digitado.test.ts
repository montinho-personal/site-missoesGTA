import { describe, expect, it } from "vitest";
import { sugestaoDeEmail } from "@/lib/email-digitado";

describe("e-mail digitado errado", () => {
  it("sugere o domínio certo", () => {
    for (const [errado, certo] of [["joao@gmial.com", "joao@gmail.com"], ["joao@gmail.con", "joao@gmail.com"], ["joao@gmail.com.br", "joao@gmail.com"], ["ana@hotmal.com", "ana@hotmail.com"], ["ana@outlok.com", "ana@outlook.com"], ["ANA@yahoo.com.b", "ana@yahoo.com.br"], ["ana@gmail", null]] as const)
      expect(sugestaoDeEmail(errado)).toBe(certo);
  });
  it("não mexe em endereço certo ou de empresa", () => {
    for (const e of ["joao@gmail.com", "a@mail.com", "a@ymail.com", "a@hotmail.com.br", "a@me.com", "a@empresa.com.br", "a@usp.br", "sem-arroba", ""]) expect(sugestaoDeEmail(e)).toBeNull();
  });
});
