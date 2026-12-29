import Link from "next/link";
import { Shell } from "@/components/Shell";
import { BotaoGrupo } from "@/components/Grupo";
import { FaqList, JsonLd } from "@/components/ui";
import { faqLd, pageMeta } from "@/lib/seo";

// Página do grupo de WhatsApp (28/12/2026). Pesquisa de intenção em docs/pesquisa/2026-12-28-grupo-de-whatsapp.md.
export const metadata = pageMeta({
  title: "Grupo de WhatsApp de GTA 6: tire dúvidas e ache segredos",
  description: "Entre no grupo de WhatsApp de GTA 6 do Missões Secretas: brasileiros se ajudando com dúvidas, segredos, carros raros e códigos de cofre. É grátis.",
  path: "/grupo/", absoluteTitle: true,
});

const faq = [
  { q: "Como entrar no grupo de WhatsApp de GTA 6?", a: "Toque no botão “Entrar no grupo” nesta página. O WhatsApp abre com o nome do grupo e você confirma a entrada. No computador, o link abre o WhatsApp Web." },
  { q: "O grupo é pago?", a: "Não. Entrar é grátis, e não precisa ter o nosso aplicativo." },
  { q: "Meu número aparece para os outros?", a: "Aparece. Em todo grupo de WhatsApp, quem participa vê o número de quem está dentro. Se isso incomoda, use a busca do site ou a página de contato." },
  { q: "O grupo tem spoiler?", a: "Pode ter. A regra é avisar antes de contar algo da história, mas ninguém controla cada mensagem na hora." },
  { q: "É um grupo oficial da Rockstar?", a: "Não. É um grupo de fãs, sem ligação com a Rockstar Games ou a Take-Two Interactive." },
];

const H2 = "text-2xl font-extrabold mb-4";

export default function Grupo() {
  return (
    <Shell title="Grupo de WhatsApp de GTA 6" eyebrow="Comunidade" path="/grupo/" lead="Travou numa missão ou achou um segredo novo? No grupo do Missões Secretas, a rapaziada se ajuda. Entrar é grátis.">
      <JsonLd data={{ "@context": "https://schema.org", ...faqLd(faq) }} />
      <BotaoGrupo placement="pagina_do_grupo_topo" className="w-full sm:w-auto text-lg" />
      <p className="mt-3 text-sm text-fg-subtle">Quem está no grupo vê o seu número, como em todo grupo de WhatsApp.</p>

      <section aria-labelledby="g1" className="mt-12"><h2 id="g1" className={H2}>O que rola no grupo</h2>
        <ul className="list-disc pl-5 text-fg-muted flex flex-col gap-2">
          <li><strong className="text-fg">Dúvida de missão:</strong> onde fica, como abre, o que levar.</li>
          <li><strong className="text-fg">Segredo novo:</strong> achou algo? Manda print ou vídeo. O que for confirmado pode virar ficha no site.</li>
          <li><strong className="text-fg">Carro raro, grana e cofre:</strong> onde procurar e qual é o código.</li>
        </ul>
      </section>

      <section aria-labelledby="g2" className="mt-12"><h2 id="g2" className={H2}>As regras</h2>
        <ul className="list-disc pl-5 text-fg-muted flex flex-col gap-2">
          <li>Spoiler da história? Avise antes.</li>
          <li>Respeito sempre. Zoeira sim, ofensa não.</li>
          <li>Nada de golpe, pirataria, venda ou link suspeito.</li>
          <li>Nunca mande senha, código de acesso ou dado de pagamento, nem para quem disser que é da equipe.</li>
        </ul>
      </section>

      <section aria-labelledby="g3" className="mt-12"><h2 id="g3" className={H2}>Perguntas frequentes</h2><FaqList items={faq} /></section>

      <section aria-labelledby="g4" className="mt-12"><h2 id="g4" className={H2}>Quer a resposta agora?</h2>
        <p className="text-fg-muted">Muita dúvida já está respondida aqui: veja <Link className="link" href="/gta-6/segredos/">todos os segredos</Link>, os <Link className="link" href="/gta-6/codigos-de-cofres/">códigos de cofres</Link> e as <Link className="link" href="/gta-6/dicas/">dicas de GTA 6</Link>. Se você procura o WhatUp, o aplicativo de mensagens de dentro do jogo, vá para o <Link className="link" href="/gta-6/dicas/whatup-e-contatos/">guia do WhatUp</Link>.</p>
        <p className="mt-3 text-fg-muted">Sobre uma compra do app, fale pelo <Link className="link" href="/contato/">contato</Link>, não pelo grupo.</p>
      </section>
      <div className="mt-10"><BotaoGrupo placement="pagina_do_grupo_fim" className="w-full sm:w-auto" /></div>
    </Shell>
  );
}
