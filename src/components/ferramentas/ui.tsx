import Link from "next/link";
import { Icon } from "../Icon";
import { TrackLink } from "../client";
import { BotaoAbri, CodigoPlaca } from "./cofres-client";
import { rotaDa, type Ferramenta } from "@/lib/ferramentas";
import { tipoLabel, type ItemDeCofre } from "@/lib/cofres";

/** Card de uma ferramenta: usado na central, na página inicial e nas categorias. */
export function CartaoFerramenta({ f, game = "gta-6", placement, destaque }: { f: Ferramenta; game?: string; placement: string; destaque?: string }) {
  return (
    <article className="card p-5 h-full flex flex-col gap-3">
      <span className="text-gold"><Icon name={f.icone} size={30} /></span>
      <h3 className="text-xl font-extrabold leading-snug">
        <TrackLink href={rotaDa(f, game)} className="card-cover hover:text-pink" event="article_tool_cta_clicked" params={{ tool: f.id, placement }}>{f.nome}</TrackLink>
      </h3>
      <p className="text-[0.97rem] text-fg-muted grow">{f.descricao}</p>
      {destaque && <p className="label text-cyan">{destaque}</p>}
    </article>
  );
}

/**
 * Convite para uma ferramenta dentro de um artigo ou categoria. Leva uma busca compacta:
 * o leitor digita ali mesmo e cai no resultado (funciona sem JavaScript, é um formulário comum).
 */
export function ConviteFerramenta({ f, game = "gta-6", placement, context, busca = true }: { f: Ferramenta; game?: string; placement: string; context?: string; busca?: boolean }) {
  const href = rotaDa(f, game);
  return (
    <aside aria-label={`Ferramenta: ${f.nome}`} className="card border-gold/40 p-5 sm:p-6 max-w-3xl no-print">
      <p className="label text-gold inline-flex items-center gap-2"><Icon name={f.icone} size={16} />Ferramenta do arquivo</p>
      <p className="mt-2 font-display text-xl sm:text-2xl font-extrabold leading-tight">{f.convite.titulo}</p>
      <p className="mt-1.5 text-fg-muted">{f.convite.texto}</p>
      {busca && (
        <form action={href} role="search" className="mt-4 flex gap-2">
          <label className="sr-only" htmlFor={`conv-${f.id}-${placement}`}>Buscar em {f.nome}</label>
          <input id={`conv-${f.id}-${placement}`} name="q" type="search" className="field grow" placeholder="Ex.: motel, bunker, garagem…" autoComplete="off" enterKeyHint="search" />
          <button type="submit" className="btn btn-primary shrink-0">Buscar</button>
        </form>
      )}
      <p className="mt-3"><TrackLink href={href} className="link inline-flex items-center gap-1.5 py-1" event="article_tool_cta_clicked" params={{ tool: f.id, placement, context: context ?? "" }}>{f.convite.botao}<Icon name="arrow" size={15} /></TrackLink></p>
    </aside>
  );
}

/** Na ficha: os códigos do lugar logo depois da resposta rápida, grandes e com botão de copiar. */
export function CodigosDaFicha({ entryId, itens, game, regiao }: { entryId: string; itens: ItemDeCofre[]; game: string; regiao?: { slug: string; nome: string; temPagina: boolean } | null }) {
  const comCodigo = itens.filter((i) => i.codigo);
  if (comCodigo.length === 0) return null;
  return (
    <section id="codigos" aria-labelledby="h-codigos" className="card border-gold/50 p-5 sm:p-6 max-w-3xl scroll-mt-24">
      <h2 id="h-codigos" className="label text-gold inline-flex items-center gap-2"><Icon name="lock" size={16} />{comCodigo.length === 1 ? "Código deste lugar" : "Códigos deste lugar"}</h2>
      <ul className="mt-3 flex flex-col gap-3">
        {comCodigo.map((i) => (
          <li key={i.id} className="rounded-xl border border-ink-600 bg-ink-900/60 p-3.5 sm:p-4">
            <CodigoPlaca codigo={i.codigo!} abre={i.abre} localId={entryId} origem="ficha" />
            <p className="mt-2 text-[0.97rem]"><span className="label text-cyan mr-2">{tipoLabel[i.tipo]}</span>{i.abre}</p>
            <div className="mt-3 no-print"><BotaoAbri item={i} localId={entryId} origem="ficha" /></div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-fg-subtle">O código vale o que vale o selo desta ficha: confira o selo antes de atravessar o mapa.</p>
      <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem] no-print">
        <TrackLink href={regiao?.temPagina ? `/${game}/codigos-de-cofres/regiao/${regiao.slug}/` : `/${game}/codigos-de-cofres/`} className="link inline-flex items-center gap-1.5 py-1.5" event="article_tool_cta_clicked" params={{ tool: "cofres", placement: "ficha_codigos", context: entryId }}>
          {regiao?.temPagina ? `Mais códigos em ${regiao.nome}` : "Ver todos os códigos de cofres"}<Icon name="arrow" size={15} />
        </TrackLink>
        <Link href={`/enviar-descoberta/?tipo=correcao&assunto=codigo&ref=${entryId}`} className="py-1.5 text-fg-subtle underline underline-offset-4 hover:text-fg">Não funcionou? Avise a gente</Link>
      </p>
    </section>
  );
}
