import Link from "next/link";
import { QualENaVidaReal } from "@/components/CarroReal";
import { SeguirCanal } from "@/components/SeguirCanal";
import { AppCta, Breadcrumbs, FaqList, JsonLd } from "@/components/ui";
import { TrackView } from "@/components/client";
import { Icon } from "@/components/Icon";
import { CalculadoraDeVenda, type CompradorNaTela } from "@/components/ferramentas/venda-client";
import { CartaoFerramenta } from "@/components/ferramentas/ui";
import { getGames, getPublishedEntries } from "@/server/content";
import { getVeiculos } from "@/server/veiculos";
import { requireGame } from "@/server/route-helpers";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";
import { abs } from "@/lib/site";
import { formatDate, statusInfo } from "@/lib/labels";
import { fmtDinheiro } from "@/lib/dinheiro";
import { fmtFaixa } from "@/lib/veiculos";
import { ranquear } from "@/lib/venda";
import { compradores } from "@/lib/venda-compradores";
import { faqDaVenda, mecanicas, plural, resumoDaVenda } from "@/lib/venda-texto";
import { convitesDoApp, ferramentas } from "@/lib/ferramentas";

export const revalidate = 600;
export async function generateStaticParams() { return (await getGames()).map((g) => ({ game: g.slug })); }

type Props = PageProps<"/[game]/calculadora-de-venda-de-carros">;

export async function generateMetadata({ params }: Props) {
  const { game } = await params;
  const g = (await getGames()).find((x) => x.slug === game);
  if (!g) return {};
  const r = resumoDaVenda(await getVeiculos(g.slug));
  return pageMeta({
    title: `Calculadora de Venda de Carros ${g.short_name} — Simule Seu Lucro`, absoluteTitle: true,
    description: `Descubra quanto sobra no bolso ao vender um carro no ${g.short_name}: valor de venda, gastos, lucro, conserto ou venda direta e quem compra. ${plural(r.comVenda, "veículo", "veículos")} com valor relatado e fonte. Sem cadastro.`,
    path: `/${g.slug}/calculadora-de-venda-de-carros/`, noindex: r.comVenda === 0,
  });
}

