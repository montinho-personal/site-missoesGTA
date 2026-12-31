// "Na vida real": o carro de verdade que cada carro do jogo lembra, em toda página que fala de carro (docs/27, seção 7).
import Link from "next/link";
import { Icon } from "./Icon";
import { TrackLink } from "./client";
import { linkDaLista, nomeReal, realDe, TIPO_REAL, type CarroReal, type Leitura, type NotasDaPagina } from "@/lib/carro-real";
import { ESTATISTICAS, conferenciaNome, fmtNota, type TipoComparavel } from "@/lib/comparador";
import { custoAviso, custoTexto, usd, venderOuFicar, type Custo, type CustosDoCarro, type precoDaArma } from "@/lib/custos";
import type { FonteVR } from "@/lib/vida-real";

const juntar = (i: number, n: number) => (i === 0 ? "" : i === n - 1 ? " e " : ", ");
function Fontes({ fontes }: { fontes: FonteVR[] }) {
  return <>{fontes.map((f, i) => <span key={f.url + f.nome}>{juntar(i, fontes.length)}{f.semLink ? f.nome : <a className="underline underline-offset-2 hover:text-fg" href={f.url} rel="noopener nofollow" target="_blank">{f.nome}</a>}</span>)}</>;
}
const SeloVerificando = () => <span data-em-verificacao className="badge tone-gold"><Icon name="radar" size={12} />Em verificação</span>;

function Leituras({ leituras }: { leituras: Leitura[] }) {
  return <ul className="mt-2 flex flex-col gap-1 text-[0.95rem] text-fg-muted">{leituras.map((l) => <li key={nomeReal(l)}><strong className="text-fg">{nomeReal(l)}</strong>, segundo <Fontes fontes={l.fontes} />.</li>)}</ul>;
}

/** As notas do comparador ali mesmo, com o rival da mesma classe a um toque. */
function Notas({ n, tipo, game, context }: { n: NotasDaPagina; tipo: TipoComparavel; game: string; context: string }) {
  const rota = `/${game}/comparar-${tipo}/`;
  return (
    <div data-notas={n.item.id} className="mt-3.5 border-t border-ink-600 pt-3">
      <p className="text-sm text-fg-subtle">Notas de <strong className="text-fg">{n.item.nome}</strong>, de 0 a 10</p>
      <dl className="mt-2 grid gap-1.5 sm:grid-cols-2 sm:gap-x-6">
        {ESTATISTICAS[tipo].map((e) => { const v = n.item.notas[e.id]; return typeof v !== "number" ? null : (
          <div key={e.id} className="grid grid-cols-[6.5rem_1fr_2.2rem] items-center gap-2 text-sm">
            <dt className="text-fg-muted">{e.curto}</dt>
            <dd className="contents"><span className="h-2 rounded-full bg-ink-600 overflow-hidden" aria-hidden><span className="block h-full rounded-full bg-cyan" style={{ width: `${Math.max(2, v * 10)}%` }} /></span><strong className="text-right">{fmtNota(v)}</strong></dd>
          </div>); })}
      </dl>
      <p className="mt-2 text-sm text-fg-subtle">{conferenciaNome[n.item.conferencia]}: <Fontes fontes={n.item.fontes} />.{n.item.divergencias ? ` Diferença em ${Object.entries(n.item.divergencias).map(([k, vs]) => `${ESTATISTICAS[tipo].find((e) => e.id === k)?.curto}: ${vs.map(fmtNota).join(" ou ")}`).join("; ")}. Em verificação.` : ""}</p>
      <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 no-print">
        {n.rival && <TrackLink href={`${rota}?c=${n.item.id},${n.rival.id}`} className="link inline-flex items-center gap-1.5 py-1 font-semibold" event="article_tool_cta_clicked" params={{ tool: `comparar-${tipo}`, placement: "vida_real_rival", context }}>Comparar com {n.rival.nome}{n.rival.real ? ` (${n.rival.real})` : ""}<Icon name="arrow" size={15} /></TrackLink>}
        <TrackLink href={`${rota}?c=${n.item.id}`} className="link inline-flex items-center gap-1.5 py-1" event="article_tool_cta_clicked" params={{ tool: `comparar-${tipo}`, placement: "vida_real_escolher", context }}>Escolher outro para comparar</TrackLink>
      </p>
    </div>
  );
}

