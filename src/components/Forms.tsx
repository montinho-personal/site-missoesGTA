"use client";
import { startTransition, useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { conferirCupom, forgotPassword, joinWaitlist, resetPassword, startCheckout, submitToTeam, type FormState } from "@/server/public-actions";
import { ecommerce, track } from "@/lib/analytics";
import { readOrigin } from "@/lib/attribution";
import { Icon } from "./Icon";

function Trap({ attempt }: { attempt?: unknown }) {
  // Carimbo de tempo depois da hidratação e a cada tentativa. Guardado no estado (campo controlado),
  // para não ser apagado quando o React limpa o formulário depois de uma ação.
  const [start, setStart] = useState(0);
  useEffect(() => { startTransition(() => setStart(Date.now())); }, [attempt]);
  return (
    <>
      <input type="hidden" name="t" value={start ? String(start) : ""} readOnly />
      <div aria-hidden="true" className="absolute -left-[9999px]"><label>Não preencha este campo<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label></div>
    </>
  );
}

function Status({ state }: { state: FormState }) {
  if (!state) return <p aria-live="polite" className="sr-only" />;
  return <p role={state.ok ? "status" : "alert"} className={`card p-4 flex gap-3 ${state.ok ? "border-ok/60" : "border-red/60"}`}><Icon name={state.ok ? "check" : "info"} size={20} className={state.ok ? "text-ok shrink-0 mt-0.5" : "text-red shrink-0 mt-0.5"} /><span>{state.message}</span></p>;
}

const Err = ({ id, msg }: { id: string; msg?: string }) => (msg ? <span id={id} className="field-hint !text-red">{msg}</span> : null);

export function SubmissionForm({ kind, refId, titulo }: { kind: "descoberta" | "correcao" | "contato"; refId?: string; titulo?: string }) {
  const [state, action, pending] = useActionState(submitToTeam, null);
  useEffect(() => { if (state?.ok) track("submission_sent", { kind }); }, [state, kind]);
  if (state?.ok) return <Status state={state} />;
  const e = state?.errors ?? {};
  const v = state?.values ?? {};
  const isContact = kind === "contato";
  return (
    <form action={action} className="relative flex flex-col gap-5" noValidate>
      <Trap attempt={state} />
      <input type="hidden" name="kind" value={kind} />
      {refId && <input type="hidden" name="ref" value={refId} />}
      {!isContact && (
        <div>
          <label className="field-label" htmlFor="f-title">{kind === "correcao" ? "O que precisa ser corrigido?" : "O que você encontrou?"}</label>
          <input className="field" id="f-title" name="title" defaultValue={v.title ?? titulo} maxLength={140} placeholder={kind === "correcao" ? "Ex.: a localização está errada" : "Ex.: carro raro perto do píer"} />
        </div>
      )}
      <div>
        <label className="field-label" htmlFor="f-msg">{isContact ? "Mensagem" : "Conte os detalhes"}</label>
        <textarea className="field" id="f-msg" name="message" defaultValue={v.message} required maxLength={4000} aria-invalid={!!e.message} aria-describedby="e-msg h-msg" />
        <Err id="e-msg" msg={e.message} />
        {!isContact && <span id="h-msg" className="field-hint">Como chegar, com qual personagem, em que horário, o que aconteceu. Quanto mais específico, mais rápido conseguimos conferir.</span>}
      </div>
      {!isContact && (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <div><label className="field-label" htmlFor="f-where">Onde fica?</label><input className="field" id="f-where" name="where" defaultValue={v.where} maxLength={300} placeholder="Região e ponto de referência" /></div>
            <div><label className="field-label" htmlFor="f-plat">Plataforma</label>
              <select className="field" id="f-plat" name="platform" defaultValue={v.platform ?? ""}><option value="">Prefiro não dizer</option><option>PlayStation 5</option><option>Xbox Series X|S</option></select></div>
          </div>
          <div>
            <label className="field-label" htmlFor="f-ev">Link de print ou vídeo</label>
            <input className="field" id="f-ev" name="evidence" defaultValue={v.evidence} type="url" inputMode="url" maxLength={500} placeholder="https://" aria-invalid={!!e.evidence} aria-describedby="e-ev h-ev" />
            <Err id="e-ev" msg={e.evidence} />
            <span id="h-ev" className="field-hint">Opcional, mas é o que mais ajuda. Sem evidência, o registro entra no máximo como “Em investigação”.</span>
          </div>
        </>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label className="field-label" htmlFor="f-name">Seu nome ou apelido</label><input className="field" id="f-name" name="name" defaultValue={v.name} maxLength={80} autoComplete="nickname" /><span className="field-hint">Opcional. Usado para dar o crédito, se você quiser.</span></div>
        <div><label className="field-label" htmlFor="f-email">E-mail</label><input className="field" id="f-email" name="email" defaultValue={v.email} type="email" maxLength={160} autoComplete="email" aria-invalid={!!e.email} aria-describedby="e-email" /><Err id="e-email" msg={e.email && "Digite um e-mail válido ou deixe em branco."} /><span className="field-hint">Opcional. Só para tirarmos dúvidas sobre o envio.</span></div>
      </div>
      <div>
        <label className="flex items-start gap-3 cursor-pointer"><input type="checkbox" name="consent" required defaultChecked={v.consent === "on"} className="mt-1 size-5 accent-[#ff4d9d]" aria-describedby="e-consent" />
          <span className="text-[0.95rem] text-fg-muted">Concordo que a equipe use este envio para apurar e publicar a informação, conforme a <Link href="/privacidade/" className="link">política de privacidade</Link>.</span></label>
        <Err id="e-consent" msg={e.consent} />
      </div>
      {state && !state.ok && <Status state={state} />}
      <button className="btn btn-primary self-start" disabled={pending}>{pending ? "Enviando…" : "Enviar"}</button>
    </form>
  );
}

export function WaitlistForm({ source }: { source: string }) {
  const [state, action, pending] = useActionState(joinWaitlist, null);
  useEffect(() => { if (state?.ok) track("waitlist_signup", { source }); }, [state, source]);
  if (state?.ok) return <Status state={state} />;
  return (
    <form action={action} className="relative flex flex-col gap-3.5" noValidate>
      <Trap attempt={state} />
      <input type="hidden" name="source" value={source} />
      <div>
        <label className="field-label" htmlFor={`w-${source}`}>Seu e-mail</label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input className="field grow" id={`w-${source}`} name="email" type="email" required autoComplete="email" placeholder="voce@exemplo.com" defaultValue={state?.values?.email} />
          <button className="btn btn-app shrink-0" disabled={pending}>{pending ? "Enviando…" : "Quero ser avisado"}</button>
        </div>
      </div>
      <label className="flex items-start gap-3 cursor-pointer"><input type="checkbox" name="consent" required defaultChecked={state?.values?.consent === "on"} className="mt-1 size-5 accent-[#a98bff]" />
        <span className="text-sm text-fg-muted">Aceito receber um aviso por e-mail sobre o lançamento do aplicativo. Sem spam; dá para sair quando quiser. <Link href="/privacidade/" className="link">Privacidade</Link>.</span></label>
      {state && !state.ok && <Status state={state} />}
    </form>
  );
}

export function BuyForm({ priceLabel, priceCents, cartao = false }: { priceLabel: string; priceCents: number; cartao?: boolean }) {
  const [state, action, pending] = useActionState(startCheckout, null);
  const [cupom, conferir, conferindo] = useActionState(conferirCupom, null);
  // O campo é guardado aqui (e não no formulário), para nunca ser apagado depois de uma tentativa:
  // o que a tela mostra como desconto é sempre o que vai junto com o pedido.
  const [codigo, setCodigo] = useState("");
  // Link com ?cupom=NINA10 já chega com o cupom preenchido e conferido.
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("cupom")?.slice(0, 40);
    if (!c) return;
    const fd = new FormData(); fd.set("cupom", c);
    startTransition(() => { setCodigo(c); conferir(fd); });
  }, [conferir]);
  // O desconto só vale na tela enquanto o campo tiver o mesmo cupom que foi conferido.
  const normal = (v: string) => v.toUpperCase().replace(/[^A-Z0-9-]/g, "");
  const valendo = cupom?.ok && normal(codigo) === cupom.code ? cupom : null;
  const aviso = !codigo.trim() ? null : valendo ?? (cupom && !cupom.ok ? cupom : null);
  // Confere só o cupom, sem enviar o formulário: e-mail, senha e aceite continuam preenchidos.
  const aplicar = () => { if (!codigo.trim()) return; const fd = new FormData(); fd.set("cupom", codigo); startTransition(() => conferir(fd)); };
  // De onde a pessoa veio vai junto com o pedido: o que ela aceitou guardar ou, sem aceite, só a campanha desta visita.
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const f = e.currentTarget.elements.namedItem("origem"); if (f instanceof HTMLInputElement) f.value = readOrigin();
    const botao = (e.nativeEvent as SubmitEvent).submitter;
    const metodo = botao instanceof HTMLButtonElement && botao.value === "cartao" ? "cartao" : "pix";
    track("begin_checkout", ecommerce(valendo?.cents ?? priceCents, { payment_type: metodo, placement: "app_landing", ...(valendo && { coupon: valendo.code }) }));
  };
  return (
    <form action={action} className="relative flex flex-col gap-3.5" noValidate onSubmit={onSubmit}>
      <Trap attempt={state} />
      <input type="hidden" name="origem" defaultValue="" />
      <div>
        <label className="field-label" htmlFor="b-email">Seu e-mail</label>
        <input className="field" id="b-email" name="email" type="email" required autoComplete="email" placeholder="voce@exemplo.com" defaultValue={state?.values?.email} aria-describedby="b-hint" />
        <span id="b-hint" className="field-hint">É com ele que você entra no app. A confirmação da compra chega nele.</span>
      </div>
      <div>
        <label className="field-label" htmlFor="b-senha">Crie uma senha</label>
        <input className="field" id="b-senha" name="senha" type="password" required minLength={8} maxLength={100} autoComplete="new-password" aria-describedby="b-senha-hint" />
        <span id="b-senha-hint" className="field-hint">Mínimo de 8 caracteres. No app, você entra com o e-mail e esta senha, em qualquer celular. Já comprou antes? Use a mesma senha.</span>
      </div>
      <div>
        <label className="field-label" htmlFor="b-cupom">Tem um cupom? <span className="text-fg-subtle font-normal">(opcional)</span></label>
        <div className="flex gap-2">
          <input className="field uppercase" id="b-cupom" name="cupom" maxLength={40} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="Ex.: NINA10" value={codigo} onChange={(e) => setCodigo(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); aplicar(); } }} aria-describedby="b-cupom-hint" />
          <button type="button" onClick={aplicar} className="btn btn-ghost shrink-0" disabled={conferindo || !codigo.trim()}>{conferindo ? "Conferindo…" : "Aplicar"}</button>
        </div>
        <span id="b-cupom-hint" aria-live="polite" className={`field-hint ${aviso && !aviso.ok ? "!text-red" : aviso?.ok ? "!text-ok" : ""}`}>
          {aviso ? (aviso.ok ? `Cupom ${aviso.code} aplicado: ${aviso.descontoLabel} de desconto. Você paga ${aviso.priceLabel}.` : aviso.message) : codigo.trim() ? "Toque em Aplicar para ver o desconto." : "Recebeu um código de desconto? Digite aqui e toque em Aplicar."}
        </span>
      </div>
      <label className="flex items-start gap-3 cursor-pointer"><input type="checkbox" name="consent" required defaultChecked={state?.values?.consent === "on"} className="mt-1 size-5 accent-[#a98bff]" />
        <span className="text-sm text-fg-muted">Li e aceito os <Link href="/termos/" className="link">termos de uso</Link> e a <Link href="/privacidade/" className="link">política de privacidade</Link>. Sei que posso desistir da compra em até 7 dias.</span></label>
      {state && !state.ok && <Status state={state} />}
      <button className="btn btn-app" name="metodo" value="pix" disabled={pending}>{pending ? "Gerando o pagamento…" : `Comprar por ${valendo?.priceLabel ?? priceLabel} no Pix`}</button>
      {cartao && <button className="btn btn-ghost" name="metodo" value="cartao" disabled={pending}>Cartão ou Mercado Pago</button>}
      <p className="text-sm text-fg-subtle">{cartao ? "No Pix, o QR Code e o “copia e cola” aparecem aqui mesmo e confirmam em segundos. No cartão, você paga na página do Mercado Pago e volta para cá: nenhum dado do cartão passa por este site." : "Pagamento só por Pix: o QR Code e o “copia e cola” aparecem aqui mesmo, e você paga pelo app do seu banco. Confirma em segundos."}</p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPassword, null);
  return (
    <form action={action} className="relative flex flex-col gap-3.5" noValidate>
      <Trap attempt={state} />
      <div>
        <label className="field-label" htmlFor="f-email">E-mail da compra</label>
        <input className="field" id="f-email" name="email" type="email" required autoComplete="email" defaultValue={state?.values?.email} />
      </div>
      {state && <Status state={state} />}
      <button className="btn btn-app self-start" disabled={pending}>{pending ? "Enviando…" : "Mandar o link"}</button>
    </form>
  );
}