export default async function CalculadoraDeVendaPage({ params }: Props) {
  const { game } = await params;
  const path = `/${game}/calculadora-de-venda-de-carros/`;
  const g = await requireGame(game, path);
  const veiculos = await getVeiculos(g.slug);
  const fichas = new Map((await getPublishedEntries(g.slug)).map((e) => [e.id, e]));
  const linkDa = (id: string) => { const e = fichas.get(id); return e ? { id, titulo: e.title, url: `/${g.slug}/${e.category_slug}/${e.slug}/`, selo: e.verification_status } : null; };
  // Comprador só aparece se pelo menos uma das fichas dele estiver publicada.
  const naTela: CompradorNaTela[] = compradores.map((c) => ({ ...c, fichas: c.fichas.map(linkDa).filter((x) => x !== null) })).filter((c) => c.fichas.length > 0);
  const r = resumoDaVenda(veiculos);
  const tabela = ranquear(veiculos, "venda");
  const faq = faqDaVenda(veiculos);
  const regioes = [...new Map(tabela.filter((v) => v.regiao && v.regiaoNome).map((v) => [v.regiao!, { slug: v.regiao!, nome: v.regiaoNome! }])).values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const sabemos = mecanicas.sabemos.map((m) => ({ texto: m.texto, fichas: m.fichas.map(linkDa).filter((x) => x !== null) })).filter((m) => m.fichas.length > 0);
  const exemplo = r.registroMaior[0] ?? null;
  const crumbs = [{ name: "Início", href: "/" }, { name: g.short_name, href: `/${g.slug}/` }, { name: "Ferramentas", href: `/${g.slug}/ferramentas/` }, { name: "Calculadora de venda de carros" }];
  const outras = ferramentas.filter((f) => f.id !== "venda" && f.status === "disponivel").slice(0, 3);
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "WebApplication", name: `Calculadora de venda de carros ${g.short_name}`, url: abs(path), inLanguage: "pt-BR", applicationCategory: "GameApplication", operatingSystem: "Qualquer navegador", dateModified: r.atualizado ?? undefined,
          offers: { "@type": "Offer", price: 0, priceCurrency: "BRL" }, about: { "@type": "VideoGame", name: "Grand Theft Auto VI" } },
        faqLd(faq),
      ] }} />
      <TrackView event="tool_view" params={{ tool: "venda", placement: "ferramenta" }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-5 mb-5 max-w-3xl">
        <p className="label text-gold mb-3 inline-flex items-center gap-2"><Icon name="cash" size={16} />Ferramenta · Carros e veículos</p>
        <h1 className="text-[1.7rem] leading-[1.1] sm:text-5xl font-black">Calculadora de venda de carros do {g.short_name}: descubra quanto sobra no seu bolso</h1>
        <p className="mt-3 sm:mt-4 sm:text-lg text-fg-muted">Achou uma nave e está na dúvida se vende, conserta ou guarda? Escolha o carro, ponha os gastos e veja o lucro de verdade. O arquivo tem <strong className="text-fg">{plural(r.comVenda, "veículo", "veículos")} com valor de venda relatado</strong>, cada um com fonte e selo.</p>
        <p className="mt-2 text-sm text-fg-subtle">{r.atualizado && <>Atualizado em <time dateTime={r.atualizado}>{formatDate(r.atualizado)}</time>. </>}Valores em dólares do jogo, no modo história. São estimativas: o jogo pode pagar diferente. Guia não oficial, sem ligação com a Rockstar Games.</p>
      </header>

      <CalculadoraDeVenda veiculos={veiculos} compradores={naTela} game={g.slug} regioes={regioes} />
      <div className="mt-10"><QualENaVidaReal game={g.slug} placement="calculadora" /></div>

      {tabela.length > 0 && (
        <section className="mt-14" aria-labelledby="h-tabela">
          <h2 id="h-tabela" className="text-2xl sm:text-3xl font-extrabold mb-2">Quanto vale cada carro na venda, pelas fichas do arquivo</h2>
          <p className="text-fg-muted mb-5 max-w-3xl">Esta lista só tem os veículos em que alguma fonte dá o valor de venda. É o maior lucro <strong className="text-fg">entre os veículos com dados suficientes para comparação</strong>, não o do jogo inteiro. {r.umaFonte > 0 && <>{plural(r.umaFonte, "valor vem", "valores vêm")} de uma fonte só. </>}O valor muda com o estado do carro.</p>
          <div className="card overflow-x-auto">
            <table className="w-full text-[0.95rem] min-w-[40rem]">
              <thead><tr className="text-left text-fg-subtle"><th className="font-medium p-3">Veículo</th><th className="font-medium p-3">Venda relatada</th><th className="font-medium p-3">Registro</th><th className="font-medium p-3">Região</th><th className="font-medium p-3">Selo</th><th className="font-medium p-3"><span className="sr-only">Simular</span></th></tr></thead>
              <tbody>{tabela.map((v) => (
                <tr key={v.id} className="border-t border-ink-600">
                  <th scope="row" className="p-3 text-left font-semibold"><Link className="hover:text-pink" href={v.url}>{v.nome}</Link></th>
                  <td className="p-3 font-display font-black text-gold whitespace-nowrap">{fmtFaixa(v.venda!, fmtDinheiro)}{v.venda!.umaFonte && <span className="block font-sans text-xs font-normal text-fg-subtle">uma fonte</span>}</td>
                  <td className="p-3 text-fg-muted whitespace-nowrap">{v.registro ? fmtFaixa(v.registro, fmtDinheiro) : "A ficha não diz"}</td>
                  <td className="p-3 text-fg-muted">{v.regiaoNome ?? "Não informada"}</td>
                  <td className="p-3 text-fg-muted">{statusInfo[v.selo].label}</td>
                  <td className="p-3 whitespace-nowrap"><Link className="link" href={`${path}?carro=${v.id}`}>Simular<span className="sr-only"> a venda de {v.nome}</span></Link></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <p className="mt-4 text-fg-muted">Não achou o seu? <Link className="link" href={`/${g.slug}/carros-raros/`}>Procure no localizador de carros raros</Link> ou digite o valor que o jogo mostrou: a conta funciona com qualquer carro.</p>
        </section>
      )}

      <section className="mt-14 max-w-3xl" aria-labelledby="h-sabemos">
        <h2 id="h-sabemos" className="text-2xl sm:text-3xl font-extrabold mb-3">O que o arquivo sabe sobre vender carros no {g.short_name}</h2>
        <ul className="flex flex-col gap-2.5 text-fg-muted list-disc pl-5">
          {sabemos.map((m) => <li key={m.texto}>{m.texto} <span className="text-sm">Fonte: {m.fichas.map((f, i) => <span key={f.id}>{i > 0 && " · "}<Link className="link" href={f.url}>{f.titulo}</Link></span>)}.</span></li>)}
        </ul>
        <h3 className="mt-8 text-xl font-extrabold mb-2">O que ainda ninguém confirmou</h3>
        <p className="text-fg-muted">Desconhecido não é o mesmo que proibido nem que zero. Estes pontos ficam em aberto, e a calculadora não inventa número para eles:</p>
        <ul className="mt-3 flex flex-col gap-1.5 text-fg-muted list-disc pl-5">{mecanicas.naoSabemos.map((t) => <li key={t}>{t}</li>)}</ul>
        <p className="mt-4">Vendeu uma nave e recebeu um valor diferente? <Link className="link" href="/enviar-descoberta/?tipo=correcao&assunto=venda">Manda esse achado pra gente.</Link></p>
      </section>

      {naTela.length > 0 && (
        <section className="mt-14" aria-labelledby="h-quem">
          <h2 id="h-quem" className="text-2xl sm:text-3xl font-extrabold mb-2">Quem compra carros no {g.short_name}</h2>
          <p className="text-fg-muted mb-5 max-w-3xl">Só entram aqui os compradores citados nas fichas publicadas. O endereço e o caminho estão na ficha de cada um.</p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {naTela.map((c) => (
              <li key={c.id} className="card p-4">
                <h3 className="text-lg font-extrabold">{c.nome}</h3>
                <p className="mt-1 text-fg-muted">{c.onde}</p>
                <p className="mt-1 text-sm text-fg-subtle">{c.quando}</p>
                <p className="mt-2 text-sm">Fichas: {c.fichas.map((f, i) => <span key={f.url}>{i > 0 && " · "}<Link className="link" href={f.url}>{f.titulo}</Link></span>)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-14 max-w-3xl" aria-labelledby="h-como">
        <h2 id="h-como" className="text-2xl sm:text-3xl font-extrabold mb-3">Como a conta é feita</h2>
        <ul className="flex flex-col gap-2 text-fg-muted list-disc pl-5">
          <li><strong className="text-fg">O que entra no bolso agora:</strong> o valor da venda menos os gastos que você ainda vai ter. O que você já pagou não volta, então não muda a decisão de hoje.</li>
          <li><strong className="text-fg">Lucro da operação inteira:</strong> o valor da venda menos todos os gastos, os já pagos e os que faltam.</li>
          <li><strong className="text-fg">Margem:</strong> o lucro dividido pelo valor da venda.</li>
          <li><strong className="text-fg">Retorno sobre o gasto:</strong> o lucro dividido pelo total gasto. Sem gasto nenhum, esse número não existe e a calculadora diz isso em vez de mostrar infinito.</li>
          <li><strong className="text-fg">Ponto de equilíbrio:</strong> o valor de venda que só empata com os gastos.</li>
          <li><strong className="text-fg">Lucro por hora:</strong> o lucro dividido pelo tempo que você informou. Sem tempo, não aparece.</li>
          <li><strong className="text-fg">Consertar ou vender direto:</strong> o ganho do conserto é a venda consertada menos o conserto, comparada com a venda do jeito que está. O conserto compensa enquanto custar menos do que a diferença entre os dois valores.</li>
        </ul>
        <p className="mt-3 text-fg-muted">Gasto em branco não vira zero: a conta fica marcada como parcial até você preencher ou dizer que não teve gasto. E simular nunca mexe no seu saldo. Só o botão de concluir um negócio lança a venda no <Link className="link" href={`/${g.slug}/calculadora-de-dinheiro/?aba=controle`}>controle da calculadora de dinheiro</Link>.</p>
      </section>

      {exemplo && (
        <section className="mt-14 max-w-3xl" aria-labelledby="h-ex">
          <h2 id="h-ex" className="text-2xl sm:text-3xl font-extrabold mb-3">Um exemplo com dado do arquivo</h2>
          <p className="text-fg-muted">A ficha de <Link className="link" href={exemplo.url}>{exemplo.nome}</Link> relata venda de {fmtDinheiro(exemplo.venda!.max)} e registro de {fmtDinheiro(exemplo.registro!.max)}.</p>
          <ul className="mt-3 flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
            <li>Vendendo sem registrar: entra <strong className="text-fg">{fmtDinheiro(exemplo.venda!.max)}</strong>, se o carro estiver inteiro.</li>
            <li>Registrando antes e vendendo depois: {fmtDinheiro(exemplo.venda!.max)} − {fmtDinheiro(exemplo.registro!.max)} = <strong className="text-fg">{fmtDinheiro(exemplo.venda!.max - exemplo.registro!.max)}</strong>. Prejuízo.</li>
          </ul>
          <p className="mt-3 text-fg-muted">Ou seja: nesse carro, registrar só faz sentido para ficar com ele. {r.registroMaior.length > 1 && <>O mesmo acontece com {plural(r.registroMaior.length - 1, "outro veículo", "outros veículos")} da lista.</>}</p>
          <p className="mt-3"><Link className="link" href={`${path}?carro=${exemplo.id}`}>Fazer essa conta na calculadora</Link></p>
        </section>
      )}

      <section className="mt-14 max-w-3xl" aria-labelledby="h-faq">
        <h2 id="h-faq" className="text-2xl sm:text-3xl font-extrabold mb-5">Perguntas sobre vender carros</h2>
        <FaqList items={faq} />
        <p className="mt-4 text-sm text-fg-subtle">Como cada informação ganha o selo: <Link className="link" href="/metodologia/">veja como verificamos</Link>.</p>
      </section>

      <div className="mt-14"><AppCta cta={convitesDoApp.venda} placement="ferramenta_venda" video={false} /></div>

      <div className="mt-8"><SeguirCanal placement="ferramenta_venda" /></div>

      <section className="mt-14" aria-labelledby="h-outras">
        <h2 id="h-outras" className="text-2xl sm:text-3xl font-extrabold mb-5">Mais para o seu corre</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{outras.map((f) => <li key={f.id}><CartaoFerramenta f={f} game={g.slug} placement="ferramenta_venda_outras" /></li>)}</ul>
        <p className="mt-5"><Link className="link" href={`/${g.slug}/ferramentas/`}>Ver todas as ferramentas</Link></p>
      </section>
    </div>
  );
}
