import Link from "next/link";
import { QualENaVidaReal } from "@/components/CarroReal";
import { entryUrl, getPublishedEntries } from "@/server/content";
import { itensComReal, ligacoesDoComparador } from "@/server/carro-real";
import { SeguirCanal } from "@/components/SeguirCanal";
import { AppCta, Breadcrumbs, FaqList, JsonLd } from "@/components/ui";
import { TrackView } from "@/components/client";
import { Icon } from "@/components/Icon";
import { Comparador } from "./comparador-client";
import { CartaoFerramenta } from "./ui";
import { breadcrumbLd, faqLd } from "@/lib/seo";
import { abs } from "@/lib/site";
import { formatDate } from "@/lib/labels";
import { ESTATISTICAS, ranking, type ItemComparavel, type TipoComparavel } from "@/lib/comparador";
import { faqDoComparador, plural, resumoDoComparador } from "@/lib/comparador-texto";
import { convitesDoApp, ferramentas } from "@/lib/ferramentas";

const CONF: Record<TipoComparavel, { id: string; nome: string; icone: string; finalidade: string; h1: (jogo: string) => string; intro: string; notas: string; exemplos: string[]; prontas: string[][] }> = {
  veiculos: {
    id: "comparar-veiculos", nome: "Comparador de veículos", icone: "car", finalidade: "Carros e veículos",
    h1: (j) => `Comparador de veículos do ${j}: qual é melhor?`,
    intro: "Até três carros ou motos lado a lado. Veja qual ficar, qual registrar e qual vender.", notas: "As cinco notas são do registro de veículos do jogo: velocidade, aceleração, asfalto, fora de estrada e resistência.",
    exemplos: ["Vitello", "Emerus", "Kamacho"],
    prontas: [["grotti-itali-rsx", "pegassi-vitello", "progen-emerus"], ["dantes-vitello", "black-widow-emerus", "andrew-nodes-thrax"], ["black-moth-kamacho", "canis-kamacho"], ["honeycomb-emerus", "seaspray-emerus"]],
  },
  armas: {
    id: "comparar-armas", nome: "Comparador de armas", icone: "target", finalidade: "Armas e equipamentos",
    h1: (j) => `Comparador de armas do ${j}: dano, precisão, manejo e alcance`,
    intro: "Até três armas lado a lado.", notas: "As quatro notas são as que o jogo mostra: dano, precisão, manejo e alcance.",
    exemplos: ["Laird 350", "556", "K17"],
    prontas: [["fincredible-laird-350", "internal-affairs-ff-sr", "cruel-huntsmans-sm-69"], ["clunker-556", "kolt-and-associates-556", "rauls-heist-556"], ["duke-1922", "hawk-and-little-38"]],
  },
};

