// O registro do Arsenal Escondido no aparelho. Arquivo pequeno de propósito: o armazenamento (store.ts) usa sem carregar o localizador inteiro.
export type EstadoDaArma = "quero" | "peguei";
export type Arsenal = Record<string, EstadoDaArma>;
/** Lê o que veio do aparelho e descarta o que não é estado válido (registro antigo ou editado à mão). */
export function lerArsenal(raw: string | null): Arsenal {
  try {
    const p = raw ? JSON.parse(raw) : {};
    if (!p || typeof p !== "object" || Array.isArray(p)) return {};
    return Object.fromEntries(Object.entries(p).filter(([, v]) => v === "quero" || v === "peguei")) as Arsenal;
  } catch { return {}; }
}
