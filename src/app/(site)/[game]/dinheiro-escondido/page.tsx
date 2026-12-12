import Link from "next/link";
import { SeguirCanal } from "@/components/SeguirCanal";
import { AppCta, Breadcrumbs, FaqList, JsonLd } from "@/components/ui";
import { TrackView } from "@/components/client";
import { Icon } from "@/components/Icon";
import { FaroDeGrana } from "@/components/ferramentas/grana-client";
import { CartaoFerramenta } from "@/components/ferramentas/ui";
import { getGames, getPublishedEntries } from "@/server/content";
import { getAchados } from "@/server/grana";
import { getAtividades } from "@/server/dinheiro";
import { getCofres } from "@/server/cofres";
import { appUrl } from "@/server/access";
import { requireGame } from "@/server/route-helpers";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";
import { abs } from "@/lib/site";
import { formatDate } from "@/lib/labels";
import { fmtDinheiro } from "@/lib/dinheiro";
import { regioesComPagina } from "@/lib/cofres";
import { capitulosComPagina, regioesComPaginaDeAchados } from "@/lib/grana";
import { EXEMPLOS_DE_ACHADO, faqDosAchados, panoramaDosAchados, plural, resumoDosAchados } from "@/lib/grana-texto";
import { convitesDoApp, ferramentas } from "@/lib/ferramentas";

export const revalidate = 600;
export async function generateStaticParams() { return (await getGames()).map((g) => ({ game: g.slug })); }

type Props = PageProps<"/[game]/dinheiro-escondido">;

export async function generateMetadata({ params }: Props) {
  const { game } = await params;
  const g = (await getGames()).find((x) => x.slug === game);
  if (!g) return {};
  const r = resumoDosAchados(await getAchados(g.slug));
  return pageMeta({
    title: `Dinheiro escondido no ${g.short_name}: onde achar, por região`, absoluteTitle: true,
    description: `Localizador de dinheiro escondido do ${g.short_name}: ${plural(r.total, "lugar", "lugares")} com dinheiro, cofres, mercadoria e itens valiosos, com região, requisito, valor relatado e selo de verificação. Marque o que já pegou e veja quanto falta.`,
    path: `/${g.slug}/dinheiro-escondido/`, noindex: r.total === 0,
  });
}

