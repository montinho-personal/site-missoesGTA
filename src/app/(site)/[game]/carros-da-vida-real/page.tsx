import Link from "next/link";
import { getGames, getPublishedEntries } from "@/server/content";
import { getEstatisticas } from "@/server/estatisticas";
import { getFamosos, getVidaReal } from "@/server/vida-real";
import { getCarrosReais, itensDoModelo } from "@/server/carro-real";
import { carrosDaFicha, linhasDosCarros } from "@/lib/carro-real";
import { requireGame } from "@/server/route-helpers";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";
import { abs } from "@/lib/site";
import { formatDate } from "@/lib/labels";
import { catalogoDeVeiculos } from "@/lib/veiculos-catalogo";
import { agrupar, montarFamosos, montarLinhas, pluralVR, resumoVR } from "@/lib/vida-real";
import { exemplosVR, faqVR } from "@/lib/vida-real-texto";
import { convitesDoApp, ferramentas } from "@/lib/ferramentas";
import { AppCta, Breadcrumbs, FaqList, JsonLd } from "@/components/ui";
import { SeguirCanal } from "@/components/SeguirCanal";
import { TrackView } from "@/components/client";
import { Icon } from "@/components/Icon";
import { CartaoFerramenta } from "@/components/ferramentas/ui";
import { TradutorVidaReal, type FichaVR } from "@/components/ferramentas/vida-real-client";

export const revalidate = 600;
export async function generateStaticParams() { return (await getGames()).map((g) => ({ game: g.slug })); }

type Props = PageProps<"/[game]/carros-da-vida-real">;

async function montar(game: string) {
  const { dados, coletadoEm } = getVidaReal(game);
  // Só ficha publicada vira "onde achar".
  const entradas = await getPublishedEntries(game);
  const carros = getCarrosReais(game);
  const doCarro = new Map<string, string[]>();
  for (const e of entradas) if (e.verification_status !== "desmentido") for (const c of carrosDaFicha(e, carros).principais) doCarro.set(c.id, [...(doCarro.get(c.id) ?? []), e.id]);
  // Primeiro os do tradutor (duas fontes); depois os outros modelos do arquivo, com o aviso quando ainda estão em verificação.
  const linhas = [...montarLinhas(dados, getEstatisticas("veiculos", game).itens, catalogoDeVeiculos), ...linhasDosCarros(carros, (c) => doCarro.get(c.id) ?? [], itensDoModelo)];
  const grupos = agrupar(dados, linhas, catalogoDeVeiculos);
  const publicadas = new Map(entradas.map((e) => [e.id, e]));
  const fichas: Record<string, FichaVR> = {};
  for (const l of linhas) for (const id of l.fichas) { const e = publicadas.get(id); if (e) fichas[id] = { url: `/${e.game_slug}/${e.category_slug}/${e.slug}/`, titulo: e.title }; }
  for (const g of grupos) for (const id of g.fichasDaMarca) { const e = publicadas.get(id); if (e && e.verification_status !== "desmentido") fichas[id] = { url: `/${e.game_slug}/${e.category_slug}/${e.slug}/`, titulo: e.title }; }
  for (const l of linhas) l.fichas = l.fichas.filter((id) => fichas[id]);
  for (const g of grupos) g.fichasDaMarca = g.fichasDaMarca.filter((id) => fichas[id]);
  // Carros de filmes e de famosos: só ficha publicada com selo confirmado ou provável.
  const ok = new Set<string>();
  for (const f of getFamosos(game)) { const e = publicadas.get(f.ficha); if (e && (e.verification_status === "confirmado" || e.verification_status === "provavel")) { ok.add(f.ficha); fichas[f.ficha] = { url: `/${e.game_slug}/${e.category_slug}/${e.slug}/`, titulo: e.title }; } }
  const famosos = montarFamosos(getFamosos(game), ok);
  return { grupos, fichas, famosos, coletadoEm, r: resumoVR(grupos) };
}

export async function generateMetadata({ params }: Props) {
  const { game } = await params;
  const g = (await getGames()).find((x) => x.slug === game);
  if (!g) return {};
  const { r } = await montar(g.slug);
  return pageMeta({ title: `Carros do ${g.short_name} na vida real: qual é o nome de cada um no jogo`, absoluteTitle: true,
    description: `Procure pelo carro de verdade (Ferrari, Lamborghini, Porsche, Skyline) ou pelo carro de filme (Velozes e Furiosos, Barbie) e veja o nome dele no ${g.short_name} e onde achar. ${pluralVR(r.modelos, "carro", "carros")} de ${pluralVR(r.marcas, "marca", "marcas")}, conferidos em mais de uma fonte, e outros em verificação.`,
    path: `/${g.slug}/carros-da-vida-real/`, noindex: r.modelos === 0 });
}

