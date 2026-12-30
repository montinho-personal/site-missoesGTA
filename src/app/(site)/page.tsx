import Link from "next/link";
import Image from "next/image";
import { QualENaVidaReal } from "@/components/CarroReal";
import { heroArt } from "@/lib/art";
import { Icon } from "@/components/Icon";
import { SearchTrigger } from "@/components/Search";
import { CategoryCard } from "@/components/CategoryCard";
import { AppCta, EntryGrid, FaqList, JsonLd, SectionHead, StatusBadge } from "@/components/ui";
import { TrackLink } from "@/components/client";
import { getCategories, getCtas, getPublicChanges, getPublishedEntries, toCard } from "@/server/content";
import { faqLd, pageMeta, websiteLd } from "@/lib/seo";
import { homeFaq } from "@/lib/game-facts";
import { formatDate } from "@/lib/labels";
import { hookFor } from "@/lib/app-story";
import { TrailerFeature } from "@/components/TrailerVideo";
import { SeguirCanal } from "@/components/SeguirCanal";
import { NovidadesDoApp } from "@/components/NovidadesDoApp";
import { appSecretCount } from "@/server/app-count";
import { site } from "@/lib/site";
import { appConfig } from "@/lib/app-config";
import { narrators, radioSpots } from "@/lib/voice";
import { CartaoFerramenta } from "@/components/ferramentas/ui";
import { ferramentas } from "@/lib/ferramentas";
import { getCofres } from "@/server/cofres";
import { plural, resumoDosCofres } from "@/lib/cofres-texto";

export const metadata = pageMeta({
  title: `${site.name}: segredos, easter eggs e dinheiro`,
  absoluteTitle: true,
  description: "Missões secretas, lugares escondidos, dinheiro, carros raros e mistérios de GTA 6, com fonte e selo de verificação em cada descoberta. Revisado todo dia.",
  path: "/",
});