export default async function DinheiroEscondido({ params }: Props) {
  const { game } = await params;
  const path = `/${game}/dinheiro-escondido/`;
  const g = await requireGame(game, path);
  const [as, atividades, fichas, cofres] = await Promise.all([getAchados(g.slug), getAtividades(g.slug), getPublishedEntries(g.slug), getCofres(g.slug)]);
  const r = resumoDosAchados(as);
  const p = panoramaDosAchados(as);
  const regioes = regioesComPaginaDeAchados(as);
  const capitulos = capitulosComPagina(as);
  const cofresPorRegiao = new Set(regioesComPagina(cofres).map((x) => x.slug));
  const guia = (id: string) => { const e = fichas.find((x) => x.id === id); return e ? { titulo: e.title, url: `/${g.slug}/${e.category_slug}/${e.slug}/`, faq: e.faq as { q: string; a: string }[] } : null; };
  const guiaDinheiro = guia("gta6-0019");
  // A resposta sobre morrer vem do guia publicado, palavra por palavra: se o guia mudar, a resposta muda junto.
  const morte = guiaDinheiro?.faq.find((x) => /morr/i.test(x.q))?.a ?? null;
  const faq = faqDosAchados(as, { morte, kenton: Boolean(guiaDinheiro) });
  const somaveis = atividades.map((a) => a.id);
  const catalogado = as.reduce((s, a) => s + (a.valor ?? 0), 0);
  const crumbs = [{ name: "Início", href: "/" }, { name: g.short_name, href: `/${g.slug}/` }, { name: "Ferramentas", href: `/${g.slug}/ferramentas/` }, { name: "Dinheiro escondido" }];
  const outras = ["cofres", "dinheiro", "veiculos"].map((id) => ferramentas.find((f) => f.id === id)!).filter(Boolean);
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "CollectionPage", name: `Dinheiro escondido no ${g.short_name}`, url: abs(path), inLanguage: "pt-BR", dateModified: r.atualizado ?? undefined,
          about: { "@type": "VideoGame", name: "Grand Theft Auto VI" },
          mainEntity: { "@type": "ItemList", numberOfItems: as.length, itemListElement: as.map((a, i) => ({ "@type": "ListItem", position: i + 1, name: a.titulo, url: abs(a.url) })) } },
        faqLd(faq),
      ] }} />
      <TrackView event="tool_view" params={{ tool: "grana", placement: "ferramenta" }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-5 mb-5 max-w-3xl">
        <p className="label text-gold mb-3 inline-flex items-center gap-2"><Icon name="cash" size={16} />Ferramenta · Faro de Grana</p>
        <h1 className="text-[1.7rem] leading-[1.1] sm:text-5xl font-black">Dinheiro escondido no {g.short_name}: onde achar e o que ainda falta pegar.</h1>
        <p className="mt-3 sm:mt-4 sm:text-lg text-fg-muted">Tem dinheiro perdido por aí. Diga em que região você está e veja o que tem escondido por perto. São <strong className="text-fg">{plural(r.total, "achado catalogado", "achados catalogados")} pela nossa equipe em {plural(r.regioes, "região", "regiões")}</strong>: dinheiro, cofres, mercadoria e itens valiosos. {r.comValor} têm valor relatado, que somam <strong className="text-gold">até {fmtDinheiro(catalogado)}</strong>; nos outros {r.semValor}, nenhuma fonte diz quanto vale.</p>
        <p className="mt-2 text-sm text-fg-subtle">A soma é dos tetos relatados nas fichas, não todo o dinheiro do jogo.{r.atualizado && <> Atualizado em <time dateTime={r.atualizado}>{formatDate(r.atualizado)}</time>.</>} Guia não oficial, sem ligação com a Rockstar Games.</p>
      </header>

      <FaroDeGrana achados={as} game={g.slug} exemplos={EXEMPLOS_DE_ACHADO} appBase={(await appUrl()).replace(/\/$/, "")} somaveis={somaveis} />

      {(regioes.length > 0 || capitulos.length > 0) && (
        <section className="mt-14" aria-labelledby="h-recortes">
          <h2 id="h-recortes" className="text-2xl sm:text-3xl font-extrabold mb-2">Dinheiro escondido por região e por capítulo</h2>
          <p className="text-fg-muted mb-5 max-w-2xl">Atalhos para quem já sabe onde está. Só existe página para recorte com pelo menos três achados.</p>
          <ul className="flex flex-wrap gap-2.5">
            {regioes.map((x) => <li key={x.slug}><Link className="chip" href={`/${g.slug}/dinheiro-escondido/regiao/${x.slug}/`}><Icon name="pin" size={15} />{x.nome}<span className="opacity-60 text-xs">{x.total}</span></Link></li>)}
            {capitulos.map((x) => <li key={x.capitulo}><Link className="chip" href={`/${g.slug}/dinheiro-escondido/capitulo-${x.capitulo}/`}><Icon name="flag" size={15} />Capítulo {x.capitulo}<span className="opacity-60 text-xs">{x.total}</span></Link></li>)}
          </ul>
        </section>
      )}

      {p.maisPagam.length > 0 && (
        <section className="mt-14" aria-labelledby="h-ranking">
          <h2 id="h-ranking" className="text-2xl sm:text-3xl font-extrabold mb-2">Os lugares escondidos que mais pagam</h2>
          <p className="text-fg-muted mb-5 max-w-3xl">Só entram os achados em que alguma fonte dá o valor: {r.comValor} de {r.total}. O número é o teto relatado, não uma garantia. O que entrega a história ficou de fora desta tabela.</p>
          <div className="card overflow-x-auto">
            <table className="w-full text-[0.95rem] min-w-[34rem]">
              <thead><tr className="text-left text-fg-subtle"><th className="font-medium p-3">Achado</th><th className="font-medium p-3">Região</th><th className="font-medium p-3">Até</th><th className="font-medium p-3">Como vira dinheiro</th></tr></thead>
              <tbody>{p.maisPagam.map((a) => (
                <tr key={a.id} className="border-t border-ink-600">
                  <th scope="row" className="p-3 text-left font-semibold"><Link className="hover:text-pink" href={a.url}>{a.titulo}</Link></th>
                  <td className="p-3 text-fg-muted">{a.regiaoNome ?? "Não informada"}</td>
                  <td className="p-3 font-display font-black text-gold whitespace-nowrap">{fmtDinheiro(a.valor!)}</td>
                  <td className="p-3 text-fg-muted">{a.dependeDeVenda ? "Parte depende de vender" : "Dinheiro direto"}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}

      {p.semValor.length > 0 && (
        <section className="mt-14 max-w-3xl" aria-labelledby="h-semvalor">
          <h2 id="h-semvalor" className="text-2xl sm:text-3xl font-extrabold mb-2">Tem recompensa, mas ninguém informou o valor</h2>
          <p className="text-fg-muted mb-4">{plural(r.semValor, "achado tem", "achados têm")} recompensa registrada sem número em nenhuma fonte. Eles não valem zero: só não dá para pôr no ranking. Os mais confirmados:</p>
          <ul className="flex flex-col gap-1.5 list-disc pl-5">
            {p.semValor.map((a) => <li key={a.id}><Link className="link" href={a.url}>{a.titulo}</Link>{a.regiaoNome ? <span className="text-fg-muted"> · {a.regiaoNome}</span> : null}</li>)}
          </ul>
          <p className="mt-3 text-sm text-fg-subtle">Pegou um desses? Marque &quot;Peguei a recompensa&quot; e diga quanto veio: o número fica no seu aparelho e ajuda a sua conta.</p>
        </section>
      )}

      <section className="mt-14 max-w-3xl" aria-labelledby="h-tipos">
        <h2 id="h-tipos" className="text-2xl sm:text-3xl font-extrabold mb-3">O que o Faro de Grana chama de achado</h2>
        <p className="text-fg-muted">A classificação é do site, não do jogo. Ela sai do que cada ficha registra no campo de recompensa, por uma regra fixa:</p>
        <ul className="mt-3 flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
          {p.porTipo.map((x) => <li key={x.id}><strong className="text-fg">{x.nome}</strong> ({plural(x.total, "achado", "achados")}): {x.porque}</li>)}
        </ul>
        <p className="mt-3 text-fg-muted">{plural(p.lugares, "achado é lugar", "achados são lugares")} para ir e pegar; {plural(p.eventos, "é encontro, evento ou missão secundária", "são encontros, eventos ou missões secundárias")}. Em {p.dependemDeVenda} deles, parte da recompensa só vira dinheiro depois de vender.</p>
        <h3 className="mt-8 text-xl font-extrabold mb-2">Volta a aparecer?</h3>
        <p className="text-fg-muted">Em {plural(p.repetem, "ficha", "fichas")} a recompensa volta, em {p.unicos} é uma vez só e em {p.repeticaoDesconhecida} a ficha não diz. Onde volta, nenhuma fonte dá o prazo. Por isso a conta do que falta tira o que você já pegou, mesmo quando a ficha diz que volta: é você quem desmarca quando voltar no seu jogo.</p>
        <h3 className="mt-8 text-xl font-extrabold mb-2">Quão certo é o lugar</h3>
        <p className="text-fg-muted">{plural(p.porPrecisao.exato, "achado tem", "achados têm")} o ponto exato conferido, {p.porPrecisao.perto} têm lugar aproximado, {p.porPrecisao.regiao} só a região e {p.porPrecisao.semPino} ainda não têm ponto registrado. O site não mostra mapa do jogo: o caminho está escrito em cada ficha, por referência.</p>
        <h3 className="mt-8 text-xl font-extrabold mb-2">Em que parte da história cada um abre</h3>
        <ul className="flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
          {p.porCapitulo.map((c) => <li key={c.capitulo}><strong className="text-fg">{c.capitulo === 0 ? "Sem capítulo registrado na ficha" : `A partir do capítulo ${c.capitulo}`}:</strong> {plural(c.total, "achado", "achados")}.</li>)}
        </ul>
      </section>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-leia">
        <h2 id="h-leia" className="text-2xl sm:text-3xl font-extrabold mb-3">Para ir mais fundo</h2>
        <ul className="flex flex-col gap-2 list-disc pl-5">
          {guiaDinheiro && <li><Link className="link" href={guiaDinheiro.url}>{guiaDinheiro.titulo}</Link>: <span className="text-fg-muted">os trabalhos do começo e onde guardar o dinheiro.</span></li>}
          <li><Link className="link" href={`/${g.slug}/missoes-e-eventos/`}>Missões e eventos fora da história</Link>: <span className="text-fg-muted">o dinheiro que vem de roubo, encontro e missão secundária, com o que cada um exige.</span></li>
          <li><Link className="link" href={`/${g.slug}/codigos-de-cofres/`}>Códigos e senhas de cofres</Link>: <span className="text-fg-muted">achou o cofre? Falta só descobrir a combinação.</span></li>
          <li><Link className="link" href={`/${g.slug}/calculadora-de-dinheiro/`}>Calculadora de dinheiro</Link>: <span className="text-fg-muted">quanto falta para a sua meta e quanto cada achado adianta.</span></li>
          <li><Link className="link" href={`/${g.slug}/armas-secretas/`}>Localizador de armas secretas</Link>: <span className="text-fg-muted">muitos esconderijos guardam arma também.</span></li>
          <li><Link className="link" href={`/${g.slug}/carros-raros/`}>Localizador de carros raros</Link> e <Link className="link" href={`/${g.slug}/calculadora-de-venda-de-carros/`}>calculadora de venda</Link>: <span className="text-fg-muted">quando o tesouro tem quatro rodas.</span></li>
          <li><Link className="link" href={`/${g.slug}/dinheiro/`}>Todas as fichas de dinheiro do arquivo</Link> e <Link className="link" href={`/${g.slug}/perdiveis/`}>o que dá para perder</Link>.</li>
        </ul>
        {regioes.some((x) => cofresPorRegiao.has(x.slug)) && <p className="mt-4 text-fg-muted">Cofres por região: {regioes.filter((x) => cofresPorRegiao.has(x.slug)).map((x, i) => <span key={x.slug}>{i > 0 ? ", " : ""}<Link className="link" href={`/${g.slug}/codigos-de-cofres/regiao/${x.slug}/`}>{x.nome}</Link></span>)}.</p>}
      </section>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-faq">
        <h2 id="h-faq" className="text-2xl sm:text-3xl font-extrabold mb-5">Perguntas sobre dinheiro escondido</h2>
        <FaqList items={faq} />
        <p className="mt-4 text-sm text-fg-subtle">Como cada informação ganha o selo: <Link className="link" href="/metodologia/">veja como verificamos</Link>. Achou uma parada que ainda não apareceu aqui? <Link className="link" href="/enviar-descoberta/?assunto=dinheiro">Manda esse achado pra gente</Link>.</p>
      </section>

      <div className="mt-14"><AppCta cta={convitesDoApp.grana} placement="ferramenta_grana" video={false} /></div>

      <div className="mt-8"><SeguirCanal placement="ferramenta_grana" /></div>

      <section className="mt-14" aria-labelledby="h-outras">
        <h2 id="h-outras" className="text-2xl sm:text-3xl font-extrabold mb-5">Mais para o seu corre</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{outras.map((f) => <li key={f.id}><CartaoFerramenta f={f} game={g.slug} placement="ferramenta_grana_outras" /></li>)}</ul>
        <p className="mt-5"><Link className="link" href={`/${g.slug}/ferramentas/`}>Ver todas as ferramentas</Link></p>
      </section>
    </div>
  );
}
