import Link from "next/link";
import { QualENaVidaReal } from "@/components/CarroReal";
import { SeguirCanal } from "@/components/SeguirCanal";
import { AppCta, Breadcrumbs, FaqList, JsonLd } from "@/components/ui";
import { TrackView } from "@/components/client";
import { Icon } from "@/components/Icon";
import { RadarDeVeiculos } from "@/components/ferramentas/veiculos-client";
import { CartaoFerramenta } from "@/components/ferramentas/ui";
import { getGames, getPublishedEntries } from "@/server/content";
import { getVeiculos } from "@/server/veiculos";
import { getAtividades } from "@/server/dinheiro";
import { getCofres } from "@/server/cofres";
import { appUrl } from "@/server/access";
import { requireGame } from "@/server/route-helpers";
import { breadcrumbLd, faqLd, pageMeta } from "@/lib/seo";
import { abs } from "@/lib/site";
import { formatDate } from "@/lib/labels";
import { fmtDinheiro } from "@/lib/dinheiro";
import { regioesComPagina } from "@/lib/cofres";
import { fmtFaixa, gruposComPagina, linkDaMeta, regioesComPaginaDeVeiculos } from "@/lib/veiculos";
import { EXEMPLOS_DE_VEICULO, faqDosVeiculos, panoramaDosVeiculos, plural, resumoDosVeiculos } from "@/lib/veiculos-texto";
import { convitesDoApp, ferramentas } from "@/lib/ferramentas";

export const revalidate = 600;
export async function generateStaticParams() { return (await getGames()).map((g) => ({ game: g.slug })); }

type Props = PageProps<"/[game]/carros-raros">;

export async function generateMetadata({ params }: Props) {
  const { game } = await params;
  const g = (await getGames()).find((x) => x.slug === game);
  if (!g) return {};
  const r = resumoDosVeiculos(await getVeiculos(g.slug));
  return pageMeta({
    title: `Carros raros do ${g.short_name}: localização de cada um, com busca`, absoluteTitle: true,
    description: `Localizador de carros raros do ${g.short_name}: ${plural(r.total, "veículo", "veículos")} com lugar, requisito, valor relatado e selo de verificação. Busque por nome, cor ou aparência e monte a sua coleção.`,
    path: `/${g.slug}/carros-raros/`, noindex: r.total === 0,
  });
}