export default async function Home() {
  const [entries, categories, changes, ctas, secrets] = await Promise.all([getPublishedEntries(), getCategories(), getPublicChanges(6), getCtas(), appSecretCount()]);
  const featured = entries.filter((e) => e.featured && e.spoiler_level !== "historia").slice(0, 6);
  const cofres = resumoDosCofres(await getCofres());
  const investigating = entries.filter((e) => e.verification_status === "nao_verificado").slice(0, 3);

  return (
    <>
      <JsonLd data={websiteLd()} />
      <JsonLd data={{ "@context": "https://schema.org", ...faqLd(homeFaq) }} />

      {/* 1. Hero */}
      <section className="relative isolate overflow-hidden border-b border-ink-600">
        {/* celular: faixa ilustrada no topo; telas largas: arte à direita do texto */}
        <div className="absolute inset-x-0 top-0 -z-10 h-56 md:inset-y-0 md:left-auto md:right-0 md:h-auto md:w-[72%]">
          <Image src={heroArt.src} alt="" width={heroArt.width} height={heroArt.height} priority sizes="(min-width: 768px) 72vw, 100vw" className="h-full w-full object-cover object-[78%_50%] md:object-[70%_50%]" />
          <div className="absolute inset-0 bg-gradient-to-b from-ink-950/30 via-transparent to-ink-950 md:bg-gradient-to-r md:from-ink-950 md:via-ink-950/50 md:to-transparent" />
          <div className="absolute inset-x-0 bottom-0 hidden h-24 bg-gradient-to-b from-transparent to-ink-950 md:block" />
        </div>
        <div className="wrap pt-48 pb-12 md:pt-20 md:pb-24">
          <div className="max-w-2xl">
            <p className="label text-pink mb-4">Arquivo Leonida · aberto até de madrugada</p>
            <h1 className="text-[2.35rem] leading-[1.05] sm:text-6xl font-black">Todo mundo vai zerar o GTA 6. Pouca gente vai ver o que ele esconde.</h1>
            <p className="mt-5 text-lg sm:text-xl text-fg-muted max-w-xl">Uma repórter que não publica nada sem prova e um ex-taxista que conhece cada beco de Leonida montaram o arquivo que faltava: missões secretas, carros raros, dinheiro escondido e lugares que o GPS finge que não existem. Em português, e com carimbo de verdade.</p>
            <div className="mt-7 max-w-xl"><SearchTrigger variant="hero" /></div>
            <div className="mt-4 flex flex-col sm:flex-row gap-3 max-w-xl">
              <Link href="/gta-6/segredos/" className="btn btn-primary grow">Explorar os segredos<Icon name="arrow" size={18} /></Link>
              <TrackLink href="/app/" className="btn btn-ghost" event="cta_click" params={{ cta_key: "hero", placement: "home_hero" }}>Conhecer o aplicativo</TrackLink>
            </div>
            <p className="mt-5 text-sm text-fg-subtle inline-flex items-center gap-2"><Icon name="shield" size={16} className="text-ok" />Revisado todo dia. Proteção contra spoiler ligada: aqui ninguém estraga o final de ninguém.</p>
          </div>
        </div>
      </section>

      {/* 1a. Novidades do app: as últimas missões que subiram, logo abaixo da abertura */}
      <NovidadesDoApp entries={entries} />

      {/* 1b. Quem escreve: a história do arquivo, contada pelos narradores */}
      <section className="wrap pt-14 sm:pt-20" aria-labelledby="h-quem">
        <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:items-start">
          <div>
            <div className="deco-rule mb-4" aria-hidden="true"><i /></div>
            <p className="label text-pink mb-2">Quem escreve este arquivo</p>
            <h2 id="h-quem" className="text-3xl sm:text-4xl font-extrabold">Ele jurava que tinha visto. Ela pediu prova. Foi assim que tudo começou.</h2>
            <div className="mt-5 text-lg text-fg-muted flex flex-col gap-4">
              <p>Madrugada em Vice City. <strong className="text-fg font-semibold">Brian Heder</strong>, vinte anos de táxi pelas ruas de Leonida, entrou na redação jurando que tinha visto uma coisa que não aparecia em mapa nenhum. <strong className="text-fg font-semibold">Nina Valdez</strong>, que já tinha perdido três empregos por publicar a verdade, fez a única pergunta que importa: “Cadê a prova?”</p>
              <p>Ele voltou com o print. Ela voltou com mais duas fontes. Naquela noite nasceu a regra que manda aqui até hoje: <span className="text-fg">nada vira fato sem fonte, e nada fica escondido só porque é difícil de achar.</span></p>
              <p>Desde então é assim. O Brian vai para a rua atrás do que os outros não viram. A Nina abre uma pasta, cruza relatos de jogadores do mundo inteiro e carimba. Você chega, lê em português e vai direto ao que interessa: onde fica, como faz e se vale a viagem.</p>
            </div>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {narrators.map((n) => (
                <li key={n.name} className="card p-4">
                  <p className="font-display font-bold text-lg">{n.name}</p>
                  <p className="label text-fg-subtle mt-0.5">{n.role}</p>
                  <p className="mt-2 text-fg-muted italic">{n.line}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="card grid-paper p-6 sm:p-8">
            <p className="label text-cyan mb-4">Por que ler com eles</p>
            <ul className="flex flex-col gap-5">
              {[
                { icon: "shield", title: "Carimbo em tudo", text: "Confirmado, relato ou em investigação. Você não perde a noite atrás de lenda de fórum." },
                { icon: "radar", title: "Revisado todo dia", text: "O radar mostra o que entrou, o que caiu e o que voltou para a investigação." },
                { icon: "eye", title: "Sem estragar o final", text: "Spoiler de história fica coberto até você pedir para ver." },
                { icon: "target", title: "Direto ao ponto", text: "Resposta de vinte segundos não precisa de vídeo de vinte minutos." },
              ].map((b) => (
                <li key={b.title} className="flex gap-3">
                  <Icon name={b.icon as "shield"} size={22} className="text-pink shrink-0 mt-1" />
                  <span><strong className="font-display font-bold text-fg">{b.title}.</strong> <span className="text-fg-muted">{b.text}</span></span>
                </li>
              ))}
            </ul>
            <Link href="/sobre/" className="btn btn-ghost mt-7 w-full">Conheça a Nina e o Brian</Link>
            <p className="mt-4 text-sm text-fg-subtle">Nina e Brian são os narradores do arquivo, personagens nossos. As descobertas, as fontes e os carimbos são de verdade.</p>
          </div>
        </div>
      </section>

      {/* 2. Categorias */}
      <section className="wrap pt-14 sm:pt-20" aria-labelledby="h-cat">
        <SectionHead id="h-cat" eyebrow="Escolha o seu problema de hoje" title="O que você quer descobrir?" />
        <ul className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {categories.map((c) => <li key={c.id}><CategoryCard c={c} /></li>)}
        </ul>
        <p className="mt-4 flex flex-wrap items-center gap-2.5"><span className="text-fg-muted">Procura um bicho?</span><Link href="/gta-6/segredos/#animais" className="chip"><Icon name="paw" size={16} />Animais</Link></p>
      </section>

      {/* 2b. Ferramentas: para quem está com o controle na mão e quer resolver uma coisa só */}
      <section className="wrap pt-14 sm:pt-20" aria-labelledby="h-ferr">
        <SectionHead id="h-ferr" eyebrow="Com o controle na mão" title="Travou num cofre? Resolve em segundos." text="Ferramentas para usar no meio do jogo: você chega, pega o que precisa e volta para Leonida." href="/gta-6/ferramentas/" linkLabel="Todas as ferramentas" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ferramentas.filter((f) => f.status === "disponivel").slice(0, 3).map((f) => <li key={f.id}><CartaoFerramenta f={f} placement="home" destaque={f.id === "cofres" && cofres.codigos > 0 ? `${plural(cofres.codigos, "código", "códigos")} em ${plural(cofres.comCodigo, "lugar", "lugares")}` : undefined} /></li>)}
        </ul>
      </section>

      {/* 2c. A dúvida que todo mundo tem: qual é o carro de verdade */}
      <div className="wrap pt-14 sm:pt-20"><QualENaVidaReal placement="home" /></div>

      {/* 3. Destaques */}
      {featured.length > 0 && (
        <section className="wrap pt-16 sm:pt-24" aria-labelledby="h-dest">
          <SectionHead id="h-dest" eyebrow="Descobertas em destaque" title="Comece por aqui" text="Seleção da Nina. O selo de cada card diz se aquilo é fato, relato ou conversa de bar." href="/gta-6/segredos/" linkLabel="Ver todos" />
          <EntryGrid entries={featured.map(toCard)} />
        </section>
      )}

      {/* 4. Radar */}
      <section className="wrap pt-16 sm:pt-24" aria-labelledby="h-radar">
        <SectionHead id="h-radar" eyebrow="Radar de descobertas" title="O que mudou por último" text="Registro novo, boato desmentido, caso reaberto. Leonida não para, e o arquivo também não." href="/radar/" linkLabel="Abrir o radar" />
        <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <ol className="card divide-y divide-ink-600">
            {changes.length === 0 && <li className="p-5 text-fg-muted">Nenhuma atualização registrada ainda.</li>}
            {changes.map((ch) => (
              <li key={ch.id} className="p-4 sm:p-5 flex gap-4">
                <time dateTime={ch.changed_at} className="label text-fg-subtle w-14 shrink-0 pt-1">{formatDate(ch.changed_at, true)}</time>
                <div className="min-w-0">
                  <Link href={ch.url!} className="font-display font-bold text-lg leading-snug hover:text-pink">{ch.title}</Link>
                  <p className="text-sm text-fg-muted mt-0.5">{ch.note}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="card grid-paper p-5 sm:p-6">
            <p className="label text-violet inline-flex items-center gap-2"><Icon name="radar" size={16} />O Brian jura, a Nina duvida</p>
            {investigating.length === 0 ? <p className="mt-3 text-fg-muted">Nenhum caso sem confirmação no momento.</p> : (
              <ul className="mt-4 flex flex-col gap-4">
                {investigating.map((e) => (
                  <li key={e.id}>
                    <Link href={`/${e.game_slug}/${e.category_slug}/${e.slug}/`} className="font-display font-bold text-lg leading-snug hover:text-pink">{e.title}</Link>
                    <div className="mt-1.5"><StatusBadge status={e.verification_status} full /></div>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/metodologia/" className="link mt-5 inline-block text-sm">Como decidimos o status de cada descoberta</Link>
          </div>
        </div>
      </section>

      {/* 5. Aplicativo */}
      <section data-app-cta className="wrap pt-16 sm:pt-24" aria-labelledby="h-app">
        <div className="card overflow-hidden border-violet/40">
          <div className="grid md:grid-cols-[1.1fr_1fr]">
            <div className="p-6 sm:p-10">
              <p className="label text-violet mb-3">{hookFor(secrets)}</p>
              <h2 id="h-app" className="text-3xl sm:text-4xl font-extrabold">O segredo a gente revela. A aventura é você quem vive.</h2>
              <p className="mt-4 text-fg-muted">Seu comparsa de bolso: o mapa, o passo a passo e o vídeo de quem já fez, com missão nova todo dia. Saber onde tá a grana não garante que você sai vazado com ela, e é aí que começa a graça. R$ 4,20, uma vez só. Sim, 4,20. Entendedores entenderão. 😏</p>
              <ul className="mt-5 flex flex-col gap-2.5">
                {appConfig.features.slice(0, 3).map((f) => (
                  <li key={f.key} className="flex gap-3"><Icon name="check" size={20} className="text-violet shrink-0 mt-1" /><span><strong className="font-semibold">{f.title}.</strong> <span className="text-fg-muted">{f.text}</span></span></li>
                ))}
              </ul>
              <TrackLink href="/app/" className="btn btn-app mt-7" event="cta_click" params={{ cta_key: "home_app", placement: "home_app_section" }}>Conhecer o aplicativo<Icon name="arrow" size={18} /></TrackLink>
            </div>
            <div className="grid-paper relative border-t md:border-t-0 md:border-l border-ink-600 flex items-center justify-center p-6 sm:p-8">
              <TrailerFeature placement="home_app" />
            </div>
          </div>
        </div>
      </section>

      {/* Intervalo: sátira no espírito das rádios do jogo, sempre identificada como humor */}
      <div className="wrap pt-16 sm:pt-24"><SeguirCanal context="home" placement="home" /></div>

      <section className="wrap pt-16 sm:pt-24" aria-labelledby="h-radio">
        <div className="card grid-paper p-6 sm:p-8">
          <p className="label text-orange inline-flex items-center gap-2"><Icon name="radar" size={16} />Rádio Arquivo FM · intervalo comercial (é piada)</p>
          <h2 id="h-radio" className="sr-only">Intervalo comercial da Rádio Arquivo FM</h2>
          <ul className="mt-4 grid gap-5 md:grid-cols-3 text-fg-muted">
            {radioSpots.map((r) => <li key={r.brand}><p className="font-display font-bold text-lg text-fg">{r.brand}</p><p className="mt-1">{r.line}</p></li>)}
          </ul>
        </div>
      </section>

      {/* 6. Dúvidas */}
      <section className="wrap pt-16 sm:pt-24" aria-labelledby="h-faq">
        <SectionHead id="h-faq" eyebrow="Dúvidas frequentes dos jogadores" title="Respostas rápidas" href="/ajuda/" linkLabel="Central de ajuda" />
        <FaqList items={homeFaq} />
      </section>

      {/* 7. Nossa paixão */}
      <section className="wrap pt-16 sm:pt-24" aria-labelledby="h-nos">
        <div className="grid gap-8 md:grid-cols-[1fr_1.2fr] items-start">
          <div>
            <div className="deco-rule mb-4" aria-hidden="true"><i /></div>
            <p className="label text-pink mb-2">Nossa paixão pelo GTA</p>
            <h2 id="h-nos" className="text-3xl sm:text-4xl font-extrabold">Você lembra da primeira vez?</h2>
          </div>
          <div className="text-lg text-fg-muted flex flex-col gap-4">
            <p>De explorar o mapa sem saber o que ia encontrar. De ouvir um amigo jurar que existia um carro escondido, uma missão que ninguém tinha feito, um lugar que não estava em revista nenhuma.</p>
            <p>A gente cresceu, os gráficos mudaram, os mapas ficaram enormes. A vontade de descobrir o que existe além do óbvio continua a mesma.</p>
            <p className="text-fg">Este arquivo é para quem não quer só terminar GTA 6. É para quem quer descobrir o que ele esconde, e contar para os amigos antes que eles descubram sozinhos.</p>
          </div>
        </div>
      </section>

      {/* 8. Comunidade */}
      <section className="wrap pt-16 sm:pt-24" aria-labelledby="h-com">
        <div className="card p-6 sm:p-10 grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-center">
          <div>
            <p className="label text-cyan mb-3 inline-flex items-center gap-2"><Icon name="users" size={16} />Comunidade</p>
            <h2 id="h-com" className="text-2xl sm:text-3xl font-extrabold">Viu alguma coisa estranha em Leonida?</h2>
            <p className="mt-3 text-fg-muted">Manda para a gente, de preferência com print ou vídeo. A Nina apura, o Brian jura que já sabia, e o crédito fica com você.</p>
          </div>
          <div className="flex flex-col gap-3">
            <Link href="/enviar-descoberta/" className="btn btn-primary">Enviar uma descoberta</Link>
            <Link href="/enviar-descoberta/?tipo=correcao" className="btn btn-ghost">Sugerir uma correção</Link>
          </div>
        </div>
      </section>

      {/* 9. Conversão final */}
      <section className="wrap pt-10"><AppCta cta={ctas.padrao} placement="home_final" video={false} /></section>
    </>
  );
}
