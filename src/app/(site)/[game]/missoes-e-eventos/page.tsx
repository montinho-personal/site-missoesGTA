import Link from "next/link";
import { SeguirCanal } from "@/components/SeguirCanal";
import { AppCta, Breadcrumbs, FaqList, JsonLd } from "@/components/ui";
import { TrackView } from "@/components/client";
import { Icon } from "@/components/Icon";
import { CorreForaDoRadar } from "@/components/ferramentas/corres-client";
import { CartaoFerramenta } from "@/components/ferramentas/ui";
import { getGames } from "@/server/content";
import { getCorres } from "@/server/corres";
import { getAtividades } from "@/server/dinheiro";
import { appUrl } from "@/server/access";
import { requireGame } from "@/server/route-helpers";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";
import { abs } from "@/lib/site";
import { formatDate } from "@/lib/labels";
import { fmtDinheiro } from "@/lib/dinheiro";
import { regioesComPaginaDeCorres, tiposComPagina } from "@/lib/corres";
import { EXEMPLOS_DE_CORRE, faqDosCorres, panoramaDosCorres, plural, resumoDosCorres } from "@/lib/corres-texto";
import { convitesDoApp, ferramentas } from "@/lib/ferramentas";

export const revalidate = 600;
export async function generateStaticParams() { return (await getGames()).map((g) => ({ game: g.slug })); }

type Props = PageProps<"/[game]/missoes-e-eventos">;

export async function generateMetadata({ params }: Props) {
  const { game } = await params;
  const g = (await getGames()).find((x) => x.slug === game);
  if (!g) return {};
  const r = resumoDosCorres(await getCorres(g.slug));
  return pageMeta({
    title: `O que fazer no ${g.short_name} fora da história: missões e eventos`, absoluteTitle: true,
    description: `Localizador de missões secundárias, roubos, encontros e eventos aleatórios do ${g.short_name}: ${plural(r.total, "atividade", "atividades")} com região, requisito, recompensa e selo de verificação. Veja o que dá para fazer agora, sem spoiler.`,
    path: `/${g.slug}/missoes-e-eventos/`, noindex: r.total === 0,
  });
}