export function NewPasswordForm({ token, appLink }: { token: string; appLink: string }) {
  const [state, action, pending] = useActionState(resetPassword, null);
  if (state?.ok) return (
    <div role="status" className="card border-ok/60 p-5">
      <p className="font-display text-xl font-bold">Senha criada.</p>
      <p className="mt-2 text-fg-muted">Agora é só entrar no app com <strong className="text-fg">{state.message}</strong> e a senha nova.</p>
      <a href={appLink} className="btn btn-app mt-4">Abrir o app<Icon name="arrow" size={18} /></a>
    </div>
  );
  return (
    <form action={action} className="flex flex-col gap-3.5" noValidate>
      <input type="hidden" name="t" value={token} />
      <div><label className="field-label" htmlFor="n-senha">Nova senha</label><input className="field" id="n-senha" name="senha" type="password" required minLength={8} autoComplete="new-password" /><span className="field-hint">Mínimo de 8 caracteres.</span></div>
      <div><label className="field-label" htmlFor="n-senha2">Repita a senha</label><input className="field" id="n-senha2" name="senha2" type="password" required minLength={8} autoComplete="new-password" /></div>
      {state && !state.ok && <Status state={state} />}
      <button className="btn btn-app self-start" disabled={pending}>{pending ? "Salvando…" : "Salvar a senha"}</button>
    </form>
  );
}