export default async function CarrosDaVidaReal({ params }: Props) {
  const { game } = await params;
  const g = await requireGame(game, `/${game}/carros-da-vida-real/`);
  const { grupos, fichas, famosos, coletadoEm, r } = await montar(g.slug);
  const path = `/${g.slug}/carros-da-vida-real/`;
  const jogo = g.short_name;
  const faq = faqVR(grupos, jogo, famosos);
  const crumbs = [{ name: "Início", href: "/" }, { name: jogo, href: `/${g.slug}/` }, { name: "Ferramentas", href: `/${g.slug}/ferramentas/` }, { name: "Carros da vida real" }];
  const outras = ferramentas.filter((f) => f.status === "disponivel" && ["comparar-veiculos", "veiculos", "venda"].includes(f.id));
  const linhas = grupos.flatMap((x) => x.linhas).filter((l) => !l.verificando);
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "WebApplication", name: `Carros do ${jogo} na vida real`, url: abs(path), inLanguage: "pt-BR", applicationCategory: "GameApplication", operatingSystem: "Web",
          offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" }, about: { "@type": "VideoGame", name: "Grand Theft Auto VI" } },
        { "@type": "ItemList", name: `Carros do ${jogo} e o carro de verdade que cada um lembra`, numberOfItems: linhas.length, itemListElement: linhas.slice(0, 100).map((l, n) => ({ "@type": "ListItem", position: n + 1, name: `${l.nomeJogo} (lembra ${l.real})` })) },
        faqLd(faq),
      ] }} />
      <TrackView event="tool_view" params={{ tool: "vida-real", placement: "ferramenta" }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-5 mb-6 max-w-3xl">
        <p className="label text-gold mb-3 inline-flex items-center gap-2"><Icon name="car" size={16} />Ferramenta · Carros e veículos</p>
        <h1 className="text-[1.7rem] leading-[1.1] sm:text-5xl font-black">Carros do {jogo} na vida real: qual é o nome de cada um no jogo</h1>
        <p className="mt-3 sm:mt-4 sm:text-lg text-fg-muted">O {jogo} não tem Ferrari, Lamborghini nem Skyline com esse nome: cada carro ganha uma marca inventada. Digite o carro de verdade, ou o filme, e veja como ele se chama no jogo, as notas e onde achar. São <strong className="text-fg">{pluralVR(r.modelos, "carro", "carros")}</strong> de {pluralVR(r.marcas, "marca de verdade", "marcas de verdade")}{r.verificando > 0 && <>, e mais <strong className="text-fg">{r.verificando}</strong> em verificação</>}.</p>
        <p className="mt-2 text-sm text-fg-subtle">Semelhança apontada pela imprensa, não licença oficial. {coletadoEm && <>Conferido em <time dateTime={coletadoEm}>{formatDate(coletadoEm)}</time>. </>}Guia não oficial, sem ligação com a Rockstar Games nem com as montadoras.</p>
      </header>

      <TradutorVidaReal game={g.slug} grupos={grupos} fichas={fichas} famosos={famosos} exemplos={[...exemplosVR(grupos, 4), ...famosos.slice(0, 2).map((f) => f.obra)]} />

      <section className="mt-14 max-w-3xl" aria-labelledby="h-metodo">
        <h2 id="h-metodo" className="text-2xl sm:text-3xl font-extrabold mb-3">Como a gente sabe qual carro é qual</h2>
        <p className="text-fg-muted">A Rockstar nunca diz em qual carro se inspirou. Quem aponta a semelhança é a imprensa de carros e de jogos. Por isso a regra aqui é simples:</p>
        <ul className="mt-3 flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
          <li>Um carro só vale como conferido quando <strong className="text-fg">duas fontes escritas</strong> dizem a mesma coisa. Vídeo, fórum e rede social não contam.</li>
          <li>A página escreve <strong className="text-fg">“lembra”</strong>, nunca “é”. Muitos carros do jogo misturam dois ou três modelos de verdade.</li>
          <li>Quando as fontes concordam só na marca, a gente mostra só a marca. Quando discordam, a gente mostra as duas.</li>
          <li>O selo <strong className="text-fg">“Em verificação”</strong> marca o carro que só uma origem aponta, ou em que as fontes discordam.</li>
          <li>Carro sem nenhuma fonte fica de fora. Aqui, desconhecido não vira chute.</li>
        </ul>
        <p className="mt-3 text-fg-muted">Sabe de um carro que falta ou viu um erro? <Link className="link" href="/enviar-descoberta/?tipo=correcao&assunto=veiculo">Avise a gente</Link>.</p>
      </section>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-faq">
        <h2 id="h-faq" className="text-2xl sm:text-3xl font-extrabold mb-5">Perguntas sobre os carros de verdade no {jogo}</h2>
        <FaqList items={faq} />
      </section>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-depois">
        <h2 id="h-depois" className="text-2xl sm:text-3xl font-extrabold mb-3">Achou o nome? Agora vá buscar</h2>
        <ul className="flex flex-col gap-2 list-disc pl-5">
          <li><Link className="link" href={`/${g.slug}/carros-raros/`}>Localizador de carros raros</Link>: <span className="text-fg-muted">onde fica cada nave de destaque e o que precisa para levar.</span></li>
          <li><Link className="link" href={`/${g.slug}/comparar-veiculos/`}>Comparador de veículos</Link>: <span className="text-fg-muted">as notas de até três carros, lado a lado.</span></li>
        </ul>
      </section>

      <div className="mt-14"><AppCta cta={convitesDoApp.veiculos} placement="ferramenta_vida-real" video={false} /></div>
      <div className="mt-8"><SeguirCanal placement="ferramenta_vida-real" /></div>

      {outras.length > 0 && (
        <section className="mt-14" aria-labelledby="h-outras">
          <h2 id="h-outras" className="text-2xl sm:text-3xl font-extrabold mb-5">Mais para o seu corre</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{outras.map((f) => <li key={f.id}><CartaoFerramenta f={f} game={g.slug} placement="ferramenta_vida-real_outras" /></li>)}</ul>
          <p className="mt-5"><Link className="link" href={`/${g.slug}/ferramentas/`}>Ver todas as ferramentas</Link></p>
        </section>
      )}
    </div>
  );
}
