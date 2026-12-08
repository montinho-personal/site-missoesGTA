import Link from "next/link";
import { Icon } from "../Icon";
import { TrackLink } from "../client";
import { BotaoAbri, CodigoPlaca } from "./cofres-client";
import { BotoesDaColecao, DadosDoVeiculo } from "./veiculos-client";
import { BotoesDoAchado, ImpactoNaMeta } from "./grana-client";
import { BotoesDaArma } from "./armas-client";
import { tipoDeArmaInfo, type Arma } from "@/lib/armas";
import type { Achado } from "@/lib/grana";
import { fmtDinheiro } from "@/lib/dinheiro";
import { estiloNome, linkDaMeta, linkDoComparador, objetivoDoVeiculo, raridadeInfo, tipoNome, corNome, type Veiculo } from "@/lib/veiculos";
import { rotaDa, type Ferramenta } from "@/lib/ferramentas";
import { tipoLabel, type ItemDeCofre } from "@/lib/cofres";

/** Card de uma ferramenta: usado na central, na página inicial e nas categorias. */
export function CartaoFerramenta({ f, game = "gta-6", placement, destaque }: { f: Ferramenta; game?: string; placement: string; destaque?: string }) {
  return (
    <article className="card p-5 h-full flex flex-col gap-3">
      <span className="text-gold"><Icon name={f.icone} size={30} /></span>
      <h3 className="text-xl font-extrabold leading-snug">
        <TrackLink href={rotaDa(f, game)} className="card-cover hover:text-pink" event="article_tool_cta_clicked" params={{ tool: f.id, placement }}>{f.nome}</TrackLink>
      </h3>
      <p className="text-[0.97rem] text-fg-muted grow">{f.descricao}</p>
      {destaque && <p className="label text-cyan">{destaque}</p>}
    </article>
  );
}

/**
 * Convite para uma ferramenta dentro de um artigo ou categoria. Leva uma busca compacta:
 * o leitor digita ali mesmo e cai no resultado (funciona sem JavaScript, é um formulário comum).
 */
export function ConviteFerramenta({ f, game = "gta-6", placement, context, busca = true }: { f: Ferramenta; game?: string; placement: string; context?: string; busca?: boolean }) {
  const href = rotaDa(f, game);
  return (
    <aside aria-label={`Ferramenta: ${f.nome}`} className="card border-gold/40 p-5 sm:p-6 max-w-3xl no-print">
      <p className="label text-gold inline-flex items-center gap-2"><Icon name={f.icone} size={16} />Ferramenta do arquivo</p>
      <p className="mt-2 font-display text-xl sm:text-2xl font-extrabold leading-tight">{f.convite.titulo}</p>
      <p className="mt-1.5 text-fg-muted">{f.convite.texto}</p>
      {busca && (
        <form action={href} role="search" className="mt-4 flex gap-2">
          <label className="sr-only" htmlFor={`conv-${f.id}-${placement}`}>Buscar em {f.nome}</label>
          <input id={`conv-${f.id}-${placement}`} name="q" type="search" className="field grow" placeholder={f.id === "veiculos" ? "Ex.: infernus, supercarro roxo…" : "Ex.: motel, bunker, garagem…"} autoComplete="off" enterKeyHint="search" />
          <button type="submit" className="btn btn-primary shrink-0">Buscar</button>
        </form>
      )}
      <p className="mt-3"><TrackLink href={href} className="link inline-flex items-center gap-1.5 py-1" event="article_tool_cta_clicked" params={{ tool: f.id, placement, context: context ?? "" }}>{f.convite.botao}<Icon name="arrow" size={15} /></TrackLink></p>
    </aside>
  );
}