export default async function MissoesEEventos({ params }: Props) {
  const { game } = await params;
  const path = `/${game}/missoes-e-eventos/`;
  const g = await requireGame(game, path);
  const [cs, atividades] = await Promise.all([getCorres(g.slug), getAtividades(g.slug)]);
  const r = resumoDosCorres(cs);
  const p = panoramaDosCorres(cs);
  const regioes = regioesComPaginaDeCorres(cs);
  const tipos = tiposComPagina(cs);
  const faq = faqDosCorres(cs);
  const somaveis = atividades.map((a) => a.id);
  const crumbs = [{ name: "Início", href: "/" }, { name: g.short_name, href: `/${g.slug}/` }, { name: "Ferramentas", href: `/${g.slug}/ferramentas/` }, { name: "Missões e eventos" }];
  const outras = ["grana", "cofres", "veiculos"].map((id) => ferramentas.find((f) => f.id === id)!).filter(Boolean);
  // O JSON-LD não entrega o nome do que é spoiler de história: a lista estruturada fica só com o que pode aparecer num resultado de busca.
  const publicos = cs.filter((c) => c.spoiler !== "historia");
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "CollectionPage", name: `Missões secundárias e eventos do ${g.short_name}`, url: abs(path), inLanguage: "pt-BR", dateModified: r.atualizado ?? undefined,
          about: { "@type": "VideoGame", name: "Grand Theft Auto VI" },
          mainEntity: { "@type": "ItemList", numberOfItems: publicos.length, itemListElement: publicos.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.titulo, url: abs(c.url) })) } },
        faqLd(faq),
      ] }} />
      <TrackView event="tool_view" params={{ tool: "corres", placement: "ferramenta" }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-5 mb-5 max-w-3xl">
        <p className="label text-cyan mb-3 inline-flex items-center gap-2"><Icon name="radar" size={16} />Ferramenta · Corre Fora do Radar</p>
        <h1 className="text-[1.7rem] leading-[1.1] sm:text-5xl font-black">O que fazer no {g.short_name} fora da história: missões e eventos que o jogo não avisa.</h1>
        <p className="mt-3 sm:mt-4 sm:text-lg text-fg-muted">Tem muita coisa acontecendo fora do radar. Descreva o que você viu ou diga onde está na história e veja o que dá para fazer agora. São <strong className="text-fg">{plural(r.total, "atividade catalogada", "atividades catalogadas")} pela nossa equipe em {plural(r.regioes, "região", "regiões")}</strong>: {p.porTipo.map((t) => `${t.total} ${(t.total === 1 ? t.nome : t.plural).toLowerCase()}`).join(", ")}.</p>
        <p className="mt-2 text-sm text-fg-subtle">Não é tudo o que o jogo tem: é o que já apuramos, {r.confirmados} com selo de testado ou confirmado.{r.atualizado && <> Atualizado em <time dateTime={r.atualizado}>{formatDate(r.atualizado)}</time>.</>} Guia não oficial, sem ligação com a Rockstar Games.</p>
      </header>

      <CorreForaDoRadar corres={cs} game={g.slug} exemplos={EXEMPLOS_DE_CORRE} appBase={(await appUrl()).replace(/\/$/, "")} somaveis={somaveis} />

      {(regioes.length > 0 || tipos.length > 0) && (
        <section className="mt-14" aria-labelledby="h-recortes">
          <h2 id="h-recortes" className="text-2xl sm:text-3xl font-extrabold mb-2">Missões e eventos por tipo e por região</h2>
          <p className="text-fg-muted mb-5 max-w-2xl">Atalhos para quem já sabe o que procura. Só existe página para recorte com pelo menos três atividades.</p>
          <ul className="flex flex-wrap gap-2.5">
            {tipos.map((x) => <li key={x.tipo}><Link className="chip" href={`/${g.slug}/missoes-e-eventos/${x.slug}/`}><Icon name={x.icone} size={15} />{x.plural}<span className="opacity-60 text-xs">{x.total}</span></Link></li>)}
            {regioes.map((x) => <li key={x.slug}><Link className="chip" href={`/${g.slug}/missoes-e-eventos/regiao/${x.slug}/`}><Icon name="pin" size={15} />{x.nome}<span className="opacity-60 text-xs">{x.total}</span></Link></li>)}
          </ul>
        </section>
      )}

      <section className="mt-14 max-w-3xl" aria-labelledby="h-tipos">
        <h2 id="h-tipos" className="text-2xl sm:text-3xl font-extrabold mb-3">Missão secundária, evento ou encontro: como o site separa</h2>
        <p className="text-fg-muted">A classificação é do site, não do jogo. Ela sai do que cada ficha registra, por uma regra fixa:</p>
        <ul className="mt-3 flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
          {p.porTipo.map((x) => <li key={x.id}><strong className="text-fg">{x.nome}</strong> ({plural(x.total, "ficha", "fichas")}): {x.porque}</li>)}
        </ul>
        <h3 className="mt-8 text-xl font-extrabold mb-2">Como o site decide se dá para fazer agora</h3>
        <p className="text-fg-muted">Cada ficha tem requisito de capítulo, de personagem ou de outra atividade. Você informa o seu capítulo e com quem está jogando, e o site compara. Requisito que a ficha não registra continua como <strong className="text-fg">desconhecido</strong>: não vira &quot;liberado&quot; nem &quot;bloqueado&quot;. Hoje, {plural(p.semRequisitoRegistrado, "atividade não tem", "atividades não têm")} requisito registrado e {p.comPersonagem} pedem um personagem.</p>
        <h3 className="mt-8 text-xl font-extrabold mb-2">Evento aleatório não é ponto fixo</h3>
        <p className="text-fg-muted">{plural(p.semPontoFixo, "atividade do arquivo não tem", "atividades do arquivo não têm")} lugar certo: a ficha diz onde já foi vista. Nenhuma fonte dá a chance de aparecer, e o site não inventa uma. Não aparecer numa visita é esperado.</p>
        <h3 className="mt-8 text-xl font-extrabold mb-2">Dá para repetir?</h3>
        <p className="text-fg-muted">Em {plural(p.repetem, "ficha", "fichas")} a atividade volta, em {p.unicos} é uma vez só e em {p.repeticaoDesconhecida} a ficha não diz. Onde volta, nenhuma fonte dá o prazo.</p>
        <h3 className="mt-8 text-xl font-extrabold mb-2">Em que parte da história cada uma abre</h3>
        <ul className="flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
          {p.porCapitulo.map((c) => <li key={c.capitulo}><strong className="text-fg">{c.capitulo === 0 ? "Sem capítulo registrado na ficha" : `A partir do capítulo ${c.capitulo}`}:</strong> {plural(c.total, "atividade", "atividades")}.</li>)}
        </ul>
      </section>

      {p.perdiveis.length > 0 && (
        <section className="mt-14 max-w-3xl" aria-labelledby="h-perdiveis">
          <h2 id="h-perdiveis" className="text-2xl sm:text-3xl font-extrabold mb-2">Antes de avançar: o que a ficha diz que dá para perder</h2>
          <p className="text-fg-muted mb-4">Sem alarme: só entra aqui o que tem ficha dizendo que some. O que entrega a história ficou de fora desta lista.</p>
          <ul className="flex flex-col gap-1.5 list-disc pl-5">
            {p.perdiveis.map((c) => <li key={c.id}><Link className="link" href={c.url}>{c.titulo}</Link>{c.regiaoNome ? <span className="text-fg-muted"> · {c.regiaoNome}</span> : null}</li>)}
          </ul>
          <p className="mt-4"><Link className="link" href={`/${g.slug}/perdiveis/`}>Ver tudo o que dá para perder no {g.short_name}, com itens e veículos</Link></p>
        </section>
      )}

      {p.maisPagam.length > 0 && (
        <section className="mt-14" aria-labelledby="h-ranking">
          <h2 id="h-ranking" className="text-2xl sm:text-3xl font-extrabold mb-2">As missões e os eventos que mais pagam</h2>
          <p className="text-fg-muted mb-5 max-w-3xl">Só entram as atividades em que alguma fonte dá o valor. O número é o teto relatado, não uma garantia. Não calculamos lucro por hora: nenhuma ficha registra quanto tempo cada uma leva.</p>
          <div className="card overflow-x-auto">
            <table className="w-full text-[0.95rem] min-w-[34rem]">
              <thead><tr className="text-left text-fg-subtle"><th className="font-medium p-3">Atividade</th><th className="font-medium p-3">Tipo</th><th className="font-medium p-3">Região</th><th className="font-medium p-3">Até</th></tr></thead>
              <tbody>{p.maisPagam.map((c) => (
                <tr key={c.id} className="border-t border-ink-600">
                  <th scope="row" className="p-3 text-left font-semibold"><Link className="hover:text-pink" href={c.url}>{c.titulo}</Link></th>
                  <td className="p-3 text-fg-muted">{p.porTipo.find((t) => t.id === c.tipo)?.nome}</td>
                  <td className="p-3 text-fg-muted">{c.regiaoNome ?? "Não informada"}</td>
                  <td className="p-3 font-display font-black text-gold whitespace-nowrap">{fmtDinheiro(c.valor!)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <p className="mt-4 text-fg-muted">Quer saber quanto isso adianta a sua meta? <Link className="link" href={`/${g.slug}/calculadora-de-dinheiro/`}>Abra a calculadora de dinheiro</Link>. Para lugares com dinheiro sem missão nenhuma, veja o <Link className="link" href={`/${g.slug}/dinheiro-escondido/`}>localizador de dinheiro escondido</Link>.</p>
        </section>
      )}

      <section className="mt-14 max-w-3xl" aria-labelledby="h-leia">
        <h2 id="h-leia" className="text-2xl sm:text-3xl font-extrabold mb-3">Para ir mais fundo</h2>
        <ul className="flex flex-col gap-2 list-disc pl-5">
          <li><Link className="link" href={`/${g.slug}/missoes-secretas/`}>Missões secretas do {g.short_name}</Link>: <span className="text-fg-muted">todas as fichas da categoria, com onde ficam e como ativar.</span></li>
          <li><Link className="link" href={`/${g.slug}/perdiveis/`}>O que dá para perder</Link>: <span className="text-fg-muted">confira antes de fechar o capítulo.</span></li>
          <li><Link className="link" href={`/${g.slug}/codigos-de-cofres/`}>Códigos e senhas de cofres</Link>: <span className="text-fg-muted">a missão acabou num cofre? A combinação está aqui.</span></li>
          <li><Link className="link" href={`/${g.slug}/carros-raros/`}>Localizador de carros raros</Link>: <span className="text-fg-muted">quando a recompensa tem quatro rodas.</span></li>
          <li><Link className="link" href={`/${g.slug}/armas-secretas/`}>Localizador de armas secretas</Link>: <span className="text-fg-muted">quando a recompensa é uma arma, e as que dá para perder.</span></li>
        </ul>
      </section>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-faq">
        <h2 id="h-faq" className="text-2xl sm:text-3xl font-extrabold mb-5">Perguntas sobre missões secundárias e eventos</h2>
        <FaqList items={faq} />
        <p className="mt-4 text-sm text-fg-subtle">Como cada informação ganha o selo: <Link className="link" href="/metodologia/">veja como verificamos</Link>. Encontrou uma missão que ainda não está aqui? <Link className="link" href="/enviar-descoberta/?assunto=missao">Manda esse achado pra gente</Link>.</p>
      </section>

      <div className="mt-14"><AppCta cta={convitesDoApp.corres} placement="ferramenta_corres" video={false} /></div>

      <div className="mt-8"><SeguirCanal placement="ferramenta_corres" /></div>

      <section className="mt-14" aria-labelledby="h-outras">
        <h2 id="h-outras" className="text-2xl sm:text-3xl font-extrabold mb-5">Mais para o seu corre</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{outras.map((f) => <li key={f.id}><CartaoFerramenta f={f} game={g.slug} placement="ferramenta_corres_outras" /></li>)}</ul>
        <p className="mt-5"><Link className="link" href={`/${g.slug}/ferramentas/`}>Ver todas as ferramentas</Link></p>
      </section>
    </div>
  );
}
