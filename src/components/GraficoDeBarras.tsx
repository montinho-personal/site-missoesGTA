"use client";
// Gráfico de barras do painel (tela Relatórios): uma série só, um eixo só. Tocar numa barra mostra o valor dela;
// a tabela embaixo traz os mesmos números. Sem biblioteca: é só HTML com as cores do site.
import { useState } from "react";

export type Ponto = { rotulo: string; periodo: string; valor: number | null };
type Formato = "inteiro" | "reais" | "pct";

const formatar = (v: number | null, f: Formato) =>
  v === null ? "sem dado" : f === "reais" ? (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
    : f === "pct" ? v.toLocaleString("pt-BR", { style: "percent", maximumFractionDigits: 1 }) : v.toLocaleString("pt-BR");

/** Teto "redondo" para o eixo: 1, 2, 5 ou 10 vezes uma potência de 10. */
function teto(max: number, f: Formato): number {
  if (max <= 0) return f === "pct" ? 0.1 : f === "reais" ? 1000 : 4;
  const p = 10 ** Math.floor(Math.log10(max)), n = max / p;
  const t = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
  return f === "inteiro" ? Math.max(4, t) : t;
}

export function GraficoDeBarras({ pontos, formato, nome, resumo, altura = 220 }: { pontos: Ponto[]; formato: Formato; nome: string; resumo: string; altura?: number }) {
  const [sel, setSel] = useState<number | null>(null);
  const max = teto(Math.max(0, ...pontos.map((p) => p.valor ?? 0)), formato);
  const passo = Math.max(1, Math.ceil(pontos.length / 6));
  const p = sel === null ? null : pontos[sel];
  return (
    <figure data-grafico className="flex flex-col gap-3">
      <figcaption aria-live="polite" className="min-h-[3.25rem]">
        <span className="block text-sm text-fg-subtle">{p ? p.periodo : resumo}</span>
        <strong className="font-display text-2xl font-black text-fg">{p ? formatar(p.valor, formato) : nome}</strong>
      </figcaption>
      <div className="flex gap-2">
        <div aria-hidden="true" className="flex flex-col justify-between text-right text-xs text-fg-subtle tabular-nums" style={{ height: altura }}>
          {[1, 0.5, 0].map((k) => <span key={k} className="leading-none">{formatar(formato === "inteiro" ? Math.round(max * k) : max * k, formato)}</span>)}
        </div>
        <div className="min-w-0 grow">
          <div className="relative" style={{ height: altura }}>
            <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between">{[0, 1, 2].map((k) => <span key={k} className="block border-t border-ink-600/70" />)}</div>
            <div className="absolute inset-0 flex items-end" style={{ gap: pontos.length > 45 ? 1 : 2 }} onMouseLeave={() => setSel(null)}>
              {pontos.map((x, i) => (
                <button key={x.periodo} type="button" aria-label={`${x.periodo}: ${formatar(x.valor, formato)}`} aria-pressed={sel === i}
                  onClick={() => setSel(i)} onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)}
                  className="group relative h-full min-w-0 grow cursor-pointer basis-0">
                  <span className={`absolute inset-x-0 bottom-0 mx-auto block max-w-10 rounded-t-[4px] ${sel === i ? "bg-gold" : "bg-pink group-hover:bg-gold"}`}
                    style={{ height: x.valor ? `${Math.max(1.5, (x.valor / max) * 100)}%` : 0 }} />
                </button>
              ))}
            </div>
          </div>
          <div aria-hidden="true" className="mt-1.5 flex text-xs text-fg-subtle" style={{ gap: pontos.length > 45 ? 1 : 2 }}>
            {pontos.map((x, i) => <span key={x.periodo} className="relative h-4 min-w-0 grow basis-0">{i % passo === 0 && <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{x.rotulo}</span>}</span>)}
          </div>
        </div>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-fg-muted underline">Ver em tabela</summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <thead><tr className="text-fg-subtle"><th className="py-1 font-normal">Período</th><th className="py-1 text-right font-normal">{nome}</th></tr></thead>
          <tbody>{pontos.map((x) => <tr key={x.periodo} className="border-t border-ink-600"><td className="py-1">{x.periodo}</td><td className="py-1 text-right">{formatar(x.valor, formato)}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