/** Na ficha: os códigos do lugar logo depois da resposta rápida, grandes e com botão de copiar. */
export function CodigosDaFicha({ entryId, itens, game, regiao }: { entryId: string; itens: ItemDeCofre[]; game: string; regiao?: { slug: string; nome: string; temPagina: boolean } | null }) {
  const comCodigo = itens.filter((i) => i.codigo);
  if (comCodigo.length === 0) return null;
  return (
    <section id="codigos" aria-labelledby="h-codigos" className="card border-gold/50 p-5 sm:p-6 max-w-3xl scroll-mt-24">
      <h2 id="h-codigos" className="label text-gold inline-flex items-center gap-2"><Icon name="lock" size={16} />{comCodigo.length === 1 ? "Código deste lugar" : "Códigos deste lugar"}</h2>
      <ul className="mt-3 flex flex-col gap-3">
        {comCodigo.map((i) => (
          <li key={i.id} className="rounded-xl border border-ink-600 bg-ink-900/60 p-3.5 sm:p-4">
            <CodigoPlaca codigo={i.codigo!} abre={i.abre} localId={entryId} origem="ficha" />
            <p className="mt-2 text-[0.97rem]"><span className="label text-cyan mr-2">{tipoLabel[i.tipo]}</span>{i.abre}</p>
            <div className="mt-3 no-print"><BotaoAbri item={i} localId={entryId} origem="ficha" /></div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-fg-subtle">O código vale o que vale o selo desta ficha: confira o selo antes de atravessar o mapa.</p>
      <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem] no-print">
        <TrackLink href={regiao?.temPagina ? `/${game}/codigos-de-cofres/regiao/${regiao.slug}/` : `/${game}/codigos-de-cofres/`} className="link inline-flex items-center gap-1.5 py-1.5" event="article_tool_cta_clicked" params={{ tool: "cofres", placement: "ficha_codigos", context: entryId }}>
          {regiao?.temPagina ? `Mais códigos em ${regiao.nome}` : "Ver todos os códigos de cofres"}<Icon name="arrow" size={15} />
        </TrackLink>
        <Link href={`/enviar-descoberta/?tipo=correcao&assunto=codigo&ref=${entryId}`} className="py-1.5 text-fg-subtle underline underline-offset-4 hover:text-fg">Não funcionou? Avise a gente</Link>
      </p>
    </section>
  );
}

/** Na ficha: o quadro de cada veículo que ela registra, com os dados do catálogo, a coleção do jogador e os atalhos. */
export function VeiculosDaFicha({ veiculos, game, somavel, appBase }: { veiculos: Veiculo[]; game: string; somavel: boolean; appBase: string }) {
  if (veiculos.length === 0) return null;
  return (
    <section id="veiculo" aria-labelledby="h-veiculo" className="card border-gold/50 p-5 sm:p-6 max-w-3xl scroll-mt-24">
      <h2 id="h-veiculo" className="label text-gold inline-flex items-center gap-2"><Icon name="car" size={16} />{veiculos.length === 1 ? "Veículo desta ficha" : "Veículos desta ficha"}</h2>
      <ul className="mt-3 flex flex-col gap-3">
        {veiculos.map((v) => { const r = raridadeInfo[v.raridade]; const meta = linkDaMeta(game, v); return (
          <li key={v.id} className="rounded-xl border border-ink-600 bg-ink-900/60 p-3.5 sm:p-4">
            <p className="font-display text-xl font-extrabold leading-snug">{v.nome}</p>
            <p className="mt-1 text-sm text-fg-subtle">{[v.fabricante, v.estilo ? estiloNome[v.estilo] : tipoNome[v.tipo], v.cores.map((c) => corNome[c]).join(" e ") || null].filter(Boolean).join(" · ")}</p>
            <p className="mt-2"><span className={`badge tone-${r.tom}`}>{r.nome}</span> <span className="text-sm text-fg-subtle">{r.porque} Classificação do site, não do jogo.</span></p>
            <div className="mt-3"><DadosDoVeiculo v={v} /></div>
            <div className="mt-3.5 no-print"><BotoesDaColecao id={v.id} nome={v.nome} origem="ficha" /></div>
            {(meta || v.venda) && (
              <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem] no-print">
                {meta && <TrackLink href={meta} className="link inline-flex items-center gap-1.5 py-1" event="vehicle_goal_created" params={{ tool: "veiculos", vehicle_id: v.id, placement: "ficha", kind: "registro" }}><Icon name="cash" size={15} />Quanto falta para registrar?</TrackLink>}
                {v.venda && <TrackLink href={`/${game}/calculadora-de-venda-de-carros/?carro=${encodeURIComponent(v.id)}`} className="link inline-flex items-center gap-1.5 py-1" event="article_tool_cta_clicked" params={{ tool: "venda", placement: "ficha_veiculo", context: v.id }}><Icon name="cash" size={15} />Quanto sobra se eu vender?</TrackLink>}
                {somavel && v.venda && <TrackLink href={`/${game}/calculadora-de-dinheiro/?somar=${encodeURIComponent(v.ficha)}`} className="link inline-flex items-center gap-1.5 py-1" event="vehicle_goal_created" params={{ tool: "veiculos", vehicle_id: v.id, placement: "ficha", kind: "venda" }}><Icon name="cash" size={15} />Simular a venda na minha meta</TrackLink>}
              </p>
            )}
            {v.refComparador && (
              <p className="mt-2 text-[0.95rem] no-print">
                <TrackLink href={linkDoComparador(appBase, [v.refComparador], objetivoDoVeiculo(v), "ficha_veiculo")} className="link inline-flex items-center gap-1.5 py-1" event="cta_click" params={{ cta_key: "comparador_ficha", tool: "veiculos", vehicle_id: v.id, placement: "ficha" }}>Comparar com outros no aplicativo<Icon name="arrow" size={15} /></TrackLink>
                <span className="block text-sm text-fg-subtle">Lado a lado, pelo que você quer: fácil de pegar, antes que suma, colecionar ou guardar. O aplicativo é pago.</span>
              </p>
            )}
          </li>
        ); })}
      </ul>
      <p className="mt-3 text-sm text-fg-subtle">A coleção fica só neste aparelho. Os valores são os relatados nas fontes desta ficha.</p>
      <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem] no-print">
        <TrackLink href={`/${game}/carros-raros/`} className="link inline-flex items-center gap-1.5 py-1.5" event="article_tool_cta_clicked" params={{ tool: "veiculos", placement: "ficha_veiculo", context: veiculos[0].ficha }}>Ver todos os carros raros<Icon name="arrow" size={15} /></TrackLink>
        {veiculos[0].regiao && <TrackLink href={`/${game}/carros-raros/?regiao=${veiculos[0].regiao}`} className="py-1.5 text-fg-subtle underline underline-offset-4 hover:text-fg" event="vehicle_related_clicked" params={{ tool: "veiculos", placement: "ficha_veiculo", region: veiculos[0].regiao }}>Mais máquinas em {veiculos[0].regiaoNome}</TrackLink>}
      </p>
    </section>
  );
}

