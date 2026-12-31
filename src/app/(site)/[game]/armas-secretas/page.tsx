import Link from "next/link";
import { QualENaVidaReal } from "@/components/CarroReal";
import { SeguirCanal } from "@/components/SeguirCanal";
import { AppCta, Breadcrumbs, FaqList, JsonLd } from "@/components/ui";
import { TrackView } from "@/components/client";
import { Icon } from "@/components/Icon";
import { ArsenalEscondido } from "@/components/ferramentas/armas-client";
import { CartaoFerramenta } from "@/components/ferramentas/ui";
import { getGames, getPublishedEntries } from "@/server/content";
import { getArsenal } from "@/server/armas";
import { appUrl } from "@/server/access";
import { requireGame } from "@/server/route-helpers";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";
import { abs } from "@/lib/site";
import { formatDate } from "@/lib/labels";
import { doCapitulo, MIN_POR_RECORTE, regioesComPaginaDeArmas, tiposComPagina } from "@/lib/armas";
import { EXEMPLOS_DE_ARMA, faqDoArsenal, panoramaDoArsenal, plural, resumoDoArsenal } from "@/lib/armas-texto";
import { convitesDoApp, ferramentas } from "@/lib/ferramentas";

export const revalidate = 600;
export async function generateStaticParams() { return (await getGames()).map((g) => ({ game: g.slug })); }

type Props = PageProps<"/[game]/armas-secretas">;

export async function generateMetadata({ params }: Props) {
  const { game } = await params;
  const g = (await getGames()).find((x) => x.slug === game);
  if (!g) return {};
  const r = resumoDoArsenal(await getArsenal(g.slug));
  return pageMeta({
    title: `Armas secretas e únicas no ${g.short_name}: onde achar`, absoluteTitle: true,
    description: `Localizador de armas do ${g.short_name}: ${plural(r.total, "lugar com arma", "lugares com arma")}, ${r.unicas} com arma única, por tipo, região e capítulo, com o que precisa, o que dá para perder e o selo de verificação. Marque o que já pegou.`,
    path: `/${g.slug}/armas-secretas/`, noindex: r.total === 0,
  });
}

