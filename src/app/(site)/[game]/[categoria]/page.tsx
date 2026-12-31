import Link from "next/link";
import Markdown from "react-markdown";
import { QualENaVidaReal } from "@/components/CarroReal";
import { Explorer } from "@/components/Explorer";
import { AppCta, Breadcrumbs, FaqList, JsonLd } from "@/components/ui";
import { tiposDeVeiculo } from "@/lib/tipo-veiculo";
import { SeguirCanal } from "@/components/SeguirCanal";
import { Icon } from "@/components/Icon";
import { ConviteFerramenta } from "@/components/ferramentas/ui";
import { MiniCalculadora } from "@/components/ferramentas/dinheiro-client";
import { ferramentasDaCategoria } from "@/lib/ferramentas";
import { getCategories, getCtas, getGames, getPublishedEntries, toCard } from "@/server/content";
import { notFoundOrRedirect, requireGame } from "@/server/route-helpers";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";
import { abs } from "@/lib/site";
import { categoryFaq } from "@/lib/seo-entry";
import { getApprovedTipVideos } from "@/server/tips";
import { TIP_THEMES, platformName, themeOf, thumbUrl } from "@/lib/video-url";

export const revalidate = 600;
export async function generateStaticParams() {
  const out: { game: string; categoria: string }[] = [];
  for (const g of await getGames()) for (const c of await getCategories(g.slug)) out.push({ game: g.slug, categoria: c.slug });
  return out;
}

export async function generateMetadata({ params }: PageProps<"/[game]/[categoria]">) {
  const { game, categoria } = await params;
  const c = (await getCategories(game)).find((x) => x.slug === categoria);
  if (!c) return {};
  return pageMeta({ title: c.seo_title || `${c.name} de GTA 6`, description: c.seo_description || c.description, path: `/${game}/${c.slug}/` });
}

