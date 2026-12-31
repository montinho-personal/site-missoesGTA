import Link from "next/link";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { AppCta, Breadcrumbs, EntryGrid, FaqList, JsonLd, SpoilerBadge, StatusBadge } from "@/components/ui";
import { FavButton, RevealButton, TrackView } from "@/components/client";
import { ShareSheet } from "@/components/ShareSheet";
import { Icon } from "@/components/Icon";
import { entryUrl, getCtas, getEntry, getEntryChanges, getPublishedEntries, nearbyEntries, relatedEntries, toCard } from "@/server/content";
import { TipVideos } from "@/components/TipVideos";
import { VideoDoCanal } from "@/components/VideoDoCanal";
import { VerNoInstagram } from "@/components/VerNoInstagram";
import { ArteDoArtigo } from "@/components/ArteDoArtigo";
import { ALTURA_COMPARTILHAR, arteDoArtigo, caminhoDaArte, caminhoDeCompartilhar, LADO, maisNova } from "@/lib/artes-resumo";
import { QuadroDeGaragens } from "@/components/QuadroDeGaragens";
import { MontinhoTreino } from "@/components/MontinhoTreino";
import { campanhaDoTreino } from "@/lib/treino";
import { ehProprio, videosFor } from "@/server/tips";
import { VideoDoGuia } from "@/components/VideoDoGuia";
import { segundosDoVideo, tituloLimpo, videoDoGuiaLd } from "@/lib/videos-do-canal";
import { apelidosDe } from "@/lib/apelidos";
import { VideoDoApp } from "@/components/VideoDoApp";
import { SeguirCanal } from "@/components/SeguirCanal";
import { appUrl } from "@/server/access";
import { saleConfig } from "@/server/mercadopago";
import { AppPitch } from "@/components/AppPitch";
import { AppQuickPitch } from "@/components/AppQuickPitch";
import { notFoundOrRedirect } from "@/server/route-helpers";
import { breadcrumbLd, faqLd, imagemLd, pageMeta } from "@/lib/seo";
import { entryFaq, entrySeoDescription, entrySeoTitle, withBrand } from "@/lib/seo-entry";
import { evidenceLabel, factValue, formatDate, precisionInfo, rewardTypeLabel, statusInfo } from "@/lib/labels";
import { abs, canal, site } from "@/lib/site";
import { appConfig } from "@/lib/app-config";
import { CarroNaVidaReal, QualENaVidaReal } from "@/components/CarroReal";
import { fotoDoCarro, fotoDoPremio } from "@/lib/premios";
import { faqDoCarroReal, reaisDaPagina } from "@/lib/carro-real";
import { comCarroReal, getArmasReais, getCarrosReais, getRelogiosReais, custosDaFicha, notasDoReal, precoDoReal } from "@/server/carro-real";
import { AchadoDaFicha, ArmaDaFicha, CodigosDaFicha, ConviteFerramenta, VeiculosDaFicha } from "@/components/ferramentas/ui";
import { armaDaFicha, montarArsenal, regioesComPaginaDeArmas } from "@/lib/armas";
import { achadoDaFicha, montarAchados, regioesComPaginaDeAchados } from "@/lib/grana";
import { montarVeiculos } from "@/lib/veiculos";
import { correDaFicha, montarCorres, regioesComPaginaDeCorres, vizinhanca } from "@/lib/corres";
import { CorreDaFicha } from "@/components/ferramentas/corres-client";
import { MiniCalculadora } from "@/components/ferramentas/dinheiro-client";
import { MiniVenda } from "@/components/ferramentas/venda-client";
import { falaDeCofre, montarLocais, regioesComPagina, semSecaoDeCodigos } from "@/lib/cofres";
import { ferramenta } from "@/lib/ferramentas";

export const revalidate = 600;
export async function generateStaticParams() {
  return (await getPublishedEntries()).map((e) => ({ game: e.game_slug, categoria: e.category_slug, slug: e.slug }));
}

type Props = PageProps<"/[game]/[categoria]/[slug]">;
const isGuideKind = (e: { kind: string }) => e.kind === "guia";

export async function generateMetadata({ params }: Props) {
  const { game, categoria, slug } = await params;
  const e = await getEntry(game, categoria, slug);
  if (!e) return {};
  const arte = arteDoArtigo(e.id);
  return pageMeta({
    title: withBrand(entrySeoTitle(e)), absoluteTitle: true, description: entrySeoDescription(e),
    path: entryUrl(e), type: "article", published: e.published_at, modified: maisNova(e.updated_at, arte),
    imagem: arte && { url: caminhoDeCompartilhar(arte), alt: arte.alt },
  });
}