export default async function ArmasSecretas({ params }: Props) {
  const { game } = await params;
  const path = `/${game}/armas-secretas/`;
  const g = await requireGame(game, path);
  const [as, fichas] = await Promise.all([getArsenal(g.slug), getPublishedEntries(g.slug)]);
  const r = resumoDoArsenal(as);
  const p = panoramaDoArsenal(as);
  const faq = faqDoArsenal(as);
  const regioes = regioesComPaginaDeArmas(as);
  const tipos = tiposComPagina(as);
  const cap1 = doCapitulo(as, 1).length >= MIN_POR_RECORTE;
  const ids = new Set(as.map((a) => a.id));
  const tags = Object.fromEntries(fichas.filter((f) => ids.has(f.id)).map((f) => [f.id, f.tags]));
  const crumbs = [{ name: "Início", href: "/" }, { name: g.short_name, href: `/${g.slug}/` }, { name: "Ferramentas", href: `/${g.slug}/ferramentas/` }, { name: "Armas secretas" }];
  const outras = ["grana", "cofres", "corres"].map((id) => ferramentas.find((f) => f.id === id)!).filter(Boolean);
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "CollectionPage", name: `Armas secretas e únicas no ${g.short_name}`, url: abs(path), inLanguage: "pt-BR", dateModified: r.atualizado ?? undefined,
          about: { "@type": "VideoGame", name: "Grand Theft Auto VI" },
          mainEntity: { "@type": "ItemList", numberOfItems: as.length, itemListElement: as.filter((a) => a.spoiler !== "historia").map((a, i) => ({ "@type": "ListItem", position: i + 1, name: a.titulo, url: abs(a.url) })) } },
        faqLd(faq),
      ] }} />
      <TrackView event="tool_view" params={{ tool: "armas", placement: "ferramenta" }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-5 mb-5 max-w-3xl">
        <p className="label text-gold mb-3 inline-flex items-center gap-2"><Icon name="target" size={16} />Ferramenta · Arsenal Escondido</p>
        <h1 className="text-[1.7rem] leading-[1.1] sm:text-5xl font-black">Armas secretas no {g.short_name}: onde achar as únicas e o que dá para perder.</h1>
        <p className="mt-3 sm:mt-4 sm:text-lg text-fg-muted">Quer chegar armado sem gastar na loja? São <strong className="text-fg">{plural(r.total, "lugar com arma catalogado", "lugares com arma catalogados")} pela nossa equipe em {plural(r.regioes, "região", "regiões")}</strong>. Em {r.unicas} a ficha fala em arma única, em {r.silenciadas} em silenciador{r.perdiveis > 0 ? <>, e <strong className="text-orange">{plural(r.perdiveis, "dá", "dão")} para perder</strong> se você avançar na história</> : ""}.</p>
        <p className="mt-2 text-sm text-fg-subtle">Não é a lista de todas as armas do jogo: é o que já apuramos, com fonte.{r.atualizado && <> Atualizado em <time dateTime={r.atualizado}>{formatDate(r.atualizado)}</time>.</>} Guia não oficial, sem ligação com a Rockstar Games.</p>
      </header>

      <ArsenalEscondido armas={as} tags={tags} game={g.slug} exemplos={EXEMPLOS_DE_ARMA} appBase={(await appUrl()).replace(/\/$/, "")} />
      <div className="mt-10"><QualENaVidaReal tipo="armas" game={g.slug} placement="armas_secretas" /></div>

      {(tipos.length > 0 || regioes.length > 0 || cap1) && (
        <section className="mt-14" aria-labelledby="h-recortes">
          <h2 id="h-recortes" className="text-2xl sm:text-3xl font-extrabold mb-2">Armas por tipo, por região e no começo do jogo</h2>
          <p className="text-fg-muted mb-5 max-w-2xl">Atalhos para quem já sabe o que quer. Só existe página para recorte com pelo menos três lugares.</p>
          <ul className="flex flex-wrap gap-2.5">
            {cap1 && <li><Link className="chip" href={`/${g.slug}/armas-secretas/capitulo-1/`}><Icon name="flag" size={15} />No começo (capítulo 1)<span className="opacity-60 text-xs">{r.capitulo1}</span></Link></li>}
            {tipos.map((x) => <li key={x.slug}><Link className="chip" href={`/${g.slug}/armas-secretas/${x.slug}/`}><Icon name="target" size={15} />{x.nome}<span className="opacity-60 text-xs">{x.total}</span></Link></li>)}
            {regioes.map((x) => <li key={x.slug}><Link className="chip" href={`/${g.slug}/armas-secretas/regiao/${x.slug}/`}><Icon name="pin" size={15} />{x.nome}<span className="opacity-60 text-xs">{x.total}</span></Link></li>)}
          </ul>
        </section>
      )}

      {p.perdiveis.length > 0 && (
        <section className="mt-14 max-w-3xl" aria-labelledby="h-perdiveis">
          <h2 id="h-perdiveis" className="text-2xl sm:text-3xl font-extrabold mb-2">Armas que dá para perder</h2>
          <p className="text-fg-muted mb-4">A fonte diz que estas podem ficar para trás se você avançar na história. Pegue antes de fechar o capítulo. Onde a ficha não diz nada, não afirmamos que dá nem que não dá.</p>
          <ul className="flex flex-col gap-1.5 list-disc pl-5">{p.perdiveis.map((a) => <li key={a.id}><Link className="link" href={a.url}>{a.titulo}</Link>{a.perdivelTexto ? <span className="text-fg-muted"> · {a.perdivelTexto}</span> : null}</li>)}</ul>
          <p className="mt-3 text-sm"><Link className="link" href={`/${g.slug}/perdiveis/`}>Tudo o que dá para perder, não só armas</Link></p>
        </section>
      )}

      {p.silenciadas.length > 0 && (
        <section className="mt-14 max-w-3xl" aria-labelledby="h-silenciador">
          <h2 id="h-silenciador" className="text-2xl sm:text-3xl font-extrabold mb-2">Armas com silenciador</h2>
          <p className="text-fg-muted mb-4">Em {plural(p.silenciadas.length, "ficha", "fichas")} a recompensa fala em arma silenciada, com silenciador ou supressor:</p>
          <ul className="flex flex-col gap-1.5 list-disc pl-5">{p.silenciadas.map((a) => <li key={a.id}><Link className="link" href={a.url}>{a.titulo}</Link>{a.regiaoNome ? <span className="text-fg-muted"> · {a.regiaoNome}</span> : null}</li>)}</ul>
        </section>
      )}

      <section className="mt-14 max-w-3xl" aria-labelledby="h-regra">
        <h2 id="h-regra" className="text-2xl sm:text-3xl font-extrabold mb-3">Como o Arsenal Escondido classifica</h2>
        <p className="text-fg-muted">A classificação é do site, não do jogo. Ela sai do que cada ficha registra no campo de recompensa, por uma regra fixa de palavras:</p>
        <ul className="mt-3 flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
          {p.porTipo.map((x) => <li key={x.id}><strong className="text-fg">{x.plural}</strong> ({plural(x.total, "lugar", "lugares")}): {x.porque}</li>)}
        </ul>
        <p className="mt-3 text-fg-muted">&quot;Única&quot;, &quot;com silenciador&quot; e &quot;dourada&quot; só aparecem quando a ficha escreve isso. Um lugar pode ter mais de uma arma e mais de um tipo. Não há dano nem estatística: o arquivo não tem esse dado, e ranking de &quot;melhor arma&quot; sem dado seria chute.</p>
        <h3 className="mt-8 text-xl font-extrabold mb-2">Quão certo é o lugar</h3>
        <p className="text-fg-muted">{plural(p.porPrecisao.exato, "lugar tem", "lugares têm")} o ponto exato conferido, {p.porPrecisao.perto} têm lugar aproximado, {p.porPrecisao.regiao} só a região e {p.porPrecisao.semPino} ainda não têm ponto registrado.{p.incertas > 0 ? ` Em ${p.incertas}, parte do que a ficha lista vem de uma fonte só, e o cartão avisa.` : ""} O site não mostra mapa do jogo: o caminho está escrito em cada ficha, por referência.</p>
        <h3 className="mt-8 text-xl font-extrabold mb-2">Em que parte da história cada uma abre</h3>
        <ul className="flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
          {p.porCapitulo.map((c) => <li key={c.capitulo}><strong className="text-fg">{c.capitulo === 0 ? "Sem capítulo registrado na ficha" : `A partir do capítulo ${c.capitulo}`}:</strong> {plural(c.total, "lugar", "lugares")}.</li>)}
        </ul>
      </section>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-leia">
        <h2 id="h-leia" className="text-2xl sm:text-3xl font-extrabold mb-3">Aproveite a viagem</h2>
        <ul className="flex flex-col gap-2 list-disc pl-5">
          <li><Link className="link" href={`/${g.slug}/comparar-armas/`}>Comparador de armas</Link>: <span className="text-fg-muted">ponha até três lado a lado e veja dano, precisão, manejo e alcance.</span></li>
          {p.comDinheiro > 0 && <li><Link className="link" href={`/${g.slug}/dinheiro-escondido/`}>Dinheiro escondido</Link>: <span className="text-fg-muted">em {plural(p.comDinheiro, "lugar com arma", "lugares com arma")} tem dinheiro, cofre ou item valioso também.</span></li>}
          {p.comCodigo > 0 && <li><Link className="link" href={`/${g.slug}/codigos-de-cofres/`}>Códigos e senhas de cofres</Link>: <span className="text-fg-muted">{plural(p.comCodigo, "lugar tem", "lugares têm")} cofre com código conhecido.</span></li>}
          {p.comVeiculo > 0 && <li><Link className="link" href={`/${g.slug}/carros-raros/`}>Localizador de carros raros</Link>: <span className="text-fg-muted">em {plural(p.comVeiculo, "lugar", "lugares")} tem veículo para levar.</span></li>}
          <li><Link className="link" href={`/${g.slug}/missoes-e-eventos/`}>Missões e eventos fora da história</Link>: <span className="text-fg-muted">algumas armas vêm de encontro ou missão secundária.</span></li>
          <li><Link className="link" href={`/${g.slug}/armas-e-itens/`}>Todas as fichas de armas e itens do arquivo</Link>.</li>
        </ul>
      </section>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-faq">
        <h2 id="h-faq" className="text-2xl sm:text-3xl font-extrabold mb-5">Perguntas sobre armas secretas</h2>
        <FaqList items={faq} />
        <p className="mt-4 text-sm text-fg-subtle">Como cada informação ganha o selo: <Link className="link" href="/metodologia/">veja como verificamos</Link>. Achou uma arma que ainda não apareceu aqui? <Link className="link" href="/enviar-descoberta/?assunto=armas">Manda pra gente</Link>.</p>
      </section>

      <div className="mt-14"><AppCta cta={convitesDoApp.armas} placement="ferramenta_armas" video={false} /></div>

      <div className="mt-8"><SeguirCanal placement="ferramenta_armas" /></div>

      <section className="mt-14" aria-labelledby="h-outras">
        <h2 id="h-outras" className="text-2xl sm:text-3xl font-extrabold mb-5">Mais para o seu corre</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{outras.map((f) => <li key={f.id}><CartaoFerramenta f={f} game={g.slug} placement="ferramenta_armas_outras" /></li>)}</ul>
        <p className="mt-5"><Link className="link" href={`/${g.slug}/ferramentas/`}>Ver todas as ferramentas</Link></p>
      </section>
    </div>
  );
}