/**
 * O quadro do Faro de Grana dentro da ficha: a ficha já diz onde fica e o que tem; aqui o jogador só marca o que fez
 * e segue para o resto da região. É o mesmo registro da ferramenta (mesmo id), então nada é contado duas vezes.
 */
export function AchadoDaFicha({ a, game, regiaoTemPagina }: { a: Achado | null; game: string; regiaoTemPagina: boolean }) {
  if (!a) return null;
  const href = regiaoTemPagina && a.regiao ? `/${game}/dinheiro-escondido/regiao/${a.regiao}/` : `/${game}/dinheiro-escondido/`;
  return (
    <section id="achado" aria-labelledby="h-achado" className="card border-gold/50 p-5 sm:p-6 max-w-3xl scroll-mt-24 no-print">
      <h2 id="h-achado" className="label text-gold inline-flex items-center gap-2"><Icon name="cash" size={16} />Já passou por aqui?</h2>
      <p className="mt-2 text-fg-muted">{a.valor !== null ? <>As fontes falam em <strong className="text-gold">até {fmtDinheiro(a.valor)}</strong>{a.dependeDeVenda ? ", e parte disso só vira dinheiro depois de vender" : ""}.</> : "Nenhuma fonte informa quanto vale esta recompensa."} Marque o que você já fez: fica só no seu aparelho.</p>
      <div className="mt-3"><BotoesDoAchado a={a} origem="ficha" /></div>
      <div className="mt-3"><ImpactoNaMeta valor={a.valor} dependeDeVenda={a.dependeDeVenda} /></div>
      <p className="mt-3"><TrackLink href={href} className="link inline-flex items-center gap-1.5 py-1" event="article_tool_cta_clicked" params={{ tool: "grana", placement: "ficha_achado", context: a.id }}>{regiaoTemPagina && a.regiaoNome ? `O que mais tem escondido em ${a.regiaoNome}` : "Ver todo o dinheiro escondido"}<Icon name="arrow" size={15} /></TrackLink></p>
    </section>
  );
}

/**
 * Quadro "Arma desta ficha": aparece na ficha que tem arma e ainda não tem outro quadro de ferramenta (veículo, corre ou achado).
 * Usa o mesmo registro do Arsenal Escondido. Só diz o que a ficha registra.
 */
export function ArmaDaFicha({ a, game, regiaoTemPagina }: { a: Arma | null; game: string; regiaoTemPagina: boolean }) {
  if (!a) return null;
  const href = regiaoTemPagina && a.regiao ? `/${game}/armas-secretas/regiao/${a.regiao}/` : `/${game}/armas-secretas/`;
  const marcas = [a.unica ? "única" : null, a.silenciada ? "com silenciador" : null, a.dourada ? "dourada" : null].filter(Boolean);
  return (
    <section id="arma" aria-labelledby="h-arma" className="card border-cyan/50 p-5 sm:p-6 max-w-3xl scroll-mt-24 no-print">
      <h2 id="h-arma" className="label text-cyan inline-flex items-center gap-2"><Icon name="target" size={16} />Arma desta ficha</h2>
      <p className="mt-2 text-fg-muted">
        {a.tipos.map((t) => tipoDeArmaInfo[t].nome).join(", ")}{marcas.length ? `: a ficha diz que é ${marcas.join(", ")}` : ""}.
        {a.perdivel === true ? <strong className="text-orange"> Dá para perder: pegue antes de avançar na história.</strong> : null}
        {" "}Marque quando pegar: fica só no seu aparelho.
      </p>
      <div className="mt-3"><BotoesDaArma a={a} origem="ficha" /></div>
      <p className="mt-3"><TrackLink href={href} className="link inline-flex items-center gap-1.5 py-1" event="article_tool_cta_clicked" params={{ tool: "armas", placement: "ficha_arma", context: a.id }}>{regiaoTemPagina && a.regiaoNome ? `Outras armas em ${a.regiaoNome}` : "Ver todas as armas secretas"}<Icon name="arrow" size={15} /></TrackLink></p>
    </section>
  );
}
