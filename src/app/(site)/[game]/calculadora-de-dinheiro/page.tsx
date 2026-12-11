import Link from "next/link";
import { SeguirCanal } from "@/components/SeguirCanal";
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
import { faqDoDinheiro, panoramaDoDinheiro } from "@/lib/dinheiro-texto";
import { fmtDinheiro } from "@/lib/dinheiro";
import { statusInfo } from "@/lib/labels";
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
  const pan = panoramaDoDinheiro(atividades);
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

      <section className="mt-14" aria-labelledby="h-top">
        <h2 id="h-top" className="text-2xl sm:text-3xl font-extrabold mb-2">O que dá mais dinheiro no {g.short_name}, pelas fichas verificadas</h2>
        <p className="text-fg-muted mb-5 max-w-3xl">O arquivo tem {pan.total} lugares e missões com valor em dinheiro registrado. Somando o maior valor relatado de cada um, dá até <strong className="text-fg">{fmtDinheiro(pan.teto)}</strong>. Estes são os dez maiores, cada um com a ficha completa: onde fica, o que levar e as fontes.</p>
        <div className="card overflow-x-auto">
          <table className="w-full text-[0.95rem] min-w-[36rem]">
            <thead><tr className="text-left text-fg-subtle"><th className="font-medium p-3">Lugar ou missão</th><th className="font-medium p-3">Região</th><th className="font-medium p-3">Valor</th><th className="font-medium p-3">Dá para repetir?</th><th className="font-medium p-3">Selo</th></tr></thead>
            <tbody>{pan.top.map((a) => (
              <tr key={a.id} className="border-t border-ink-600">
                <th scope="row" className="p-3 text-left font-semibold"><Link className="hover:text-pink" href={a.url}>{a.titulo}</Link></th>
                <td className="p-3 text-fg-muted">{a.regiaoNome ?? "Não informada"}</td>
                <td className="p-3 font-display font-black text-gold whitespace-nowrap">até {fmtDinheiro(a.valor)}</td>
                <td className="p-3 text-fg-muted">{a.repetivel === true ? "Sim" : a.repetivel === false ? "Não, uma vez só" : "A ficha não diz"}</td>
                <td className="p-3 text-fg-muted">{statusInfo[a.selo].label}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      {pan.porRegiao.length > 0 && (
        <section className="mt-14" aria-labelledby="h-reg">
          <h2 id="h-reg" className="text-2xl sm:text-3xl font-extrabold mb-2">Dinheiro por região de Leonida</h2>
          <p className="text-fg-muted mb-5 max-w-3xl">Está parado num canto do mapa e quer saber o que rende por perto? Veja quantos lugares com valor cada região tem e qual é o maior de cada uma.</p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pan.porRegiao.map((r) => (
              <li key={r.slug} className="card p-4">
                <h3 className="text-lg font-extrabold"><Link className="hover:text-pink" href={`/${g.slug}/mapa/${r.slug}/`}>{r.nome}</Link></h3>
                <p className="mt-1 text-fg-muted">{r.lugares === 1 ? "1 lugar" : `${r.lugares} lugares`} com valor, somando <strong className="text-gold">até {fmtDinheiro(r.teto)}</strong>.</p>
                <p className="mt-1.5 text-sm">O maior: <Link className="link" href={r.maior.url}>{r.maior.titulo}</Link> (até {fmtDinheiro(r.maior.valor)}).</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-14 max-w-3xl" aria-labelledby="h-cap">
        <h2 id="h-cap" className="text-2xl sm:text-3xl font-extrabold mb-3">Quando cada dinheiro abre na história</h2>
        <ul className="flex flex-col gap-2 text-fg-muted list-disc pl-5">
          {pan.porCapitulo.map((c) => <li key={c.capitulo}><strong className="text-fg">{c.capitulo === 0 ? "Sem capítulo exigido na ficha" : `A partir do capítulo ${c.capitulo}`}:</strong> {c.lugares === 1 ? "1 lugar" : `${c.lugares} lugares`}, somando até {fmtDinheiro(c.teto)}.</li>)}
        </ul>
        <p className="mt-3 text-fg-muted">Diga o seu capítulo na aba O que rende mais e a lista esconde o que ainda não abriu para você.</p>
        <p className="mt-3 text-fg-muted">Quer saber se a atividade já abriu para você? <Link className="link" href={`/${g.slug}/missoes-e-eventos/?modo=proximo`}>O localizador de missões e eventos</Link> compara o seu capítulo com o que cada ficha pede.</p>
        <p className="mt-3 text-fg-muted">Quer ir atrás desse dinheiro por região? <Link className="link" href={`/${g.slug}/dinheiro-escondido/`}>O localizador de dinheiro escondido</Link> mostra onde fica cada um, inclusive os que nenhuma fonte diz quanto valem, e o que você marcar lá sai da conta daqui.</p>
        <h3 className="mt-8 text-xl font-extrabold mb-2">O que dá para fazer de novo</h3>
        <p className="text-fg-muted">Das {pan.total} fichas com valor, <strong className="text-fg">{pan.repetiveis.length} dizem que dá para repetir</strong>, {pan.unicas} são de uma vez só e {pan.semInformacao} não dizem. Na dúvida, a calculadora conta uma vez só.</p>
        {pan.repetiveis.length > 0 && <p className="mt-2">As que mais pagam entre as que repetem: {pan.repetiveis.slice(0, 5).map((a, i) => <span key={a.id}>{i > 0 && " · "}<Link className="link" href={a.url}>{a.titulo}</Link> (até {fmtDinheiro(a.valor)})</span>)}.</p>}
      </section>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-ex">
        <h2 id="h-ex" className="text-2xl sm:text-3xl font-extrabold mb-3">Um exemplo de conta</h2>
        <p className="text-fg-muted">Os números abaixo são inventados só para mostrar a conta, não são valores do jogo. Você tem US$ 15.000, quer juntar US$ 100.000, tira US$ 25.000 por hora e joga uma hora por vez.</p>
        <ul className="mt-3 flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
          <li>Falta: 100.000 − 15.000 = <strong className="text-fg">US$ 85.000</strong>. Você já tem 15% da meta.</li>
          <li>Tempo: 85.000 ÷ 25.000 = 3,4 horas, ou <strong className="text-fg">3 h 24 min</strong> de jogo.</li>
          <li>Sessões: 85.000 ÷ 25.000 por sessão = 3,4, que arredonda para <strong className="text-fg">4 sessões</strong>.</li>
        </ul>
        <h3 className="mt-8 text-xl font-extrabold mb-2">As palavras da calculadora</h3>
        <dl className="flex flex-col gap-2 text-fg-muted">
          <div><dt className="inline font-semibold text-fg">No bolso: </dt><dd className="inline">todo o dinheiro que você tem no jogo agora, em mãos e no banco.</dd></div>
          <div><dt className="inline font-semibold text-fg">Meta do corre: </dt><dd className="inline">quanto você quer juntar, para o que for.</dd></div>
          <div><dt className="inline font-semibold text-fg">Lucro: </dt><dd className="inline">o que entrou menos o que você gastou para fazer.</dd></div>
          <div><dt className="inline font-semibold text-fg">Por hora: </dt><dd className="inline">o seu lucro dividido pelo tempo que você levou. É o seu ritmo, não um número do jogo.</dd></div>
          <div><dt className="inline font-semibold text-fg">Sessão: </dt><dd className="inline">uma sentada de jogo, do tamanho que você tiver.</dd></div>
          <div><dt className="inline font-semibold text-fg">Até: </dt><dd className="inline">o maior valor que as fontes relatam para aquele lugar. Pode vir menos.</dd></div>
        </dl>
      </section>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-como">
        <h2 id="h-como" className="text-2xl sm:text-3xl font-extrabold mb-3">Como a conta é feita</h2>
        <ul className="flex flex-col gap-2 text-fg-muted list-disc pl-5">
          <li><strong className="text-fg">Quanto falta:</strong> a meta menos o que você tem. Se você já passou, a sobra aparece separada.</li>
          <li><strong className="text-fg">Tempo de jogo:</strong> o que falta dividido pelo que você tira por hora.</li>
          <li><strong className="text-fg">Sessões:</strong> o que falta dividido pelo que uma sessão rende, sempre arredondado para cima.</li>
          <li><strong className="text-fg">Atividades:</strong> o valor é o maior relatado na ficha. Atividade de uma vez só entra uma vez, e a que você já fez sai da conta.</li>
        </ul>
        <p className="mt-3 text-fg-muted">O site não sabe quanto tempo cada atividade leva, porque nenhuma fonte confiável publica isso. Por isso o valor por hora é sempre o seu: o que você informa ou o que você anota no Controle.</p>
        <p className="mt-3 text-fg-muted">Vai vender um carro para fechar a meta? <Link className="link" href={`/${g.slug}/calculadora-de-venda-de-carros/`}>A calculadora de venda de carros</Link> desconta conserto e registro e mostra quanto sobra de verdade.</p>
        {guias.length > 0 && <p className="mt-3">Quer o passo a passo de cada método? {guias.map((e, i) => <span key={e.id}>{i > 0 && " · "}<Link className="link" href={`/${g.slug}/${e.category_slug}/${e.slug}/`}>{e.title}</Link></span>)} · <Link className="link" href={`/${g.slug}/dinheiro/`}>todos os segredos de dinheiro</Link>.</p>}
      </section>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-faq">
        <h2 id="h-faq" className="text-2xl sm:text-3xl font-extrabold mb-5">Perguntas sobre a calculadora</h2>
        <FaqList items={faq} />
      </section>

      <div className="mt-14"><AppCta cta={convitesDoApp.dinheiro} placement="ferramenta_dinheiro" video={false} /></div>

      <div className="mt-8"><SeguirCanal placement="ferramenta_dinheiro" /></div>

      <section className="mt-14" aria-labelledby="h-outras">
        <h2 id="h-outras" className="text-2xl sm:text-3xl font-extrabold mb-5">Mais para o seu corre</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{outras.map((f) => <li key={f.id}><CartaoFerramenta f={f} game={g.slug} placement="ferramenta_dinheiro_outras" /></li>)}</ul>
        <p className="mt-5"><Link className="link" href={`/${g.slug}/ferramentas/`}>Ver todas as ferramentas</Link></p>
      </section>
    </div>
  );
}
