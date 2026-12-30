import Link from "next/link";
import { ConviteGrupo } from "@/components/Grupo";
import { Shell } from "@/components/Shell";
import { Callout } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { pageMeta } from "@/lib/seo";
import { q } from "@/server/db";
import { ShareSheet } from "@/components/ShareSheet";
import { abs } from "@/lib/site";
import { entregar, refreshCardOrder, refreshPayment } from "@/server/payments";
import { accessLink, appUrl } from "@/server/access";
import { AutoRefresh, CopyPix, LembraPedido, PixEmAberto, PurchaseTracker } from "@/components/client";

export const dynamic = "force-dynamic";

/** mo•••@gmail.com: mostra só o começo do e-mail. */
const mask = (e: string) => { const [u, d] = e.split("@"); return `${u.slice(0, 2)}•••@${d}`; };
export const metadata = pageMeta({ title: "Seu acesso ao aplicativo", description: "Situação do seu pedido e acesso ao aplicativo.", path: "/app/acesso/", noindex: true });

export default async function Acesso({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const pedido = typeof sp.pedido === "string" && /^[a-f0-9]{32}$/.test(sp.pedido) ? sp.pedido : null;
  // O número do pedido é longo e aleatório: funciona como a chave desta página.
  type Row = { email: string; amount_cents: number; access_email_at: string | null; status: string; code: string | null; lic: string | null; payment_id: string | null; pix_qr: string | null; pix_qr_b64: string | null; pix_expires_at: string | null; pix_valid: boolean | null; recente: boolean; pix_resta: number | null };
  const read = async () => pedido ? (await q<Row>(
    `select o.email, o.amount_cents, o.access_email_at::text, o.status, l.code, l.status as lic, o.payment_id, o.pix_qr, o.pix_qr_b64, o.pix_expires_at, (o.pix_expires_at > now()) as pix_valid, (o.created_at > now() - interval '1 hour') as recente, extract(epoch from o.pix_expires_at - now())::int as pix_resta from orders o left join licenses l on l.order_id = o.id where o.id = $1`, [pedido]))[0] : undefined;
  let row = await read();
  // Pix pendente: confere direto na API, para liberar o código mesmo se o aviso do Mercado Pago atrasar.
  if (row?.status === "pendente" && row.payment_id) { await refreshPayment(row.payment_id); row = await read(); }
  // Cartão: o Mercado Pago devolve a pessoa com o número do pagamento no endereço. O estado vem sempre da API, nunca do endereço.
  const pagamento = typeof sp.payment_id === "string" && /^\d{1,20}$/.test(sp.payment_id) ? sp.payment_id : null;
  if (row && !row.pix_qr && (row.status === "pendente" || row.status === "recusado") && pagamento && pagamento !== row.payment_id) { await refreshPayment(pagamento); row = await read(); }
  // Cartão: uma tentativa recusada e outra em análise podem conviver no mesmo pedido. Quem diz em que pé está é a API.
  let cartao: "pago" | "analise" | "recusado" | null = null;
  if (row && !row.pix_qr && (row.status === "pendente" || row.status === "recusado")) { cartao = await refreshCardOrder(pedido!); row = await read(); }
  // Pago, mas o acesso não chegou a ser gerado: gera agora, em vez de mostrar uma página vazia.
  if (row?.status === "pago" && !row.code) { await entregar(pedido!, row.email).catch(() => {}); row = await read(); }
  const pixAberto = row?.status === "pendente" && row.pix_qr && row.pix_qr_b64 && row.pix_expires_at && row.pix_valid;
  const link = row?.code ? accessLink(await appUrl(), row.code, "site") : null;
  const pixVencido = row?.status === "pendente" && row.pix_qr && !pixAberto;
  return (
    <Shell title="Seu acesso ao aplicativo" path="/app/acesso/">
      {!row && <><PixEmAberto /><Callout icon="info" title="Pedido não encontrado"><p><strong>Já pagou?</strong> O acesso chega no e-mail da compra, e você também entra no app com o e-mail e a senha que criou. Não achou? <Link className="link" href="/conta/esqueci-senha/">Crie uma senha nova</Link> ou <Link className="link" href="/contato/">fale com a gente</Link>.</p><p className="mt-2"><strong>Ainda não pagou?</strong> <Link className="link" href="/app/#pagar">Volte para a compra</Link>.</p></Callout></>}
      {row?.pix_qr && <LembraPedido id={pedido!} segundos={pixAberto ? row.pix_resta! : 0} />}
      {row?.status === "pago" && <PurchaseTracker orderId={pedido!} cents={row.amount_cents} metodo={row.pix_qr ? "pix" : "cartao"} />}
      {row?.status === "pago" && row.code && row.lic === "ativa" && (
        <div className="card border-ok/60 p-6">
          <p className="label text-ok">Pagamento confirmado</p>
          <h2 className="mt-2 text-3xl font-black">Salve, comparsa! Seu acesso está liberado.</h2>
          <p className="mt-3 text-fg-muted">Toque no botão no celular onde você vai jogar: o app abre já liberado. Em qualquer outro celular, entre no app com <strong className="text-fg">o seu e-mail e a senha que você criou</strong>.</p>
          <a href={link!} className="btn btn-app mt-5 w-full sm:w-auto text-lg">Abrir o app<Icon name="arrow" size={18} /></a>
          <p className="mt-4 text-fg-muted">{row.access_email_at ? <>Mandamos a confirmação para <strong className="text-fg">{mask(row.email)}</strong>, com o mesmo botão.</> : <>A confirmação está a caminho do seu e-mail, <strong className="text-fg">{mask(row.email)}</strong>, com o mesmo botão.</>} Vale para até 3 celulares. Esqueceu a senha? <Link href="/conta/esqueci-senha/" className="link">Crie uma nova</Link>.</p>
          <ol className="mt-5 list-decimal pl-5 text-fg-muted flex flex-col gap-1.5">
            <li>Toque em <strong className="text-fg">Abrir o app</strong>.</li>
            <li>Para ter o ícone na tela: no Android (Chrome), três pontinhos ⋮ e <strong className="text-fg">Instalar app</strong>. No iPhone (Safari), <strong className="text-fg">Compartilhar</strong> e <strong className="text-fg">Adicionar à Tela de Início</strong>.</li>
            <li>Está no navegador do Instagram, TikTok ou YouTube? Para instalar, abra o e-mail da compra no Safari ou no Chrome e toque em <strong className="text-fg">Abrir o app</strong>.</li>
          </ol>
          <p className="mt-3"><Link href="/app/como-baixar-e-usar/#instalar" className="link">Passo a passo com mais detalhes</Link></p>
          <div className="mt-6"><ConviteGrupo placement="pos_compra" titulo="Agora cola no grupo da rapaziada" texto="No WhatsApp, o pessoal troca dúvida, segredo novo e carro raro. É de graça e opcional." /></div>
          <div className="mt-6 border-t border-ink-600 pt-5">
            <p className="font-display text-lg font-bold">Caçar sozinho é mais lento. Chama o parceiro.</p>
            <div className="mt-3"><ShareSheet ctx={{ kind: "acesso", url: abs("/app/") }} storyPath="/app/story/" /></div>
          </div>
          <p className="mt-5 text-sm text-fg-subtle">Precisa de ajuda? Fale com a gente pelo <Link className="link" href="/contato/">contato</Link> com o e-mail da compra. Número para o atendimento: <span className="font-mono">{row.code}</span>.</p>
        </div>
      )}
      {row?.status === "pago" && row.lic === "revogada" && <Callout icon="info" title="Acesso encerrado"><p>Este código foi desativado. Se foi um engano, <Link className="link" href="/contato/">fale com a gente</Link>.</p></Callout>}
      {pixAberto && (
        <div className="card border-violet/60 p-6">
          <AutoRefresh porSegundos={row!.pix_resta! + 600} />
          <p className="label text-violet">Falta só o Pix</p>
          <h2 className="mt-2 text-2xl font-extrabold">Pague pelo app do seu banco</h2>
          <ol className="mt-3 list-decimal pl-5 text-fg-muted flex flex-col gap-1">
            <li>Abra o app do banco e escolha <strong className="text-fg">Pix</strong>.</li>
            <li>No celular, use <strong className="text-fg">Pix copia e cola</strong>, com o botão Copiar código Pix. No computador, aponte a câmera do celular para o QR Code.</li>
            <li>Confirme o pagamento e volte para esta página: o botão para abrir o app aparece em poucos segundos.</li>
          </ol>
          <div className="mt-5 grid gap-5 sm:grid-cols-[auto_1fr] sm:items-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`data:image/png;base64,${row!.pix_qr_b64}`} alt="QR Code do Pix" width={220} height={220} className="rounded-lg bg-white p-2 mx-auto sm:mx-0" />
            <CopyPix code={row!.pix_qr!} />
          </div>
          <p className="mt-4 text-sm text-fg-subtle">O Pix vale até {new Date(row!.pix_expires_at!).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })} (horário de Brasília). Deixe esta página aberta: ela se atualiza sozinha.</p>
        </div>
      )}
      {row?.status === "pago" && !row.code && <><AutoRefresh /><Callout icon="clock" title="Pagamento confirmado"><p>Estamos liberando o seu acesso. Esta página se atualiza sozinha em instantes.</p></Callout></>}
      {pixVencido && <>
        {row!.pix_resta! > -600 && <AutoRefresh porSegundos={600 + row!.pix_resta!} />}
        <Callout icon="clock" title="Este Pix venceu"><p><strong>Já pagou?</strong> Não pague de novo: seguimos conferindo, e o acesso também chega no seu e-mail. Se demorar, <Link className="link" href="/contato/">fale com a gente</Link> com o e-mail da compra.</p><p className="mt-2"><strong>Ainda não pagou?</strong> Nada foi cobrado: <Link className="link" href="/app/#pagar">gere um Pix novo</Link>.</p></Callout>
      </>}
      {row && !row.pix_qr && (row.status === "pendente" || row.status === "recusado") && <>
        {row.recente && <AutoRefresh porSegundos={1800} />}
        {cartao === "analise" ? <Callout icon="clock" title="Pagamento em análise"><p>O Mercado Pago está analisando a compra. <strong>Não pague de novo.</strong> Assim que aprovar, o acesso aparece aqui e chega no seu e-mail.</p></Callout>
          : cartao === "recusado" || row.status === "recusado" ? <Callout icon="info" title="Pagamento não aprovado"><p>O Mercado Pago não aprovou este pagamento e nada foi cobrado. Você pode <Link className="link" href="/app/#pagar">tentar de novo</Link> com outro cartão ou no Pix.</p></Callout>
          : <Callout icon="clock" title="Aguardando a confirmação do pagamento"><p><strong>Já pagou?</strong> O cartão costuma confirmar em segundos, mas às vezes o Mercado Pago analisa a compra e demora mais. Esta página se atualiza sozinha, e o acesso também chega no seu e-mail.</p><p className="mt-2"><strong>Voltou sem pagar?</strong> Nada foi cobrado: <Link className="link" href="/app/#pagar">comece de novo</Link>.</p></Callout>}
      </>}
      {row?.pix_qr && row.status === "recusado" && <Callout icon="info" title="Pagamento não aprovado"><p>O Mercado Pago não aprovou este pagamento e nada foi cobrado. Você pode <Link className="link" href="/app/#pagar">tentar de novo</Link>.</p></Callout>}
      {row?.status === "estornado" && <Callout icon="info" title="Compra cancelada"><p>Este pedido foi cancelado ou devolvido, e o código deixou de valer.</p></Callout>}
    </Shell>
  );
}
