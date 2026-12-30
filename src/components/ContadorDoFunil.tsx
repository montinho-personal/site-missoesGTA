"use client";
import { useEffect } from "react";
import { avisarFunil, marcarAparelhoDoDono } from "@/lib/attribution";

/** Na página do app: soma a visita. Não usa cookie nem grava nada no aparelho. */
export function ContadorDoFunil() {
  // Espera a vez: o cabeçalho precisa ler primeiro de onde a pessoa veio.
  useEffect(() => { const t = setTimeout(() => avisarFunil("visita"), 0); return () => clearTimeout(t); }, []);
  return null;
}

/** No painel: este aparelho é do dono, então as visitas dele à página do app não contam. */
export function AparelhoDoDono() {
  useEffect(() => { marcarAparelhoDoDono(); }, []);
  return null;
}