export async function PaginaDoComparador({ tipo, game, jogo, itens, coletadoEm }: { tipo: TipoComparavel; game: string; jogo: string; itens: ItemComparavel[]; coletadoEm: string | null }) {
  const c = CONF[tipo];
  const path = `/${game}/${c.id}/`;
  // Só o que vai para a tela ganha o nome real: contas e perguntas seguem com os dados puros.
  const comReal = itensComReal(itens, tipo);
  const fichas = (await getPublishedEntries(game)).filter((e) => e.verification_status !== "desmentido" && e.spoiler_level !== "historia").map((e) => ({ ...e, url: entryUrl(e) }));
  const ligacoes = ligacoesDoComparador(tipo, game, fichas);
  const r = resumoDoComparador(itens);
  const faq = faqDoComparador(itens, tipo);
  const crumbs = [{ name: "Início", href: "/" }, { name: jogo, href: `/${game}/` }, { name: "Ferramentas", href: `/${game}/ferramentas/` }, { name: c.nome }];
  const outras = ferramentas.filter((f) => f.id !== c.id && f.status === "disponivel" && (tipo === "veiculos" ? ["veiculos", "venda", "vida-real"] : ["armas", "comparar-veiculos", "cofres"]).includes(f.id));
  const topo = ranking(itens, tipo, "media", 10);
  const prontas = c.prontas.map((p) => p.join(","));
  return (
    <div className="wrap pt-6">
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        breadcrumbLd(crumbs, path),
        { "@type": "WebApplication", name: `${c.nome} do ${jogo}`, url: abs(path), inLanguage: "pt-BR", applicationCategory: "GameApplication", operatingSystem: "Web",
          offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" }, about: { "@type": "VideoGame", name: "Grand Theft Auto VI" } },
        { "@type": "ItemList", name: `Os ${tipo === "veiculos" ? "veículos" : "armas"} com a maior média das notas`, itemListElement: topo.map((i, n) => ({ "@type": "ListItem", position: n + 1, name: i.nome })) },
        faqLd(faq),
      ] }} />
      <TrackView event="tool_view" params={{ tool: c.id, placement: "ferramenta" }} />
      <Breadcrumbs items={crumbs} />
      <header className="mt-4 mb-4 sm:mt-5 sm:mb-6 max-w-3xl">
        <p className="label text-gold mb-3 inline-flex items-center gap-2"><Icon name={c.icone} size={16} />Ferramenta · {c.finalidade}</p>
        <h1 className="text-[1.7rem] leading-[1.1] sm:text-5xl font-black">{c.h1(jogo)}</h1>
        <p className="mt-2 sm:mt-4 text-[0.95rem] sm:text-lg text-fg-muted">{c.intro}</p>
      </header>

      <Comparador tipo={tipo} itens={comReal} ligacoes={ligacoes} exemplos={c.exemplos} sugestoesIniciais={prontas} />
      <p className="mt-6 max-w-3xl text-fg-muted">{c.notas} São <strong className="text-fg">{plural(r.total, tipo === "veiculos" ? "veículo" : "arma", tipo === "veiculos" ? "veículos" : "armas")}</strong>, {r.duas} com a nota conferida em duas fontes.</p>
      <p className="mt-2 text-sm text-fg-subtle">{coletadoEm && <>Notas coletadas em <time dateTime={coletadoEm}>{formatDate(coletadoEm)}</time>. </>}Guia não oficial, sem ligação com a Rockstar Games.</p>
      <div className="mt-10"><QualENaVidaReal tipo={tipo} game={game} placement="comparador" /></div>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-metodo">
        <h2 id="h-metodo" className="text-2xl sm:text-3xl font-extrabold mb-3">De onde vêm as notas</h2>
        <p className="text-fg-muted">Cada {tipo === "veiculos" ? "veículo" : "arma"} tem {ESTATISTICAS[tipo].length} notas de 0 a 10, as mesmas que o jogo mostra. Não medimos nada no braço: juntamos duas bases públicas, a <a className="link" href="https://www.gtabase.com/gta-6/" rel="noopener nofollow" target="_blank">GTABase</a> e a <a className="link" href="https://www.dexerto.com/wikis/gta-6/" rel="noopener nofollow" target="_blank">Dexerto</a>, e conferimos uma contra a outra.</p>
        <ul className="mt-3 flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
          <li><strong className="text-ok">Confere em duas fontes</strong> ({r.duas}): as duas trazem o mesmo número em todas as notas.</li>
          <li><strong className="text-fg">Uma fonte só</strong> ({r.uma}): só uma das bases tem o item. O número pode estar certo, mas ninguém conferiu.</li>
          {r.divergem > 0 && <li><strong className="text-orange">Fontes divergem</strong> ({r.divergem}): as duas discordam. A barra mostra a nota da GTABase; a linha de conferência mostra as duas.</li>}
        </ul>
        <ul className="mt-3 flex flex-col gap-1.5 text-fg-muted list-disc pl-5">
          {ESTATISTICAS[tipo].map((e) => <li key={e.id}><strong className="text-fg">{e.nome}:</strong> {e.ajuda}</li>)}
        </ul>
        <p className="mt-3 text-fg-muted">A média que aparece no resumo é uma conta nossa, não uma nota do jogo. {tipo === "veiculos" ? "Versões de destaque costumam repetir a nota do modelo base: o que muda é a pintura e onde achar." : "Armas brancas não têm nota e ficam fora."} Viu um número diferente no seu jogo? <Link className="link" href={`/enviar-descoberta/?tipo=correcao&assunto=${tipo === "veiculos" ? "veiculo" : "arma"}`}>Avise a gente</Link>.</p>
      </section>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-faq">
        <h2 id="h-faq" className="text-2xl sm:text-3xl font-extrabold mb-5">Perguntas sobre o comparador</h2>
        <FaqList items={faq} />
      </section>

      <section className="mt-14 max-w-3xl" aria-labelledby="h-depois">
        <h2 id="h-depois" className="text-2xl sm:text-3xl font-extrabold mb-3">Escolheu? Agora vá buscar</h2>
        <ul className="flex flex-col gap-2 list-disc pl-5">
          {tipo === "veiculos" ? <>
            <li><Link className="link" href={`/${game}/carros-raros/`}>Localizador de carros raros</Link>: <span className="text-fg-muted">onde fica cada nave de destaque e o que precisa para levar.</span></li>
            <li><Link className="link" href={`/${game}/calculadora-de-venda-de-carros/`}>Calculadora de venda</Link>: <span className="text-fg-muted">quanto sobra se você vender em vez de guardar.</span></li>
            <li><Link className="link" href={`/${game}/carros-da-vida-real/`}>Carros da vida real</Link>: <span className="text-fg-muted">o carro de verdade que cada um lembra, conferido em duas fontes.</span></li>
          </> : <>
            <li><Link className="link" href={`/${game}/armas-secretas/`}>Localizador de armas secretas</Link>: <span className="text-fg-muted">onde ficam as armas únicas e as que dá para perder.</span></li>
            <li><Link className="link" href={`/${game}/codigos-de-cofres/`}>Códigos de cofres</Link>: <span className="text-fg-muted">algumas armas ficam atrás de porta com senha.</span></li>
          </>}
        </ul>
      </section>

      <div className="mt-14"><AppCta cta={tipo === "veiculos" ? convitesDoApp.veiculos : convitesDoApp.armas} placement={`ferramenta_${c.id}`} video={false} /></div>

      <div className="mt-8"><SeguirCanal placement={`ferramenta_${c.id}`} /></div>

      {outras.length > 0 && (
        <section className="mt-14" aria-labelledby="h-outras">
          <h2 id="h-outras" className="text-2xl sm:text-3xl font-extrabold mb-5">Mais para o seu corre</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{outras.map((f) => <li key={f.id}><CartaoFerramenta f={f} game={game} placement={`ferramenta_${c.id}_outras`} /></li>)}</ul>
          <p className="mt-5"><Link className="link" href={`/${game}/ferramentas/`}>Ver todas as ferramentas</Link></p>
        </section>
      )}
    </div>
  );
}