function Fact({ label, value, icon }: { label: string; value: string | null; icon: string }) {
  const f = factValue(value);
  return (
    <div className="p-4">
      <dt className="label text-fg-subtle flex items-center gap-2"><span className="text-cyan"><Icon name={icon} size={17} /></span>{label}</dt>
      <dd className={`mt-1.5 ${f.known ? "" : "text-fg-subtle italic"}`}>{f.text}</dd>
    </div>
  );
}

export default async function EntryPage({ params }: Props) {
  const { game, categoria, slug } = await params;
  const path = `/${game}/${categoria}/${slug}/`;
  const e = await getEntry(game, categoria, slug);
  if (!e) await notFoundOrRedirect(path);
  const entry = e!;
  const [all, ctas, changes, sale, videos] = await Promise.all([getPublishedEntries(game), getCtas(), getEntryChanges(entry.id), saleConfig(), videosFor(entry.id)]);
  // Vídeo do próprio canal: no site vira capa que leva ao app (D-073 do app). Só o YouTube tem capa estável.
  const doCanal = videos.filter((v) => ehProprio(v) && v.platform === "youtube");
  const doGuia = doCanal[0];
  const nearby = nearbyEntries(entry, all);
  // O argumento do aplicativo usa os dados desta ficha; sem pino, vídeo ou vizinho, fica o CTA comum.
  const sameRegion = entry.region_id ? all.filter((x) => x.id !== entry.id && x.region_id === entry.region_id).length : 0;
  const hasPitch = !isGuideKind(entry) && (Boolean(entry.coords) || nearby.length > 0 || sameRegion > 0 || entry.sources.some((s) => s.tipo === "video"));
  const related = relatedEntries(entry, all);
  // Buscador de códigos: a ficha com código mostra o quadro no topo; a que só fala de cofre ganha o convite para a ferramenta.
  const cofres = montarLocais(all);
  const codigos = (cofres.find((l) => l.id === entry.id)?.itens ?? []).filter((i) => i.codigo);
  const regiaoDosCofres = entry.region_slug && entry.region_name ? { slug: entry.region_slug, nome: entry.region_name, temPagina: regioesComPagina(cofres).some((r) => r.slug === entry.region_slug) } : null;
  const convidaCofres = codigos.length === 0 && falaDeCofre(entry);
  const guiaDeDinheiro = isGuideKind(entry) && (entry.category_slug === "dinheiro" || entry.tags.some((t) => t === "dinheiro" || t === "tema:dinheiro"));
  // Radar de carros raros: a ficha com veículo catalogado mostra o quadro dele; guia ou ficha de veículo sem registro leva o convite.
  const veiculos = comCarroReal(montarVeiculos(all).filter((v) => v.ficha === entry.id));
  // Carro real que cada carro citado lembra: na ficha, o dela em destaque; no artigo, a lista dos citados.
  const reais = entry.verification_status !== "desmentido" ? reaisDaPagina(entry, getCarrosReais(game), getArmasReais(game), entry.category_slug === "armas-e-itens", getRelogiosReais(game)) : { principais: [], citados: [] };
  const convidaVeiculos = veiculos.length === 0 && (entry.category_slug === "veiculos" || entry.id === "gta6-0017" || entry.tags.some((t) => t === "tema:veiculos" || t === "veiculo"));
  // Ficha de veículo com valor de venda: o convite é a calculadora de venda já com o carro (um convite por ficha).
  const vendavel = entry.verification_status !== "desmentido" ? veiculos.find((v) => v.venda) ?? null : null;
  const treino = campanhaDoTreino(entry);
  // Faro de Grana: ficha com dinheiro, cofre, mercadoria ou item valioso ganha o quadro de marcar (mesmo id da ferramenta). Ficha de veículo já tem o quadro da coleção.
  const achados = montarAchados(all);
  // Ficha que é missão, roubo, encontro ou evento ganha o quadro do Corre Fora do Radar no lugar do quadro do achado: um registro só por ficha.
  const corres = montarCorres(all);
  const corre = entry.verification_status !== "desmentido" ? correDaFicha(entry.id, corres) : null;
  const vizinhos = corre ? vizinhanca(corre, corres) : null;
  const achadoBruto = entry.verification_status !== "desmentido" ? achadoDaFicha(entry.id, achados) : null;
  const achado = veiculos.length === 0 && !corre ? achadoBruto : null;
  // Arsenal Escondido: ficha com arma e sem outro quadro ganha o quadro da arma. Quem já tem quadro recebe o link no fim da ficha.
  const arsenal = montarArsenal(all);
  const armaBruta = entry.verification_status !== "desmentido" ? armaDaFicha(entry.id, arsenal) : null;
  const arma = armaBruta && veiculos.length === 0 && !corre && !achado ? armaBruta : null;
  const corpo = codigos.length > 0 ? semSecaoDeCodigos(entry.body_md) : entry.body_md;
  const st = statusInfo[entry.verification_status];
  const isGuide = entry.kind === "guia";
  const notasReais = Object.fromEntries(reais.principais.map((c) => [c.id, notasDoReal(`${entry.title} . ${entry.reward ?? ""}`, c)]));
  const carroGrande = fotoDoCarro(entry.app_ref);
  // Com a foto grande no alto, o círculo do prêmio seria a mesma imagem duas vezes.
  const foto = carroGrande ? null : fotoDoPremio(entry.app_ref);
  const temReal = reais.principais.length + reais.citados.length > 0;
  const naEntrada = !isGuide || entry.category_slug === "veiculos" || entry.category_slug === "armas-e-itens";
  // Relógio, carta e faca não são assunto do tradutor de armas: só quem tem arma no Arsenal recebe o convite.
  const convidaReal = game !== "gta-6" || entry.verification_status === "desmentido" ? null : entry.category_slug === "veiculos" ? "veiculos" as const : entry.category_slug === "armas-e-itens" && armaBruta && !entry.app_ref?.includes("relogio") && !/faca|knife|relógio|carta/i.test(entry.title) ? "armas" as const : null;
  const crumbs = [{ name: "Início", href: "/" }, { name: "GTA 6", href: `/${game}/` }, { name: entry.category_name, href: `/${game}/${categoria}/` }, { name: entry.title }];
  const url = abs(path);
  const shareCtx = { kind: "ficha" as const, url, title: entry.title, category: categoria, spoiler: entry.spoiler_level };

  const faq = [...entryFaq(entry), ...faqDoCarroReal(reais.principais, entry.category_slug === "veiculos" || entry.category_slug === "armas-e-itens"),
    ...(entry.id === "gta6-relogios-de-luxo" ? [{ q: "Os relógios do GTA 6 imitam marcas de verdade?", a: "Lembram, sim. Crowex lembra a Rolex, Novak Laurent lembra a Patek Philippe e B&G Ark Royal lembra a Audemars Piguet, segundo The Tab, Man of Many e GIGA. A Rockstar não confirma." }] : [])];
  const toc = [
    codigos.length > 0 && { id: "codigos", label: codigos.length === 1 ? "Código" : "Códigos" },
    temReal && naEntrada && { id: "vida-real", label: "Na vida real" },
    !isGuide && { id: "ficha", label: "Ficha da descoberta" },
    entry.steps.length > 0 && { id: "passo-a-passo", label: "Passo a passo" },
    corpo && { id: "detalhes", label: "Detalhes" },
    entry.common_mistakes.length > 0 && { id: "erros-comuns", label: "Erros comuns" },
    entry.troubleshooting.length > 0 && { id: "problemas", label: "Se não funcionar" },
    temReal && !naEntrada && { id: "vida-real", label: "Na vida real" },
    { id: "verificacao", label: "Como sabemos" },
    faq.length > 0 && { id: "perguntas", label: "Perguntas frequentes" },
  ].filter(Boolean) as { id: string; label: string }[];

  // O Short do canal entra no schema do artigo: a capa dele está na página (e leva ao app).
  // Sem lugar no app, o Short toca na própria página: o schema ganha o embedUrl.
  // Página sem lugar no app pode ter mais de um Short (o guia GTA 6 x GTA 5 tem dois): todos entram no schema.
  const videosLd = (entry.app_ref ? doCanal.slice(0, 1) : doCanal).map((v) => videoDoGuiaLd(v, entry.direct_answer || entry.summary, !entry.app_ref)).filter((v) => v !== null);
  const videoLd = videosLd.length > 1 ? videosLd : videosLd[0] ?? null;
  const apelidos = apelidosDe(entry.app_ref);
  const arte = arteDoArtigo(entry.id);
  const imagensLd = [
    ...(arte ? [
      imagemLd({ url: caminhoDaArte(arte), largura: LADO, altura: LADO, alt: arte.alt, legenda: arte.legenda }),
      imagemLd({ url: caminhoDeCompartilhar(arte), largura: LADO, altura: ALTURA_COMPARTILHAR, alt: arte.alt }),
    ] : []),
    ...(carroGrande ? [abs(carroGrande.src)] : []), // só o endereço: a imagem é do jogo, não nossa
    ...entry.media.filter((m) => m.tipo === "imagem").map((m) => m.url),
  ];
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbLd(crumbs, path),
      {
        "@type": "Article", "@id": `${url}#article`, mainEntityOfPage: url, headline: entry.title, description: entry.direct_answer || entry.summary,
        inLanguage: "pt-BR", datePublished: entry.published_at, dateModified: maisNova(entry.updated_at, arte), articleSection: entry.category_name,
        author: { "@type": "Organization", name: entry.author_name ?? site.name, url: abs("/sobre/") },
        publisher: { "@type": "Organization", name: site.name, url: abs("/") },
        about: { "@type": "VideoGame", name: "Grand Theft Auto VI" },
        ...(imagensLd.length ? { image: imagensLd } : {}),
        citation: entry.sources.map((s) => s.url),
        ...(videoLd ? { video: videoLd } : {}),
      },
      ...(faq.length ? [faqLd(faq)] : []),
    ],
  };

  return (
    <article className="wrap pt-6" data-spoiler={entry.spoiler_level}>
      <JsonLd data={ld} />
      <TrackView event="view_discovery" params={{ entry_id: entry.id, category: categoria, status: entry.verification_status }} />
      <Breadcrumbs items={crumbs} />

      <header className="mt-6 max-w-3xl">
        <p className="label text-cyan inline-flex items-center gap-2"><Icon name={entry.category_icon} size={16} />{entry.category_name}</p>
        <p className="label text-fg-subtle mt-1.5">Arquivo {entry.id.toUpperCase()}</p>
        <h1 className="mt-3 text-[2rem] leading-[1.08] sm:text-5xl font-black">{entry.title}</h1>
        {apelidos.length > 0 && (
          // Como os jogadores procuram (lista do app, D-074). Não diz que o jogo usa esses nomes.
          <p data-apelidos className="mt-3 text-[0.95rem] text-fg-muted"><span className="text-fg-subtle">Como os jogadores procuram:</span> {apelidos.slice(0, 4).join(" · ")}</p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <StatusBadge status={entry.verification_status} full />
          <SpoilerBadge level={entry.spoiler_level} />
        </div>
        <p className="mt-3 text-sm text-fg-subtle">
          Por <Link href="/sobre/" className="underline underline-offset-2 hover:text-fg">{entry.author_name ?? site.name}</Link>
          {" · "}Atualizado em <time dateTime={entry.updated_at}>{formatDate(entry.updated_at)}</time>
        </p>
      </header>

      <div className="relative mt-6">
        <div className="spoiler-veil absolute inset-x-0 top-0 z-10 card p-6 flex-col items-start gap-3 max-w-3xl">
          <p className="font-display text-xl font-bold">Segura essa fita: tem spoiler da história</p>
          <p className="text-fg-muted">Sua proteção contra spoilers está ligada. O conteúdo fica coberto até você decidir ver.</p>
          <RevealButton />
        </div>

        <div className="spoiler-content grid gap-10 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="min-w-0 flex flex-col gap-10">
            {carroGrande && (
              <figure data-foto-do-carro className="max-w-3xl" style={carroGrande.lado && { maxWidth: carroGrande.lado[0] }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={carroGrande.src} alt={carroGrande.alt} width={carroGrande.lado?.[0] ?? 1080} height={carroGrande.lado?.[1] ?? 810} fetchPriority="high" decoding="async" className="w-full h-auto rounded-2xl border border-ink-600 bg-ink-900" />
                <figcaption className="mt-2 text-sm text-fg-subtle">{carroGrande.nome}. Imagem do jogo: Rockstar Games.</figcaption>
              </figure>
            )}
            {/* Resposta primeiro */}
            <section aria-labelledby="h-resposta" className="card border-pink/50 p-5 sm:p-6 max-w-3xl">
              <h2 id="h-resposta" className="label text-pink mb-2">Resposta rápida</h2>
              <p className="text-lg sm:text-xl leading-relaxed">{entry.direct_answer || entry.summary}</p>
              {foto && (
                <div data-premio-foto className="mt-4 flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={foto} alt={`Foto do prêmio: ${entry.reward ?? entry.title}`} width={400} height={400} decoding="async" className="size-28 sm:size-32 shrink-0 rounded-full border-[3px] border-gold object-cover bg-ink-900" />
                  <p className="min-w-0"><span className="block text-sm text-fg-subtle">Prêmio</span><strong className="text-gold leading-snug line-clamp-4">{entry.reward ?? entry.title}</strong></p>
                </div>
              )}
              <div className="mt-4 flex flex-wrap gap-2.5 no-print">
                <FavButton id={entry.id} title={entry.title} withLabel />
              </div>
              <div className="mt-3 no-print">
                <ShareSheet compact ctx={shareCtx} storyPath={`${path}story/`} />
              </div>
            </section>

            {/* O código é o que a pessoa veio buscar: fica logo abaixo da resposta, antes de qualquer convite. */}
            <CodigosDaFicha entryId={entry.id} itens={codigos} game={game} regiao={regiaoDosCofres} />

            {/* Arte-resumo nossa: os números do artigo numa imagem, logo depois da resposta. */}
            {arte && <ArteDoArtigo arte={arte} />}

            {/* Só no artigo de garagens: todas elas, com filtros. */}
            {entry.id === "gta6-garagens" && <QuadroDeGaragens game={game} />}

            {/* Página de carro ou de arma: o nome real logo na entrada (dono, 30/12/2026). Sem nenhum citado, entra o convite do tradutor. */}
            {naEntrada && (temReal ? <CarroNaVidaReal notas={notasReais} custos={custosDaFicha(entry)} precos={Object.fromEntries(reais.principais.map((c) => [c.id, precoDoReal(c, notasReais[c.id]?.item ?? null)]))} leve={entry.requirements?.includes("US$") ? entry.requirements : null} unica={/[úu]nic[ao]/i.test(entry.reward ?? "")} principais={reais.principais} citados={reais.citados} game={game} context={entry.id} />
              : convidaReal && <div className="max-w-3xl"><QualENaVidaReal tipo={convidaReal} game={game} placement="entrada_do_guia" /></div>)}

            {/* Treino de Leonida: os vídeos aprovados desta dica, logo depois da resposta. */}
            {doGuia && !entry.app_ref
              ? <VideoDoCanal context={entry.id} videos={doCanal.map((v) => ({ videoId: v.video_id, title: tituloLimpo(v.title) }))} inscrever={canal.inscrever} />
              : doGuia && entry.app_ref
              ? <VideoDoGuia context={entry.id} videoId={doGuia.video_id} segundos={segundosDoVideo(doGuia.video_id)} title={tituloLimpo(doGuia.title)} href={`${(await appUrl()).replace(/\/$/, "")}/s/${encodeURIComponent(entry.app_ref)}?utm_source=site&utm_medium=video&utm_campaign=${encodeURIComponent(entry.app_ref)}`} />
              : <TipVideos videos={videos.map((v) => ({ id: v.id, platform: v.platform, video_id: v.video_id, url: v.url, title: v.title, creator_name: v.creator_name, creator_url: v.creator_url }))} context={entry.id} appHref={videos.length ? `${(await appUrl()).replace(/\/$/, "")}/app/treino?utm_source=site&utm_medium=dica&utm_campaign=treino_de_leonida#${encodeURIComponent(entry.id)}` : undefined} />}

            {/* O mesmo assunto em Reel do nosso Instagram, quando existe. */}
            <VerNoInstagram context={entry.id} />

            {/* Artigo (guia): o vídeo de apresentação do app toca aqui, logo depois da resposta. Nas fichas ele já vem no convite abaixo. */}
            {isGuideKind(entry) && <VideoDoApp slug={entry.slug} total={all.filter((x) => x.app_ref).length} context={entry.id} />}

            {entry.summary && entry.direct_answer && <p className="max-w-3xl text-fg-muted text-lg">{entry.summary}</p>}

            {/* O app aparece cedo, ensinando a fazer ESTA descoberta nele, com o preço à vista. */}
            {!isGuideKind(entry) && <AppQuickPitch entry={entry} nearby={nearby.length} sameRegion={sameRegion} total={all.filter((x) => x.app_ref).length} sale={sale} />}

            {entry.verification_status !== "desmentido" && <VeiculosDaFicha veiculos={veiculos} game={game} appBase={(await appUrl()).replace(/\/$/, "")} somavel={!isGuideKind(entry) && typeof entry.reward_value === "number" && entry.reward_value > 0} />}

            {!isGuide && (
              <section aria-labelledby="ficha" className="max-w-3xl">
                <h2 id="ficha" className="text-2xl font-extrabold mb-4">Ficha da descoberta</h2>
                <dl className="card grid sm:grid-cols-2 [&>div]:border-b [&>div]:border-ink-600 sm:[&>div:nth-child(odd)]:border-r overflow-hidden">
                  <Fact icon="pin" label="Onde fica" value={entry.location_text} />
                  {entry.region_name && <Fact icon="compass" label="Região" value={entry.region_name} />}
                  {entry.pin_precision && <Fact icon="target" label="Precisão do local" value={`${precisionInfo[entry.pin_precision].label}. ${precisionInfo[entry.pin_precision].text}`} />}
                  <Fact icon="flag" label="Como reconhecer o lugar" value={entry.landmark} />
                  <Fact icon="users" label="Personagem necessário" value={entry.character_req} />
                  {entry.requirements && <Fact icon="shield" label="O que levar e fazer antes" value={entry.requirements} />}
                  <Fact icon="file" label="Capítulo" value={entry.progress_required} />
                  <Fact icon="clock" label="Horário ou condições" value={entry.conditions} />
                  <Fact icon="cash" label="Recompensa" value={entry.reward ?? (entry.reward_type === "nenhuma" ? "n/a" : null)} />
                  <Fact icon="radar" label="Dá para repetir?" value={entry.repeatable} />
                  <Fact icon="info" label="Dá para perder?" value={entry.missable} />
                </dl>
                {entry.reward_type && rewardTypeLabel[entry.reward_type] && <p className="mt-2 text-sm text-fg-subtle">Tipo de recompensa: {rewardTypeLabel[entry.reward_type]}.</p>}
              </section>
            )}

            {corre && vizinhos && <CorreDaFicha c={corre} game={game} dependeDeVenda={Boolean(achadoBruto?.dependeDeVenda)} regiaoTemPagina={Boolean(corre.regiao) && regioesComPaginaDeCorres(corres).some((r) => r.slug === corre.regiao)}
              exige={vizinhos.exige.map((x) => ({ id: x.id, nome: x.titulo, url: x.url }))} libera={vizinhos.libera.map((x) => ({ id: x.id, nome: x.titulo, url: x.url }))} />}
            <AchadoDaFicha a={achado} game={game} regiaoTemPagina={Boolean(achado?.regiao) && regioesComPaginaDeAchados(achados).some((r) => r.slug === achado!.regiao)} />
            <ArmaDaFicha a={arma} game={game} regiaoTemPagina={Boolean(arma?.regiao) && regioesComPaginaDeArmas(arsenal).some((r) => r.slug === arma!.regiao)} />

            {entry.steps.length > 0 && (
              <section aria-labelledby="passo-a-passo" className="max-w-3xl">
                <h2 id="passo-a-passo" className="text-2xl font-extrabold mb-4">Passo a passo</h2>
                <ol className="flex flex-col gap-3">
                  {entry.steps.map((s, i) => (
                    <li key={i} className="card p-4 flex gap-4">
                      <span className="font-display font-black text-2xl text-pink leading-none w-7 shrink-0" aria-hidden="true">{i + 1}</span>
                      <p>{s}</p>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Um convite de ferramenta por ficha. Guia de dinheiro e ficha com valor levam a calculadora compacta; quem fala de cofre sem código leva o buscador. */}
            {entry.verification_status === "desmentido" ? null
              : guiaDeDinheiro ? <MiniCalculadora game={game} placement="guia_dinheiro" context={entry.id} />
              : vendavel ? <MiniVenda v={vendavel} game={game} placement="ficha_venda" />
              : convidaCofres ? <ConviteFerramenta f={ferramenta("cofres")} game={game} placement="ficha_apos_passos" context={entry.id} />
              : convidaVeiculos ? <ConviteFerramenta f={ferramenta("veiculos")} game={game} placement="ficha_apos_passos" context={entry.id} />
              : !isGuideKind(entry) && typeof entry.reward_value === "number" && entry.reward_value > 0 ? <MiniCalculadora game={game} placement="ficha_recompensa" fichaId={entry.id} valor={Math.round(entry.reward_value)} />
              : armaBruta && !arma ? <ConviteFerramenta f={ferramenta("armas")} game={game} placement="ficha_apos_passos" context={entry.id} />
              : null}

            {/* Só nas dicas do Treino de Leonida e no artigo de Fitness: o link para o site do Montinho. */}
            {treino && <MontinhoTreino context={entry.id} campaign={treino} />}

            {hasPitch && <AppPitch entry={entry} nearby={nearby} sameRegion={sameRegion} sale={sale} />}

            {/* Momento de sucesso: a pessoa acabou de ler como fazer. É quando ela quer contar para alguém. */}
            <section aria-labelledby="h-compartilhar" className="card p-5 sm:p-6 max-w-3xl no-print">
              <p className="label text-pink">Missão em dupla rende mais</p>
              <h2 id="h-compartilhar" className="font-display text-xl sm:text-2xl font-extrabold mt-1.5">Manda pro parceiro de jogatina.</h2>
              <p className="mt-1.5 text-fg-muted text-[0.97rem]">A mensagem já vai pronta no WhatsApp. Para Stories e Status, a gente gera a imagem{entry.spoiler_level === "historia" ? " sem entregar o spoiler" : ""}.</p>
              <div className="mt-4"><ShareSheet ctx={shareCtx} storyPath={`${path}story/`} /></div>
            </section>

            {entry.media.length > 0 && (
              <section aria-label="Imagens e vídeos" className="max-w-3xl flex flex-col gap-4">
                {entry.media.map((m, i) => m.tipo === "imagem" ? (
                  <figure key={i}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.url} alt={m.alt} width={m.largura ?? 1200} height={m.altura ?? 675} loading="lazy" decoding="async" className="rounded-xl border border-ink-600 w-full h-auto" />
                    {m.credito && <figcaption className="mt-1.5 text-sm text-fg-subtle">{m.credito}</figcaption>}
                  </figure>
                ) : (
                  <p key={i}><a className="link" href={m.url} rel="noopener nofollow">Assistir ao vídeo: {m.alt}</a></p>
                ))}
              </section>
            )}

            {corpo && (
              <section aria-labelledby="detalhes">
                <h2 id="detalhes" className="text-2xl font-extrabold mb-4">Detalhes</h2>
                <div className="prose"><Markdown remarkPlugins={[remarkGfm]} components={{ h1: "h3", a: ({ href, children }) => <a href={href} rel={href?.startsWith("http") ? "noopener nofollow" : undefined}>{children}</a> }}>{corpo}</Markdown></div>
              </section>
            )}

            {/* Artigo de outro assunto que só cita carro: a tradução vem depois do assunto dele. */}
            {isGuide && !naEntrada && <CarroNaVidaReal principais={reais.principais} citados={reais.citados} game={game} context={entry.id} />}

            {entry.common_mistakes.length > 0 && (
              <section aria-labelledby="erros-comuns" className="max-w-3xl">
                <h2 id="erros-comuns" className="text-2xl font-extrabold mb-4">Erros comuns</h2>
                <ul className="flex flex-col gap-2.5">{entry.common_mistakes.map((m, i) => <li key={i} className="flex gap-3"><Icon name="close" size={19} className="text-red shrink-0 mt-1" /><span>{m}</span></li>)}</ul>
              </section>
            )}

            {entry.troubleshooting.length > 0 && (
              <section aria-labelledby="problemas" className="max-w-3xl">
                <h2 id="problemas" className="text-2xl font-extrabold mb-4">Se não funcionar</h2>
                <dl className="flex flex-col gap-3">{entry.troubleshooting.map((t, i) => <div key={i} className="card p-4"><dt className="font-semibold">{t.problema}</dt><dd className="mt-1 text-fg-muted">{t.solucao}</dd></div>)}</dl>
              </section>
            )}

            {/* Credibilidade */}
            <section aria-labelledby="verificacao" className="max-w-3xl">
              <h2 id="verificacao" className="text-2xl font-extrabold mb-4">Como sabemos</h2>
              <div className="card overflow-hidden">
                <div className="p-5 border-b border-ink-600">
                  <StatusBadge status={entry.verification_status} full />
                  <p className="mt-2.5 text-fg-muted">{st.meaning}</p>
                </div>
                <dl className="grid sm:grid-cols-2 [&>div]:p-4 [&>div]:border-b [&>div]:border-ink-600 sm:[&>div:nth-child(odd)]:border-r">
                  <div><dt className="label text-fg-subtle">Tipo de evidência</dt><dd className="mt-1">{evidenceLabel[entry.evidence_type]}</dd></div>
                  <div><dt className="label text-fg-subtle">Última conferência da ficha</dt><dd className="mt-1">{entry.last_verified_on ? formatDate(entry.last_verified_on) : <span className="text-fg-subtle italic">Ainda não conferida</span>}</dd></div>
                  <div><dt className="label text-fg-subtle">Plataforma de referência</dt><dd className="mt-1">{entry.platform_tested ?? <span className="text-fg-subtle italic">Não registrada</span>}</dd></div>
                  <div><dt className="label text-fg-subtle">Versão do jogo</dt><dd className="mt-1">{entry.game_version ?? <span className="text-fg-subtle italic">Não registrada</span>}</dd></div>
                </dl>
                {entry.pin_evidence && (
                  <div className="p-5 border-b border-ink-600">
                    <h3 className="label text-fg-subtle mb-1.5">Em que o local se apoia</h3>
                    <p className="text-fg-muted">{entry.pin_evidence}</p>
                  </div>
                )}
                <div className="p-5">
                  <h3 className="label text-fg-subtle mb-2.5">Fontes e vídeos</h3>
                  {entry.sources.length === 0 ? <p className="text-fg-subtle italic">Sem fontes externas registradas.</p> : (
                    <ul className="flex flex-col gap-2.5">
                      {entry.sources.map((s, i) => (
                        <li key={i} className="text-[0.97rem]">
                          <a href={s.url} rel="noopener nofollow" className="link font-medium">{s.nome}</a>
                          {s.data && <span className="text-fg-subtle"> · {formatDate(s.data) || s.data}</span>}
                          {s.nota && <span className="block text-fg-muted text-sm">{s.nota}</span>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              {changes.length > 0 && (
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm text-fg-muted py-2">Histórico de alterações ({changes.length})</summary>
                  <ol className="mt-1 flex flex-col gap-1.5 text-sm text-fg-muted">{changes.map((c) => <li key={c.id}><time dateTime={c.changed_at} className="text-fg-subtle">{formatDate(c.changed_at)}</time>: {c.note}</li>)}</ol>
                </details>
              )}
              <p className="mt-4 text-sm"><Link className="link" href={`/enviar-descoberta/?tipo=correcao&ref=${entry.id}`}>Encontrou um erro ou tem uma prova? Envie uma correção.</Link></p>
            </section>

            {!hasPitch && <div className="max-w-3xl"><AppCta cta={ctas[entry.category_cta ?? "padrao"] ?? ctas.padrao} placement="entry" context={entry.id} video={false} /></div>}
            {appConfig.deepLinkBase && entry.app_ref && <p className="max-w-3xl -mt-6"><a className="link" href={`${appConfig.deepLinkBase}${entry.app_ref}`}>Abrir esta descoberta no aplicativo</a></p>}

            {faq.length > 0 && (
              <section aria-labelledby="perguntas" className="max-w-3xl">
                <h2 id="perguntas" className="text-2xl font-extrabold mb-4">Perguntas frequentes</h2>
                <FaqList items={faq} />
              </section>
            )}

            {/* Canal do YouTube: no fim, para quem leu tudo e quer mais. */}
            <SeguirCanal context={entry.id} />
          </div>

          {toc.length > 2 && (
            <aside className="hidden lg:block no-print">
              <nav aria-label="Nesta página" className="sticky top-24 card p-5">
                <p className="label text-fg-subtle mb-3">Nesta página</p>
                <ol className="flex flex-col gap-1 text-[0.95rem]">{toc.map((t) => <li key={t.id}><a href={`#${t.id}`} className="block py-1.5 text-fg-muted hover:text-pink">{t.label}</a></li>)}</ol>
              </nav>
            </aside>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16" aria-labelledby="h-rel">
          <h2 id="h-rel" className="text-2xl sm:text-3xl font-extrabold mb-5">Descobertas relacionadas</h2>
          <EntryGrid entries={related.map(toCard)} />
        </section>
      )}
    </article>
  );
}