/** Quanto custa ficar com o prêmio: registro, venda e o aviso de certeza de cada valor. */
function CustoDoCarro({ c, leve }: { c: CustosDoCarro; leve: string | null }) {
  const veredito = venderOuFicar(c);
  const linha = (rotulo: string, x: Custo, extra: string) => <div><dt className="text-sm text-fg-subtle">{rotulo}</dt><dd><strong className="text-lg text-gold">{custoTexto(x)}</strong><span className="block text-sm text-fg-subtle">{extra} {custoAviso(x)}</span></dd></div>;
  return (
    <div data-custos className="mt-3.5 border-t border-ink-600 pt-3">
      <p className="font-semibold">Quanto custa ficar com ele</p>
      <dl className="mt-1.5 grid gap-2.5 sm:grid-cols-2">
        {c.registro && linha("Registro, para ser seu", c.registro, "")}
        {c.venda && linha("Se preferir vender", c.venda, "Muda com o estado do carro.")}
      </dl>
      {!c.registro && <p className="mt-1.5 text-sm text-fg-subtle">Ainda não achamos fonte com o valor do registro.</p>}
      {veredito && <p className="mt-2 text-[0.95rem] text-fg-muted">{veredito}</p>}
      {leve && <p className="mt-2 text-[0.95rem] text-fg-muted">{leve}</p>}
    </div>
  );
}

/** Relógio de luxo não se compra nem se vende (ficha dos 34 relógios: Beebom, TechTudo e GTABase). */
const CustoDoRelogio = () => (
  <div data-custos className="mt-3.5 border-t border-ink-600 pt-3">
    <p className="font-semibold">Quanto custa ficar com ele</p>
    <p className="mt-1 text-[0.95rem] text-fg-muted"><strong className="text-lg text-gold">Nada.</strong> É pegar no lugar e ele vai para o guarda-roupa. Não dá para vender, segundo <Fontes fontes={[{ nome: "Beebom", url: "https://beebom.com/gta-6-sell-watches/" }, { nome: "GTABase", url: "https://www.gtabase.com/pt/gta-6/articles/can-you-sell-luxury-watches-in-gta-6" }]} />.</p>
  </div>
);

function PrecoDaArma({ p, unica }: { p: { proprio: number | null; comum: { nome: string; valor: number } | null }; unica: boolean }) {
  return (
    <div data-custos className="mt-3.5 border-t border-ink-600 pt-3">
      <p className="font-semibold">Quanto custa ficar com ela</p>
      {p.proprio ? <p className="mt-1"><strong className="text-lg text-gold">{usd(p.proprio)}</strong> <span className="text-sm text-fg-subtle">na loja, segundo a tabela das fontes.</span></p>
        : <p className="mt-1 text-[0.95rem] text-fg-muted">{unica ? "Achando a sua, você não paga nada. " : ""}As fontes não dão preço de loja para esta versão.{p.comum && <> A comum mais barata, {p.comum.nome}, custa <strong className="text-gold">{usd(p.comum.valor)}</strong>.</>}</p>}
      <p className="mt-1 text-sm text-fg-subtle">Arma não tem registro. Ainda não achamos fonte com valor de venda.</p>
    </div>
  );
}

function Principal({ c, n, custos, preco, leve, unica, game, context }: { c: CarroReal; n: NotasDaPagina | null; custos: CustosDoCarro | null; preco: ReturnType<typeof precoDaArma> | null; leve: string | null; unica: boolean; game: string; context: string }) {
  const divergem = c.leituras.length > 1;
  return (
    <li data-carro-real={c.id} data-estado={c.estado} className="rounded-xl border border-ink-600 bg-ink-900/60 p-3.5 sm:p-4">
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
        <p><span className="block text-xs text-fg-subtle">No jogo</span><span className="font-display text-lg font-extrabold leading-tight">{c.nome}</span></p>
        {c.leituras.length > 0 && <>
          <Icon name="arrow" size={20} className="text-cyan rotate-90 sm:rotate-0 shrink-0" />
          <p><span className="block text-xs text-fg-subtle">Na vida real, lembra</span><span className="font-display text-xl font-black leading-tight text-cyan">{realDe(c)}</span></p>
        </>}
      </div>
      {c.estado === "conferido" && <p className="mt-2.5 text-sm text-fg-subtle">Fontes que concordam: <Fontes fontes={c.leituras[0].fontes} />.{c.tipo === "arma" && c.nota ? ` ${c.nota}` : ""}</p>}
      {c.estado === "verificando" && <div className="mt-2.5"><SeloVerificando />
        {divergem ? <><p className="mt-2 text-[0.95rem] text-fg-muted">As fontes não concordam:</p><Leituras leituras={c.leituras} /></>
          : <p className="mt-2 text-[0.95rem] text-fg-muted">{c.nota ?? `Por enquanto, só uma origem aponta ${c.tipo === "arma" ? "essa arma" : `esse ${TIPO_REAL[c.tipo].o}`}.`} Quem diz: <Fontes fontes={c.leituras[0].fontes} />.</p>}
      </div>}
      {c.estado === "sem-fonte" && <div className="mt-2.5"><SeloVerificando /><p className="mt-2 text-[0.95rem] text-fg-muted">{c.nota ?? "Ainda não achamos fonte que diga qual é o carro de verdade."}</p></div>}
      {c.tambem && <p className="mt-1.5 text-sm text-fg-subtle">Também citam: {c.tambem}.</p>}
      {custos && <CustoDoCarro c={custos} leve={leve} />}
      {preco && (preco.proprio || preco.comum) && <PrecoDaArma p={preco} unica={unica} />}
      {c.tipo === "relogio" && <CustoDoRelogio />}
      {n && <Notas n={n} tipo={c.tipo === "arma" ? "armas" : "veiculos"} game={game} context={context} />}
    </li>
  );
}

