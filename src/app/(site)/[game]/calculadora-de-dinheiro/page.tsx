import Link from "next/link";
import { AppCta, Breadcrumbs, FaqList, JsonLd } from "@/components/ui";
import { TrackView } from "@/components/client";
import { Icon } from "@/components/Icon";
import { CalculadoraDeDinheiro } from "@/components/ferramentas/dinheiro-client";
import { CartaoFerramenta } from "@/components/ferramentas/ui";
import { getGames, getPublishedEntries } from "@/server/content";
import { getAtividades } from "@/server/dinheiro";
import { requireGame } from "@/server/route-helpers";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";
import { abs } from "@/lib/site";
import { faqDoDinheiro } from "@/lib/dinheiro-texto";
import { convitesDoApp, ferramentas } from "@/lib/ferramentas";

export const revalidate = 600;
export async function generateStaticParams() { return (await getGames()).map((g) => ({ game: g.slug })); }

type Props = PageProps<"/[game]/calculadora-de-dinheiro">;

export async function generateMetadata({ params }: Props) {
  const { game } = await params;
  const g = (await getGames()).find((x) => x.slug === game);
  if (!g) return {};
  return pageMeta({
    title: `Calculadora de dinheiro ${g.short_name}: planeje seus ganhos`, absoluteTitle: true,
    description: `Diga quanto você tem e quanto quer juntar no ${g.short_name}. A calculadora mostra quanto falta, o tempo de jogo, as sessões e o que rende mais entre as atividades verificadas. Sem cadastro.`,
    path: `/${g.slug}/calculadora-de-dinheiro/`,
  });
}

export default async function CalculadoraDeDinheiroPage({ params }: Props) {
  const { game } = await params;
  const path = `/${game}/calculadora-de-dinheiro/`;
  const g = await requireGame(game, path);
  const atividades = await getAtividades(g.slug);
  const faq = faqDoDinheiro(atividades);
  const regioes = [...new Map(atividades.filter((a) => a.regiao && a.regiaoNome).map((a) => [a.regiao!, { slug: a.regiao!, nome: a.regiaoNome! }])).values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const guias = (await getPublishedEntries(g.slug)).filter((e) => e.kind === "guia" && e.category_slug === "dinheiro").slice(0, 3);
  const crumbs = [{ name: "Início", href: "/" }, { name: g.short_name, href: `/${g.slug}/` }, { name: "Ferramentas", href: `/${g.slug}/ferramentas/` }, { name: "Calculadora de dinheiro" }];
  const outras = ferramentas.filter((f) => f.id !== "dinheiro" && f.status === "disponivel").slice(0, 3);
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "WebApplication", name: `Calculadora de dinheiro ${g.short_name}`, url: abs(path), inLanguage: "pt-BR", applicationCategory: "GameApplication", operatingSystem: "Qualquer navegador",
          offers: { "@type": "Offer", price: 0, priceCurrency: "BRL" }, about: { "@type": "VideoGame", name: "Grand Theft Auto VI" } },
        faqLd(faq),
      ] }} />
      <TrackView event="tool_view" params={{ tool: "dinheiro", placement: "ferramenta" }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-5 mb-5 max-w-3xl">
        <p className="label text-gold mb-3 inline-flex items-center gap-2"><Icon name="cash" size={16} />Ferramenta · Dinheiro e economia</p>
        <h1 className="text-[1.7rem] leading-[1.1] sm:text-5xl font-black">Calculadora de dinheiro {g.short_name}: descubra como atingir sua meta.</h1>
        <p className="mt-3 sm:mt-4 sm:text-lg text-fg-muted">Quer aquela garagem, aquele carro, aquela arma? Diga quanto tem no bolso e quanto quer juntar. A conta mostra quanto falta, quantas sessões de jogo e o que rende mais entre as <strong className="text-fg">{atividades.length} atividades verificadas</strong> do arquivo.</p>
        <p className="mt-2 text-sm text-fg-subtle">Os valores são dólares do jogo, no modo história. Guia não oficial, sem ligação com a Rockstar Games.</p>
      </header>

      <CalculadoraDeDinheiro atividades={atividades} game={g.slug} regioes={regioes} />

      <section className="mt-14 max-w-3xl" aria-labelledby="h-como">
        <h2 id="h-como" className="text-2xl sm:text-3xl font-extrabold mb-3">Como a conta é feita</h2>
        <ul className="flex flex-col gap-2 text-fg-muted list-disc pl-5">
          <li><strong className="text-fg">Quanto falta:</strong> a meta menos o que você tem. Se você já passou, a sobra aparece separada.</li>
          <li><strong className="text-fg">Tempo de jogo:</strong> o que falta dividido pelo que você tira por hora.</li>
          <li><strong className="text-fg">Sessões:</strong> o que falta dividido pelo que uma sessão rende, sempre arredondado para cima.</li>
          <li><strong className="text-fg">Atividades:</strong> o valor é o maior relatado na ficha. Atividade de uma vez só entra uma vez, e a que você já fez sai da conta.</li>
        </ul>
        <p className="mt-3 text-fg-muted">O site não sabe quanto tempo cada atividade leva, porque nenhuma fonte confiável publica isso. Por isso o valor por hora é sempre o seu: o que você informa ou o que você anota no Controle.</p>
        {guias.length > 0 && <p className="mt-3">Quer o passo a passo de cada método? {guias.map((e, i) => <span key={e.id}>{i > 0 && " · "}<Link className="link" href={`/${g.slug}/${e.category_slug}/${e.slug}/`}>{e.title}</Link></span>)} · <Link className="link" href={`/${g.slug}/dinheiro/`}>todos os segredos de dinheiro</Link>.</p>}
      </section>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-faq">
        <h2 id="h-faq" className="text-2xl sm:text-3xl font-extrabold mb-5">Perguntas sobre a calculadora</h2>
        <FaqList items={faq} />
      </section>

      <div className="mt-14"><AppCta cta={convitesDoApp.dinheiro} placement="ferramenta_dinheiro" video={false} /></div>

      <section className="mt-14" aria-labelledby="h-outras">
        <h2 id="h-outras" className="text-2xl sm:text-3xl font-extrabold mb-5">Mais para o seu corre</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{outras.map((f) => <li key={f.id}><CartaoFerramenta f={f} game={g.slug} placement="ferramenta_dinheiro_outras" /></li>)}</ul>
        <p className="mt-5"><Link className="link" href={`/${g.slug}/ferramentas/`}>Ver todas as ferramentas</Link></p>
      </section>
    </div>
  );
}