export default async function CarrosRaros({ params }: Props) {
  const { game } = await params;
  const path = `/${game}/carros-raros/`;
  const g = await requireGame(game, path);
  const [vs, atividades, fichas, cofres] = await Promise.all([getVeiculos(g.slug), getAtividades(g.slug), getPublishedEntries(g.slug), getCofres(g.slug)]);
  const r = resumoDosVeiculos(vs);
  const p = panoramaDosVeiculos(vs);
  const grupos = gruposComPagina(vs);
  const regioes = regioesComPaginaDeVeiculos(vs);
  const cofresPorRegiao = new Set(regioesComPagina(cofres).map((x) => x.slug));
  const guia = (id: string) => { const e = fichas.find((x) => x.id === id); return e ? { titulo: e.title, url: `/${g.slug}/${e.category_slug}/${e.slug}/` } : null; };
  const guiaRegistro = guia("gta6-0017"), guiaDourados = guia("gta6-blinged-up");
  const faq = faqDosVeiculos(vs, Boolean(guiaRegistro));
  const somaveis = atividades.map((a) => a.id);
  const crumbs = [{ name: "Início", href: "/" }, { name: g.short_name, href: `/${g.slug}/` }, { name: "Ferramentas", href: `/${g.slug}/ferramentas/` }, { name: "Carros raros" }];
  const outras = ferramentas.filter((f) => f.id !== "veiculos" && f.status === "disponivel").slice(0, 3);
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "CollectionPage", name: `Carros raros do ${g.short_name}`, url: abs(path), inLanguage: "pt-BR", dateModified: r.atualizado ?? undefined,
          about: { "@type": "VideoGame", name: "Grand Theft Auto VI" },
          mainEntity: { "@type": "ItemList", numberOfItems: vs.length, itemListElement: vs.map((v, i) => ({ "@type": "ListItem", position: i + 1, name: v.nome, url: abs(v.url) })) } },
        faqLd(faq),
      ] }} />
      <TrackView event="tool_view" params={{ tool: "veiculos", placement: "ferramenta" }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-5 mb-5 max-w-3xl">
        <p className="label text-gold mb-3 inline-flex items-center gap-2"><Icon name="car" size={16} />Ferramenta · Carros e veículos</p>
        <h1 className="text-[1.7rem] leading-[1.1] sm:text-5xl font-black">Localizador de carros raros do {g.short_name}: ache a nave e leve para a garagem.</h1>
        <p className="mt-3 sm:mt-4 sm:text-lg text-fg-muted">Quer aquela máquina que quase ninguém tem? Procure pelo nome, pela cor ou do jeito que você descreveria para um amigo. São <strong className="text-fg">{plural(r.total, "veículo catalogado", "veículos catalogados")} pela nossa equipe em {plural(r.regioes, "região", "regiões")}</strong>, cada um com lugar, requisito e selo.</p>
        {r.atualizado && <p className="mt-2 text-sm text-fg-subtle">Atualizado em <time dateTime={r.atualizado}>{formatDate(r.atualizado)}</time>. Guia não oficial, sem ligação com a Rockstar Games.</p>}
      </header>

      <RadarDeVeiculos veiculos={vs} game={g.slug} exemplos={EXEMPLOS_DE_VEICULO} appBase={(await appUrl()).replace(/\/$/, "")} somaveis={somaveis} />
      <div className="mt-10"><QualENaVidaReal game={g.slug} placement="carros_raros" /></div>

      {(grupos.length > 0 || regioes.length > 0) && (
        <section className="mt-14" aria-labelledby="h-grupos">
          <h2 id="h-grupos" className="text-2xl sm:text-3xl font-extrabold mb-2">Carros raros por tipo e por região</h2>
          <p className="text-fg-muted mb-5 max-w-2xl">Atalhos para quem já sabe o que quer. Só existe página para grupo com pelo menos três veículos.</p>
          <ul className="flex flex-wrap gap-2.5">
            {grupos.map((x) => <li key={x.slug}><Link className="chip" href={`/${g.slug}/carros-raros/${x.slug}/`}><Icon name="car" size={15} />{x.nome}<span className="opacity-60 text-xs">{x.total}</span></Link></li>)}
            {regioes.map((x) => <li key={x.slug}><Link className="chip" href={`/${g.slug}/carros-raros/regiao/${x.slug}/`}><Icon name="pin" size={15} />{x.nome}<span className="opacity-60 text-xs">{x.total}</span></Link></li>)}
          </ul>
        </section>
      )}

      <section className="mt-14 max-w-3xl" aria-labelledby="h-raridade">
        <h2 id="h-raridade" className="text-2xl sm:text-3xl font-extrabold mb-3">Como o radar classifica a raridade</h2>
        <p className="text-fg-muted">A raridade daqui é do site, não do jogo. Ela sai de uma regra fixa sobre o que cada ficha diz, sem porcentagem inventada e sem olhar o preço:</p>
        <ul className="mt-3 flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
          {p.porRaridade.map((x) => <li key={x.id}><strong className="text-fg">{x.nome}</strong> ({plural(x.total, "veículo", "veículos")}): {x.porque}</li>)}
        </ul>
        <h3 className="mt-8 text-xl font-extrabold mb-2">Como cada um aparece</h3>
        <ul className="flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
          {p.porAparicao.map((x) => <li key={x.id}><strong className="text-fg">{x.nome}:</strong> {plural(x.total, "veículo", "veículos")}.</li>)}
        </ul>
        <p className="mt-3 text-fg-muted">{p.comHorario > 0 ? `Os de horário certo podem pedir mais de uma passada: nenhuma fonte dá garantia. ` : ""}{p.comClonador > 0 ? `${plural(p.comClonador, "veículo pede", "veículos pedem")} o clonador de chaves. ` : ""}{p.perdiveis > 0 ? `${plural(p.perdiveis, "pode", "podem")} ser perdido de vez se você avançar na história.` : ""}</p>
        <h3 className="mt-8 text-xl font-extrabold mb-2">Em que parte da história cada um abre</h3>
        <ul className="flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
          {p.porCapitulo.map((c) => <li key={c.capitulo}><strong className="text-fg">{c.capitulo === 0 ? "Sem capítulo exigido na ficha" : `A partir do capítulo ${c.capitulo}`}:</strong> {plural(c.total, "veículo", "veículos")}.</li>)}
        </ul>
      </section>

      {p.maisValem.length > 0 && (
        <section className="mt-14" aria-labelledby="h-valem">
          <h2 id="h-valem" className="text-2xl sm:text-3xl font-extrabold mb-2">Os carros raros que mais valem na venda</h2>
          <p className="text-fg-muted mb-5 max-w-3xl">Só entram os veículos em que alguma fonte dá o valor de venda: {plural(r.comVenda, "veículo", "veículos")} de {r.total}. O número é o relatado e muda com o estado do carro. Venda é simulação, não promessa. <Link className="link" href={`/${g.slug}/calculadora-de-venda-de-carros/`}>Calcule quanto sobra no bolso depois dos gastos</Link>.</p>
          <div className="card overflow-x-auto">
            <table className="w-full text-[0.95rem] min-w-[32rem]">
              <thead><tr className="text-left text-fg-subtle"><th className="font-medium p-3">Veículo</th><th className="font-medium p-3">Região</th><th className="font-medium p-3">Venda relatada</th><th className="font-medium p-3">Fontes</th></tr></thead>
              <tbody>{p.maisValem.map((v) => (
                <tr key={v.id} className="border-t border-ink-600">
                  <th scope="row" className="p-3 text-left font-semibold"><Link className="hover:text-pink" href={v.url}>{v.nome}</Link></th>
                  <td className="p-3 text-fg-muted">{v.regiaoNome ?? "Não informada"}</td>
                  <td className="p-3 font-display font-black text-gold whitespace-nowrap">{fmtFaixa(v.venda!, fmtDinheiro)}</td>
                  <td className="p-3 text-fg-muted">{v.venda!.umaFonte ? "Uma fonte só" : v.venda!.min !== v.venda!.max ? "Fontes divergem" : "Relatado"}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}

      {p.registros.length > 0 && (
        <section className="mt-14" aria-labelledby="h-registro">
          <h2 id="h-registro" className="text-2xl sm:text-3xl font-extrabold mb-2">Quanto custa ficar com cada um</h2>
          <p className="text-fg-muted mb-5 max-w-3xl">Achar o carro é metade do corre: para ser seu, ele precisa de registro. Estes são os custos que as fichas trazem ({plural(r.comRegistro, "veículo", "veículos")}). Toque em um valor para usá-lo como meta na calculadora de dinheiro.{guiaRegistro && <> O passo a passo está em <Link className="link" href={guiaRegistro.url}>{guiaRegistro.titulo}</Link>.</>}</p>
          <div className="card overflow-x-auto">
            <table className="w-full text-[0.95rem] min-w-[30rem]">
              <thead><tr className="text-left text-fg-subtle"><th className="font-medium p-3">Veículo</th><th className="font-medium p-3">Registro relatado</th><th className="font-medium p-3">Planejar</th></tr></thead>
              <tbody>{p.registros.map((v) => (
                <tr key={v.id} className="border-t border-ink-600">
                  <th scope="row" className="p-3 text-left font-semibold"><Link className="hover:text-pink" href={v.url}>{v.nome}</Link></th>
                  <td className="p-3 font-display font-black text-gold whitespace-nowrap">{fmtFaixa(v.registro!, fmtDinheiro)}</td>
                  <td className="p-3"><Link className="link" href={linkDaMeta(g.slug, v)!}>Quanto falta para registrar?</Link></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}

      <section className="mt-14 max-w-3xl" aria-labelledby="h-leia">
        <h2 id="h-leia" className="text-2xl sm:text-3xl font-extrabold mb-3">Para ir mais fundo</h2>
        <ul className="flex flex-col gap-2 list-disc pl-5">
          {guiaRegistro && <li><Link className="link" href={guiaRegistro.url}>{guiaRegistro.titulo}</Link>: <span className="text-fg-muted">quem registra em cada capítulo e por que a garagem sozinha não basta.</span></li>}
          {guiaDourados && <li><Link className="link" href={guiaDourados.url}>{guiaDourados.titulo}</Link>: <span className="text-fg-muted">a lista dos dourados, com o que as fontes concordam e onde divergem.</span></li>}
          <li><Link className="link" href={`/${g.slug}/comparar-veiculos/`}>Comparador de veículos</Link>: <span className="text-fg-muted">ponha até três lado a lado e veja velocidade, aceleração, curva, terra e resistência.</span></li>
          <li><Link className="link" href={`/${g.slug}/carros-da-vida-real/`}>Carros da vida real</Link>: <span className="text-fg-muted">procure pela Ferrari, pela Lamborghini ou pelo Skyline e veja o nome no jogo.</span></li>
          <li><Link className="link" href={`/${g.slug}/veiculos/`}>Todas as fichas de veículos do arquivo</Link>: <span className="text-fg-muted">inclui o que ainda não entrou no radar.</span></li>
          <li><Link className="link" href={`/${g.slug}/codigos-de-cofres/`}>Códigos de cofres e garagens trancadas</Link>: <span className="text-fg-muted">algumas garagens com carro raro pedem código.</span></li>
          <li><Link className="link" href={`/${g.slug}/dinheiro-escondido/`}>Dinheiro escondido por região</Link>: <span className="text-fg-muted">já que vai rodar o mapa atrás da nave, veja o que tem de grana no caminho.</span></li>
          <li><Link className="link" href={`/${g.slug}/missoes-e-eventos/`}>Missões e eventos fora da história</Link>: <span className="text-fg-muted">algumas naves só aparecem no fim de uma missão secundária ou de um evento.</span></li>
          <li><Link className="link" href={`/${g.slug}/perdiveis/`}>O que dá para perder</Link>: <span className="text-fg-muted">confira antes de fechar o capítulo.</span></li>
        </ul>
        {regioes.some((x) => cofresPorRegiao.has(x.slug)) && <p className="mt-4 text-fg-muted">Já que vai rodar o mapa, aproveite a viagem: {regioes.filter((x) => cofresPorRegiao.has(x.slug)).map((x, i) => <span key={x.slug}>{i > 0 ? ", " : ""}<Link className="link" href={`/${g.slug}/codigos-de-cofres/regiao/${x.slug}/`}>cofres em {x.nome}</Link></span>)}.</p>}
      </section>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-faq">
        <h2 id="h-faq" className="text-2xl sm:text-3xl font-extrabold mb-5">Perguntas sobre carros raros</h2>
        <FaqList items={faq} />
        <p className="mt-4 text-sm text-fg-subtle">Como cada informação ganha o selo: <Link className="link" href="/metodologia/">veja como verificamos</Link>. Encontrou uma nave que ainda não apareceu no nosso radar? <Link className="link" href="/enviar-descoberta/?assunto=veiculo">Manda esse achado pra gente</Link>.</p>
      </section>

      <div className="mt-14"><AppCta cta={convitesDoApp.veiculos} placement="ferramenta_veiculos" video={false} /></div>

      <div className="mt-8"><SeguirCanal placement="ferramenta_veiculos" /></div>

      <section className="mt-14" aria-labelledby="h-outras">
        <h2 id="h-outras" className="text-2xl sm:text-3xl font-extrabold mb-5">Mais para o seu corre</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{outras.map((f) => <li key={f.id}><CartaoFerramenta f={f} game={g.slug} placement="ferramenta_veiculos_outras" /></li>)}</ul>
        <p className="mt-5"><Link className="link" href={`/${g.slug}/ferramentas/`}>Ver todas as ferramentas</Link></p>
      </section>
    </div>
  );
}