function Citado({ c, game, semLink }: { c: CarroReal; game: string; semLink: boolean }) {
  return (
    <li data-carro-real={c.id} data-estado={c.estado} className="py-2.5">
      <span className="font-semibold">{c.nome}</span>{" "}
      {c.leituras.length > 0 ? <><span className="text-fg-subtle">lembra</span> {semLink ? <strong className="text-cyan">{realDe(c)}</strong> : <Link href={linkDaLista(game, c, c.tipo)} className="link">{realDe(c)}</Link>}</> : <span className="text-fg-subtle">ainda sem fonte do carro real</span>}
      {c.estado === "verificando" && <span className="block text-sm text-fg-subtle">Em verificação: {c.leituras.map((l, i) => <span key={nomeReal(l)}>{i > 0 && "; "}{c.leituras.length > 1 && `${nomeReal(l)}, segundo `}<Fontes fontes={l.fontes} /></span>)}.</span>}
    </li>
  );
}

/** Na ficha e no artigo. O carro da ficha vem grande; os outros citados vêm em lista. */
export function CarroNaVidaReal({ principais, citados, notas = {}, custos = {}, precos = {}, leve = null, unica = false, game, context }: { notas?: Record<string, NotasDaPagina | null>; custos?: Record<string, CustosDoCarro>; precos?: Record<string, ReturnType<typeof precoDaArma> | null>; leve?: string | null; unica?: boolean; principais: CarroReal[]; citados: CarroReal[]; game: string; context: string }) {
  if (principais.length + citados.length === 0) return null;
  const abertos = citados.slice(0, principais.length ? 3 : 5), resto = citados.slice(abertos.length);
  const todos = [...principais, ...citados], um = todos.length === 1;
  const naCasa = context === "gta6-relogios-de-luxo"; // o artigo dos relógios não aponta para ele mesmo
  const tipos = [...new Set(todos.map((c) => c.tipo))];
  return (
    <section id="vida-real" data-vida-real aria-labelledby="h-vida-real" className="card border-cyan/50 p-5 sm:p-6 max-w-3xl scroll-mt-24">
      <h2 id="h-vida-real" className="label text-cyan inline-flex items-center gap-2"><Icon name={TIPO_REAL[tipos[0]].icone} size={16} />{um ? "Qual é na vida real?" : "Quais são na vida real?"}</h2>
      {principais.length > 0 && <ul className="mt-3 flex flex-col gap-3">{principais.map((c) => <Principal key={c.id} c={c} n={notas[c.id] ?? null} custos={custos[c.id] ?? null} preco={precos[c.id] ?? null} leve={leve} unica={unica} game={game} context={context} />)}</ul>}
      {citados.length > 0 && <>
        {principais.length > 0 && <p className="mt-4 text-sm text-fg-subtle">Também citados aqui:</p>}
        <ul className="mt-1 divide-y divide-ink-600">{abertos.map((c) => <Citado key={c.id} c={c} game={game} semLink={naCasa && c.tipo === "relogio"} />)}</ul>
        {resto.length > 0 && <details><summary className="cursor-pointer py-2.5 font-semibold text-cyan">Ver mais {resto.length}</summary><ul className="divide-y divide-ink-600">{resto.map((c) => <Citado key={c.id} c={c} game={game} semLink={naCasa && c.tipo === "relogio"} />)}</ul></details>}
      </>}
      <div className="mt-3 flex flex-wrap gap-x-6">{tipos.filter((t) => !(naCasa && t === "relogio")).map((t) => <TrackLink key={t} href={linkDaLista(game, principais.find((c) => c.tipo === t), t)} className="link inline-flex items-center gap-1.5 py-1.5 font-semibold" event="article_tool_cta_clicked" params={{ tool: TIPO_REAL[t].tool, placement: "ficha_vida_real", context }}>{TIPO_REAL[t].todos}<Icon name="arrow" size={15} /></TrackLink>)}</div>
      <p className="text-sm text-fg-subtle">É semelhança apontada pela imprensa, não licença oficial.</p>
    </section>
  );
}

