"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "./Icon";
import { track } from "@/lib/analytics";
import { COMO_CONSEGUE, GARAGENS, filtrarGaragens, nomeDaRegiao, type ComoConsegue } from "@/lib/garagens";

const usd = (n: number) => `US$ ${n.toLocaleString("pt-BR")}`;
const REGIOES = [...new Set(GARAGENS.map((g) => g.regiao))].sort((a, b) => nomeDaRegiao(a).localeCompare(nomeDaRegiao(b), "pt-BR"));

/** Todas as garagens com filtros, no artigo de garagens. A lista inteira sai no HTML; os filtros só escondem e não mudam o endereço. */
export function QuadroDeGaragens({ game }: { game: string }) {
  const [como, setComo] = useState<ComoConsegue | null>(null);
  const [regiao, setRegiao] = useState<string | null>(null);
  const [maisDeUma, setMaisDeUma] = useState(false);
  const visiveis = filtrarGaragens(GARAGENS, { como, regiao, maisDeUma });
  const vagas = visiveis.reduce((s, g) => s + g.vagas, 0);
  const usa = (filter: string, value: string) => track("filter_use", { filter, value });
  const limpar = () => { setComo(null); setRegiao(null); setMaisDeUma(false); };
  return (
    <section aria-labelledby="h-quadro-garagens" data-quadro-garagens className="max-w-3xl">
      <h2 id="h-quadro-garagens" className="text-2xl font-extrabold mb-2">Ache a sua garagem</h2>
      <p className="text-fg-muted mb-4">São {GARAGENS.length} garagens. Toque para filtrar.</p>
      <div role="group" aria-label="Como consegue a garagem" className="flex flex-wrap gap-2">
        {[{ key: null, label: "Todas", n: GARAGENS.length }, ...COMO_CONSEGUE.map((c) => ({ ...c, n: GARAGENS.filter((g) => g.como === c.key).length }))].map((c) => (
          <button key={c.label} type="button" className="chip" aria-pressed={como === c.key} onClick={() => { setComo(c.key); usa("garagem_como", c.key ?? "todas"); }}>
            {c.label}<span className="opacity-60 text-xs">{c.n}</span>
          </button>
        ))}
        <button type="button" className="chip" aria-pressed={maisDeUma} onClick={() => { setMaisDeUma(!maisDeUma); usa("garagem_vagas", String(!maisDeUma)); }}>Mais de uma vaga</button>
      </div>
      <label className="mt-4 block" htmlFor="garagem-regiao"><span className="label text-fg-subtle">Região</span></label>
      <select id="garagem-regiao" className="field mt-1.5 w-full sm:w-auto" value={regiao ?? ""} onChange={(e) => { setRegiao(e.target.value || null); usa("garagem_regiao", e.target.value || "todas"); }}>
        <option value="">Todas as regiões</option>
        {REGIOES.map((r) => <option key={r} value={r}>{nomeDaRegiao(r)}</option>)}
      </select>
      <p className="mt-3 text-sm text-fg-subtle" aria-live="polite">{visiveis.length} de {GARAGENS.length} garagens, {vagas} {vagas === 1 ? "vaga" : "vagas"}</p>
      {visiveis.length > 0 ? (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {visiveis.map((g) => (
            <li key={g.id} data-garagem={g.id} className="card p-4">
              <p className="text-sm text-fg-subtle">{g.bairro} · {g.vagas} {g.vagas === 1 ? "vaga" : "vagas"}</p>
              <p className="mt-1 text-lg font-extrabold leading-tight">{g.nome}</p>
              <p className="mt-1 text-sm font-semibold text-gold">{g.preco ? usd(g.preco) : COMO_CONSEGUE.find((c) => c.key === g.como)!.label}</p>
              {g.como !== "venda" && <p className="mt-1 text-[0.95rem] text-fg-muted">{g.libera}</p>}
              {g.url && <p className="mt-2"><Link className="link inline-flex items-center gap-1.5 py-1" href={g.url}>Ver como fazer</Link></p>}
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 card p-4">Nenhuma garagem com esses filtros. <button type="button" className="link" onClick={limpar}>Limpar filtros</button></p>}
      <p className="mt-4 text-fg-muted"><Icon name="car" size={16} className="inline mr-1.5" />Quer achar o que está escondido dentro de garagem? Na <Link className="link" href={`/${game}/segredos/`}>lista de segredos</Link>, toque em &quot;Em garagem&quot;.</p>
    </section>
  );
}
