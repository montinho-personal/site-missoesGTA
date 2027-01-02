"use client";
// Filtros da tela Relatórios: cada troca já recarrega a tela com o filtro novo (o endereço guarda tudo, dá para salvar nos favoritos).
import { useRouter } from "next/navigation";

type Opcao = { id: string; nome: string };

export function FiltrosDoRelatorio({ campos, fixos, datas }: { campos: { nome: string; rotulo: string; valor: string; opcoes: Opcao[] }[]; fixos: Record<string, string>; datas: { de: string; ate: string; hoje: string } | null }) {
  const router = useRouter();
  const ir = (form: HTMLFormElement) => {
    const p = new URLSearchParams();
    for (const [k, v] of new FormData(form)) if (typeof v === "string" && v) p.set(k, v);
    const s = p.toString(), alvo = `/admin/relatorios/${s ? `?${s}` : ""}`;
    // Só navega quando o filtro mudou de verdade: sem isso, um aviso de mudança repetido recarregaria a tela sem parar.
    if (new URLSearchParams(window.location.search).toString() !== s) router.push(alvo);
  };
  return (
    <form method="get" action="/admin/relatorios/" data-filtros className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" onSubmit={(e) => { e.preventDefault(); ir(e.currentTarget); }}>
      {Object.entries(fixos).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {campos.map((c) => (
        <label key={c.nome} className="flex min-w-0 flex-col gap-1 text-sm text-fg-subtle">{c.rotulo}
          <select name={c.nome} defaultValue={c.valor} key={c.valor} onChange={(e) => ir(e.currentTarget.form!)} className="field w-full min-w-0 text-base text-fg">
            {c.opcoes.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
          </select>
        </label>
      ))}
      {datas && (<>
        <label className="flex min-w-0 flex-col gap-1 text-sm text-fg-subtle">De<input type="date" name="de" defaultValue={datas.de} max={datas.hoje} onChange={(e) => { if (e.currentTarget.value) ir(e.currentTarget.form!); }} className="field w-full min-w-0 text-base text-fg" /></label>
        <label className="flex min-w-0 flex-col gap-1 text-sm text-fg-subtle">Até<input type="date" name="ate" defaultValue={datas.ate} max={datas.hoje} onChange={(e) => { if (e.currentTarget.value) ir(e.currentTarget.form!); }} className="field w-full min-w-0 text-base text-fg" /></label>
      </>)}
      <noscript><button className="btn btn-primary btn-sm">Aplicar</button></noscript>
    </form>
  );
}
