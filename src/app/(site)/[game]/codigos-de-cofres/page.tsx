import Link from "next/link";
import { SeguirCanal } from "@/components/SeguirCanal";
import { AppCta, Breadcrumbs, FaqList, JsonLd } from "@/components/ui";
import { TrackView } from "@/components/client";
import { Icon } from "@/components/Icon";
import { CofreFinder } from "@/components/ferramentas/cofres-client";
import { CartaoFerramenta } from "@/components/ferramentas/ui";
import { getGames } from "@/server/content";
import { getCofres } from "@/server/cofres";
import { appUrl } from "@/server/access";
import { requireGame } from "@/server/route-helpers";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";
import { abs } from "@/lib/site";
import { formatDate } from "@/lib/labels";
import { regioesComPagina } from "@/lib/cofres";
import { EXEMPLOS_DE_BUSCA, faqDosCofres, panoramaDosCofres, plural, resumoDosCofres } from "@/lib/cofres-texto";
import { tipoLabel } from "@/lib/cofres";
import { fmtDinheiro } from "@/lib/dinheiro";
import { convitesDoApp, ferramentas } from "@/lib/ferramentas";

export const revalidate = 600;
export async function generateStaticParams() { return (await getGames()).map((g) => ({ game: g.slug })); }

type Props = PageProps<"/[game]/codigos-de-cofres">;

export async function generateMetadata({ params }: Props) {
  const { game } = await params;
  const g = (await getGames()).find((x) => x.slug === game);
  if (!g) return {};
  const r = resumoDosCofres(await getCofres(g.slug));
  return pageMeta({
    title: `Códigos e senhas de cofres do ${g.short_name}: lista com busca`, absoluteTitle: true,
    description: `${plural(r.codigos, "código", "códigos")} de cofres, portas e garagens do ${g.short_name}, com busca por lugar, região ou descrição. Cada código com fonte e selo de verificação.`,
    path: `/${g.slug}/codigos-de-cofres/`, noindex: r.codigos === 0,
  });
}