export default async function CategoryPage({ params }: PageProps<"/[game]/[categoria]">) {
  const { game, categoria } = await params;
  const path = `/${game}/${categoria}/`;
  const g = await requireGame(game, path);
  const categories = await getCategories(g.slug);
  const c = categories.find((x) => x.slug === categoria);
  if (!c) await notFoundOrRedirect(path);
  const cat = c!;
  const [all, ctas, tipVideos] = await Promise.all([getPublishedEntries(g.slug), getCtas(), getApprovedTipVideos()]);
  const inCat = all.filter((e) => e.category_id === cat.id);
  const cards = inCat.map((e) => (cat.slug === "veiculos" ? { ...toCard(e), vtipos: tiposDeVeiculo(e.title, e.reward) } : toCard(e)));
  const faq = [...cat.faq, ...categoryFaq(cat.name, inCat)];
  const crumbs = [{ name: "Início", href: "/" }, { name: g.short_name, href: `/${g.slug}/` }, { name: cat.name }];
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "CollectionPage", name: cat.seo_title || cat.name, description: cat.description, url: abs(path), inLanguage: "pt-BR",
          mainEntity: { "@type": "ItemList", numberOfItems: cards.length, itemListElement: cards.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.title, url: abs(x.url) })) } },
        ...(faq.length ? [faqLd(faq)] : []),
      ] }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-6 mb-8 max-w-3xl">
        <p className="label text-cyan mb-3 inline-flex items-center gap-2"><Icon name={cat.icon} size={16} />{cat.tagline}</p>
        <h1 className="text-4xl sm:text-5xl font-black">{cat.name} de {g.short_name}</h1>
        <div className="prose mt-4 text-lg text-fg-muted"><Markdown>{cat.intro_md || cat.description}</Markdown></div>
      </header>

      {/* Treino de Leonida: as dicas organizadas por tema, com os vídeos aprovados de cada uma. */}
      {cat.slug === "dicas" && (
        <section aria-labelledby="h-treino" className="mb-12">
          <p className="label text-pink">Treino de Leonida</p>
          <h2 id="h-treino" className="text-2xl sm:text-3xl font-extrabold mt-1">Aprende vendo, joga melhor.</h2>
          <p className="mt-2 text-fg-muted max-w-2xl">Os vídeos curtos de quem manja, organizados por tema, com o crédito de cada criador. A gente escreve o resumo e o passo a passo; o resto é treino, mano.</p>
          <nav aria-label="Temas" className="mt-4 flex flex-wrap gap-2">{TIP_THEMES.map((t) => <a key={t.key} href={`#tema-${t.key}`} className="chip">{t.name}</a>)}</nav>
          <div className="mt-6 flex flex-col gap-8">
            {TIP_THEMES.map((t) => {
              const list = inCat.filter((e) => themeOf(e.tags) === t.key);
              return (
                <div key={t.key} id={`tema-${t.key}`} className="scroll-mt-24">
                  <h3 className="font-display text-xl font-bold">{t.name}</h3>
                  {list.length === 0 ? <p className="mt-2 text-fg-subtle">Em preparação: os vídeos deste tema estão passando pela nossa revisão.</p> : (
                    <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {list.map((e) => {
                        const vids = tipVideos.get(e.id) ?? [];
                        const yt = vids.find((v) => v.platform === "youtube");
                        const th = yt ? thumbUrl({ platform: "youtube", id: yt.video_id }) : null;
                        return (
                          <li key={e.id}><Link href={`/${g.slug}/${cat.slug}/${e.slug}/`} className="card flex gap-3 p-3 no-underline hover:border-violet/60">
                            <span className="relative w-16 shrink-0 aspect-[9/16] overflow-hidden rounded-lg bg-ink-900 grid place-items-center">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              {th ? <img src={th} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" /> : <Icon name="eye" size={20} className="text-violet" />}
                            </span>
                            <span className="min-w-0"><span className="block font-semibold leading-snug">{e.title}</span>
                              <span className="mt-1 block text-sm text-fg-muted">{vids.length ? `${vids.length} ${vids.length === 1 ? "vídeo" : "vídeos"} · ${[...new Set(vids.map((v) => platformName[v.platform]))].join(" e ")}` : "Passo a passo em texto"}</span></span>
                          </Link></li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {(cat.slug === "veiculos" || cat.slug === "armas-e-itens") && <div className="mb-10"><QualENaVidaReal tipo={cat.slug === "veiculos" ? "veiculos" : "armas"} game={g.slug} placement={`categoria_${cat.slug}`} /></div>}

      <Explorer entries={cards} show={["region", "rewardType", "status", "character"]} tiposVeiculo={cat.slug === "veiculos"} />

      {/* Ferramentas que combinam com esta categoria (catálogo em src/lib/ferramentas.ts). */}
      {ferramentasDaCategoria(cat.slug).sort((a, b) => Number(b.finalidade === cat.slug) - Number(a.finalidade === cat.slug) || Number(b.id === "corres") - Number(a.id === "corres") || Number(b.id === "armas") - Number(a.id === "armas")).map((f) => <div key={f.id} className="mt-12">{f.id === "dinheiro" ? <MiniCalculadora game={g.slug} placement="categoria" context={cat.slug} /> : <ConviteFerramenta f={f} game={g.slug} placement="categoria" context={cat.slug} />}</div>)}

      <div className="mt-12"><AppCta cta={ctas[cat.cta_key ?? "padrao"] ?? ctas.padrao} placement="category" context={cat.slug} /></div>
      <div className="mt-10"><SeguirCanal context={cat.slug} placement="categoria" /></div>

      {faq.length > 0 && (
        <section className="mt-14" aria-labelledby="h-faq">
          <h2 id="h-faq" className="text-2xl sm:text-3xl font-extrabold mb-5">Perguntas frequentes sobre {cat.name.toLowerCase()} de {g.short_name}</h2>
          <FaqList items={faq} />
        </section>
      )}

      <section className="mt-10 card p-5 sm:p-6 max-w-3xl" aria-labelledby="h-fontes">
        <h2 id="h-fontes" className="label text-fg-subtle">Fontes e como checamos</h2>
        <p className="mt-2 text-fg-muted">Cada ficha lista as próprias fontes. As informações oficiais do jogo estão no <a className="link" href="https://www.rockstargames.com/VI" target="_blank" rel="noopener">site oficial de GTA VI, da Rockstar Games</a>. Para entender os selos, veja <Link className="link" href="/metodologia/">como decidimos o status de cada descoberta</Link>. Este é um guia não oficial, sem ligação com a Rockstar Games.</p>
      </section>

      <nav className="mt-14" aria-labelledby="h-outras">
        <h2 id="h-outras" className="label text-fg-subtle mb-3">Outras categorias</h2>
        <div className="flex flex-wrap gap-2.5">
          {categories.filter((x) => x.id !== cat.id).map((x) => <Link key={x.id} href={`/${g.slug}/${x.slug}/`} className="chip"><Icon name={x.icon} size={15} />{x.name}</Link>)}
        </div>
      </nav>
    </div>
  );
}