const PARES = {
  veiculos: { rota: "carros-da-vida-real", titulo: "Que carro é esse na vida real?", texto: "O jogo troca o nome de todos. Digite o real ou o do jogo e a gente traduz.", ex: "Ex.: Ferrari, Skyline ou Banshee", botao: "Ver todos os carros reais", tool: "vida-real", icone: "car",
    pares: [["Ferrari SF90", "Itali RSX", "ferrari"], ["Lamborghini Urus", "Toros", "lamborghini"], ["McLaren Senna", "Emerus", "mclaren"], ["Skyline GT-R", "Elegy '90", "nissan"]] },
  armas: { rota: "armas-da-vida-real", titulo: "Que arma é essa na vida real?", texto: "O jogo troca o nome de todas. Digite a real ou a do jogo e a gente traduz.", ex: "Ex.: AK-47, Glock ou KZ-59", botao: "Ver todas as armas reais", tool: "vida-real-armas", icone: "target",
    pares: [["AK-47", "KZ-59", "ak-47"], ["Glock 17", "K17", "glock"], ["Desert Eagle", "Kalinga .50", "desert-eagle"], ["Uzi", "Vatra", "uzi"]] },
} as const;

/** O convite que aparece em todo lugar de carro (e de arma): quatro traduções prontas e a busca. */
export function QualENaVidaReal({ tipo = "veiculos", game = "gta-6", placement }: { tipo?: keyof typeof PARES; game?: string; placement: string }) {
  const p = PARES[tipo], rota = `/${game}/${p.rota}/`, id = `vr-${tipo}-${placement}`;
  return (
    <aside data-qual-na-vida-real={tipo} aria-labelledby={id} className="card border-cyan/50 p-4 sm:p-6 no-print">
      <p id={id} className="font-display text-xl sm:text-2xl font-extrabold leading-tight flex items-center gap-2.5"><Icon name={p.icone} size={22} className="text-cyan shrink-0" />{p.titulo}</p>
      <p className="mt-1.5 text-fg-muted">{p.texto}</p>
      <ul className="mt-3.5 grid grid-cols-2 lg:grid-cols-4 gap-2">
        {p.pares.map(([real, jogo, ancora]) => (
          <li key={real}><TrackLink href={`${rota}#${ancora}`} className="flex h-full flex-col rounded-xl border border-ink-600 bg-ink-900/60 px-3 py-2.5 no-underline hover:border-cyan" event="article_tool_cta_clicked" params={{ tool: p.tool, placement, context: ancora }}>
            <span className="text-sm text-fg-subtle">{real}</span><span className="font-display font-extrabold leading-tight text-fg"><span className="text-cyan" aria-hidden="true">→ </span>{jogo}</span></TrackLink></li>
        ))}
      </ul>
      <form action={rota} role="search" className="mt-3.5 flex gap-2">
        <label className="sr-only" htmlFor={`${id}-q`}>{p.titulo}</label>
        <input id={`${id}-q`} name="q" type="search" className="field grow min-w-0" placeholder={p.ex} autoComplete="off" enterKeyHint="search" />
        <button type="submit" className="btn btn-primary shrink-0">Traduzir</button>
      </form>
      <p className="mt-2.5"><TrackLink href={rota} className="link inline-flex items-center gap-1.5 py-1.5" event="article_tool_cta_clicked" params={{ tool: p.tool, placement, context: "todos" }}>{p.botao}<Icon name="arrow" size={15} /></TrackLink></p>
    </aside>
  );
}