export default async function CodigosDeCofres({ params }: Props) {
  const { game } = await params;
  const path = `/${game}/codigos-de-cofres/`;
  const g = await requireGame(game, path);
  const locais = await getCofres(g.slug);
  const r = resumoDosCofres(locais);
  const regioes = regioesComPagina(locais);
  const faq = faqDosCofres(locais);
  const pan = panoramaDosCofres(locais);
  const crumbs = [{ name: "Início", href: "/" }, { name: g.short_name, href: `/${g.slug}/` }, { name: "Ferramentas", href: `/${g.slug}/ferramentas/` }, { name: "Códigos de cofres" }];
  const outras = ferramentas.filter((f) => f.id !== "cofres" && f.status === "disponivel").slice(0, 3);
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "CollectionPage", name: `Códigos e senhas de cofres do ${g.short_name}`, url: abs(path), inLanguage: "pt-BR", dateModified: r.atualizado ?? undefined,
          about: { "@type": "VideoGame", name: "Grand Theft Auto VI" },
          mainEntity: { "@type": "ItemList", numberOfItems: locais.length, itemListElement: locais.map((l, i) => ({ "@type": "ListItem", position: i + 1, name: l.titulo, url: abs(l.url) })) } },
        faqLd(faq),
      ] }} />
      <TrackView event="tool_view" params={{ tool: "cofres", placement: "ferramenta" }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-5 mb-5 max-w-3xl">
        <p className="label text-gold mb-3 inline-flex items-center gap-2"><Icon name="lock" size={16} />Ferramenta · Segredos e exploração</p>
        <h1 className="text-[1.7rem] leading-[1.1] sm:text-5xl font-black">Códigos e senhas de cofres do {g.short_name}: ache o código e faça o corre.</h1>
        <p className="mt-3 sm:mt-4 sm:text-lg text-fg-muted">Achou um cofre e não faz ideia da senha? Procure pela região, pelo nome do lugar ou do jeito que você descreveria para um amigo. São <strong className="text-fg">{plural(r.codigos, "código", "códigos")} em {plural(r.comCodigo, "lugar", "lugares")}</strong>, cada um com fonte e selo.</p>
        {r.atualizado && <p className="mt-2 text-sm text-fg-subtle">Atualizado em <time dateTime={r.atualizado}>{formatDate(r.atualizado)}</time>. Guia não oficial, sem ligação com a Rockstar Games.</p>}
      </header>

      <CofreFinder locais={locais} game={g.slug} exemplos={EXEMPLOS_DE_BUSCA} appBase={(await appUrl()).replace(/\/$/, "")} />

      {regioes.length > 0 && (
        <section className="mt-14" aria-labelledby="h-regioes">
          <h2 id="h-regioes" className="text-2xl sm:text-3xl font-extrabold mb-2">Códigos por região</h2>
          <p className="text-fg-muted mb-5 max-w-2xl">Está parado num canto do mapa? Veja só o que abre por perto.</p>
          <ul className="flex flex-wrap gap-2.5">
            {regioes.map((x) => <li key={x.slug}><Link className="chip" href={`/${g.slug}/codigos-de-cofres/regiao/${x.slug}/`}><Icon name="pin" size={15} />{x.nome}<span className="opacity-60 text-xs">{x.locais}</span></Link></li>)}
          </ul>
        </section>
      )}

      <section className="mt-14 max-w-3xl" aria-labelledby="h-tipos">
        <h2 id="h-tipos" className="text-2xl sm:text-3xl font-extrabold mb-3">O que cada código abre</h2>
        <p className="text-fg-muted">Nem toda senha do {g.short_name} é de cofre. Nas fichas do arquivo, os códigos se dividem assim:</p>
        <ul className="mt-3 flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
          {pan.porTipo.map((t) => <li key={t.tipo}><strong className="text-fg">{tipoLabel[t.tipo]}:</strong> {plural(t.total, "registro", "registros")}{t.comCodigo < t.total ? `, ${t.comCodigo} com código e ${t.total - t.comCodigo} que ${t.total - t.comCodigo === 1 ? "abre" : "abrem"} sem código` : t.total === 1 ? ", com código" : ", todos com código"}.</li>)}
        </ul>
        <h3 className="mt-8 text-xl font-extrabold mb-2">Em que parte da história cada lugar abre</h3>
        <ul className="flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
          {pan.porCapitulo.map((c) => <li key={c.capitulo}><strong className="text-fg">{c.capitulo === 0 ? "Sem capítulo exigido na ficha" : `A partir do capítulo ${c.capitulo}`}:</strong> {plural(c.lugares, "lugar", "lugares")}.</li>)}
        </ul>
        {pan.comSpoiler > 0 && <p className="mt-3 text-fg-muted">{plural(pan.comSpoiler, "lugar entrega", "lugares entregam")} parte da história e por isso {pan.comSpoiler === 1 ? "fica coberto" : "ficam cobertos"} enquanto a proteção contra spoilers estiver ligada.</p>}
      </section>

      {pan.maisPagam.length > 0 && (
        <section className="mt-14" aria-labelledby="h-pagam">
          <h2 id="h-pagam" className="text-2xl sm:text-3xl font-extrabold mb-2">Os cofres e lugares trancados que mais pagam</h2>
          <p className="text-fg-muted mb-5 max-w-3xl">O valor é o maior relatado na ficha de cada lugar. Pode vir menos. Quer saber quanto isso aproxima você da sua meta? <Link className="link" href={`/${g.slug}/calculadora-de-dinheiro/`}>Calcule aqui</Link>.</p>
          <div className="card overflow-x-auto">
            <table className="w-full text-[0.95rem] min-w-[32rem]">
              <thead><tr className="text-left text-fg-subtle"><th className="font-medium p-3">Lugar</th><th className="font-medium p-3">Região</th><th className="font-medium p-3">Valor</th><th className="font-medium p-3">Tem código?</th></tr></thead>
              <tbody>{pan.maisPagam.map((l) => (
                <tr key={l.id} className="border-t border-ink-600">
                  <th scope="row" className="p-3 text-left font-semibold"><Link className="hover:text-pink" href={`${l.url}#codigos`}>{l.titulo}</Link></th>
                  <td className="p-3 text-fg-muted">{l.regiaoNome ?? "Não informada"}</td>
                  <td className="p-3 font-display font-black text-gold whitespace-nowrap">até {fmtDinheiro(l.valor ?? 0)}</td>
                  <td className="p-3 text-fg-muted">{l.itens.some((i) => i.codigo) ? "Sim" : "Abre sem código"}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}

      {pan.semCodigo.length > 0 && (
        <section className="mt-14 max-w-3xl" aria-labelledby="h-sem">
          <h2 id="h-sem" className="text-2xl sm:text-3xl font-extrabold mb-3">Cofres que abrem sem código</h2>
          <p className="text-fg-muted">Nem todo cofre pede senha. Estes são os que as fichas descrevem como abertos de outro jeito, com as palavras da própria ficha:</p>
          <ul className="mt-3 flex flex-col gap-2 list-disc pl-5">
            {pan.semCodigo.map((i) => <li key={i.id}><Link className="link" href={i.local.url}>{i.local.titulo}</Link>: <span className="text-fg-muted">{i.abre}</span></li>)}
          </ul>
        </section>
      )}

      <p className="mt-10 max-w-3xl text-fg-muted">O cofre faz parte de uma missão? <Link className="link" href={`/${g.slug}/missoes-e-eventos/`}>O localizador de missões e eventos</Link> mostra o que precisa para ela abrir.</p>
      <p className="mt-3 max-w-3xl text-fg-muted">Ainda não achou o cofre? <Link className="link" href={`/${g.slug}/dinheiro-escondido/`}>O localizador de dinheiro escondido</Link> mostra, por região, onde ficam os cofres, o dinheiro solto e os itens valiosos, e o que você ainda não pegou.</p>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-faq">
        <h2 id="h-faq" className="text-2xl sm:text-3xl font-extrabold mb-5">Perguntas sobre cofres e códigos</h2>
        <FaqList items={faq} />
        <p className="mt-4 text-sm text-fg-subtle">Como cada informação ganha o selo: <Link className="link" href="/metodologia/">veja como verificamos</Link>.</p>
      </section>

      <div className="mt-14"><AppCta cta={convitesDoApp.cofres} placement="ferramenta_cofres" video={false} /></div>

      <div className="mt-8"><SeguirCanal placement="ferramenta_cofres" /></div>

      <section className="mt-14" aria-labelledby="h-outras">
        <h2 id="h-outras" className="text-2xl sm:text-3xl font-extrabold mb-5">Mais para o seu corre</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{outras.map((f) => <li key={f.id}><CartaoFerramenta f={f} game={g.slug} placement="ferramenta_cofres_outras" /></li>)}</ul>
        <p className="mt-5"><Link className="link" href={`/${g.slug}/ferramentas/`}>Ver todas as ferramentas</Link></p>
      </section>
    </div>
  );
}
