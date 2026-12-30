"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useEffect, useState, useSyncExternalStore } from "react";
import { Icon } from "./Icon";
import { ecommerce, getConsent, track, type TrackEvent } from "@/lib/analytics";
import { favs, spoilers } from "@/lib/store";

const sub = (name: string) => (cb: () => void) => {
  window.addEventListener(name, cb); window.addEventListener("storage", cb);
  return () => { window.removeEventListener(name, cb); window.removeEventListener("storage", cb); };
};

export function useFavIds(): string[] {
  const raw = useSyncExternalStore(sub("gs:favs"), () => { try { return localStorage.getItem("gs:favs") ?? "[]"; } catch { return "[]"; } }, () => "[]");
  try { return JSON.parse(raw) as string[]; } catch { return []; }
}

export function FavButton({ id, title, withLabel }: { id: string; title: string; withLabel?: boolean }) {
  const on = useFavIds().includes(id);
  return (
    <button
      type="button"
      className={`fav-btn relative z-20 inline-flex items-center justify-center gap-2 rounded-full border border-ink-500 text-fg-muted hover:border-gold hover:text-gold ${withLabel ? "min-h-11 px-4 text-sm font-semibold" : "size-11 -m-1.5"}`}
      aria-pressed={on}
      aria-label={withLabel ? undefined : on ? `Remover "${title}" dos favoritos` : `Salvar "${title}" nos favoritos`}
      onClick={() => { const now = favs.toggle(id); track(now ? "favorite_add" : "favorite_remove", { entry_id: id }); }}
    >
      <Icon name="star" size={18} />
      {withLabel && (on ? "Salvo" : "Salvar")}
    </button>
  );
}

export function RevealButton() {
  return (
    <button type="button" className="btn btn-ghost btn-sm relative z-20"
      onClick={(ev) => { const host = ev.currentTarget.closest("[data-spoiler]"); host?.setAttribute("data-revealed", ""); track("spoiler_reveal"); }}>
      <Icon name="eye" size={16} />Mostrar mesmo assim
    </button>
  );
}

export function useSpoilersOn() {
  return useSyncExternalStore(sub("gs:spoilers"), () => spoilers.isOn(), () => true);
}

export function SpoilerToggle({ compact }: { compact?: boolean }) {
  const on = useSpoilersOn();
  return (
    <button type="button" role="switch" aria-checked={on}
      className={`inline-flex items-center gap-2.5 min-h-11 rounded-full border px-3.5 text-sm font-semibold ${on ? "border-ok/60 text-ok" : "border-ink-500 text-fg-muted"}`}
      onClick={() => { spoilers.set(!on); track("spoiler_toggle", { protection: !on }); }}>
      <Icon name={on ? "shield" : "eye"} size={18} />
      <span>{compact ? "Spoilers" : "Proteção contra spoilers"}: <span className="font-bold">{on ? "ligada" : "desligada"}</span></span>
    </button>
  );
}

export function TrackLink({ href, event, params, className, children, external }: { href: string; event: TrackEvent; params?: Record<string, string | number | boolean>; className?: string; children: React.ReactNode; external?: boolean }) {
  if (external) return <a href={href} className={className} rel="noopener" onClick={() => track(event, params)}>{children}</a>;
  return <Link href={href} className={className} onClick={() => track(event, params)}>{children}</Link>;
}

export function TrackView({ event, params }: { event: TrackEvent; params?: Record<string, string | number | boolean> }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { track(event, params); }, []);
  return null;
}

export function ShareButton({ title, url }: { title: string; url: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="inline-flex items-center gap-2 min-h-11 px-4 rounded-full border border-ink-500 text-fg-muted text-sm font-semibold hover:border-cyan hover:text-cyan"
      onClick={async () => {
        try {
          if (navigator.share) { await navigator.share({ title, url }); track("share", { method: "native", url }); }
          else { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2500); track("share", { method: "copy", url }); }
        } catch {}
      }}>
      <Icon name={done ? "check" : "share"} size={18} />
      <span aria-live="polite">{done ? "Link copiado" : "Compartilhar"}</span>
    </button>
  );
}

/** Pix copia e cola: botão que copia o código e confirma na tela. */
export function CopyPix({ code }: { code: string }) {
  const [copied, setCopied] = useState(false), [manual, setManual] = useState(false);
  const copiar = async () => {
    let foi = false;
    try { await navigator.clipboard.writeText(code); foi = true; } catch {
      // Navegadores internos (Instagram, TikTok) costumam negar a cópia: tenta do jeito antigo e, se não der, deixa selecionado.
      const c = document.getElementById("pix-code");
      if (c instanceof HTMLTextAreaElement) { c.focus(); c.setSelectionRange(0, code.length); try { foi = document.execCommand("copy"); } catch {} }
    }
    setCopied(foi); setManual(!foi);
    if (foi) setTimeout(() => setCopied(false), 6000);
  };
  return (
    <div className="flex flex-col gap-2">
      <label className="field-label" htmlFor="pix-code">Pix copia e cola</label>
      <textarea id="pix-code" readOnly value={code} rows={3} className="field font-mono text-xs break-all" onFocus={(e) => e.currentTarget.select()} />
      <button type="button" className="btn btn-app" onClick={copiar}>
        {copied ? "Código copiado. Agora cole no app do banco" : "Copiar código Pix"}
      </button>
      <p role="status" aria-live="polite" className={manual ? "text-sm" : "sr-only"}>{copied ? "Código copiado" : manual ? "Não deu para copiar sozinho. O código já está selecionado: toque e segure nele e escolha Copiar." : ""}</p>
    </div>
  );
}

const PEDIDO = "gs:pix-aberto";
/** Guarda neste navegador o caminho de volta para um Pix em aberto (some ao pagar ou ao vencer). */
export function LembraPedido({ id, segundos }: { id: string; segundos: number }) {
  useEffect(() => {
    try {
      if (segundos > 0) localStorage.setItem(PEDIDO, JSON.stringify({ id, ate: Date.now() + segundos * 1000 }));
      else if (localStorage.getItem(PEDIDO)?.includes(id)) localStorage.removeItem(PEDIDO);
    } catch {}
  }, [id, segundos]);
  return null;
}
/** "Você tem um Pix em aberto": para quem fechou a aba antes de pagar. */
export function PixEmAberto() {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem(PEDIDO) ?? "null") as { id: string; ate: number } | null;
      if (p && /^[a-f0-9]{32}$/.test(p.id) && p.ate > Date.now()) startTransition(() => setId(p.id));
      else if (p) localStorage.removeItem(PEDIDO);
    } catch {}
  }, []);
  if (!id) return null;
  return <p className="card border-violet/60 p-4">Você tem um Pix em aberto. <a href={`/app/acesso/?pedido=${id}`} className="link font-bold">Voltar para o pagamento</a></p>;
}

/** Enquanto o Pix não confirma, a página se confere sozinha a cada poucos segundos. */
export function AutoRefresh({ seconds = 5, porSegundos }: { seconds?: number; /** Por quanto tempo conferir. Vem do servidor: a hora do celular pode estar errada. */ porSegundos?: number }) {
  const router = useRouter();
  useEffect(() => {
    const stop = porSegundos ? performance.now() + porSegundos * 1000 : Infinity;
    const t = setInterval(() => { if (performance.now() < stop && document.visibilityState === "visible") router.refresh(); }, seconds * 1000);
    // Voltou do app do banco: confere na hora, sem esperar a próxima volta do relógio.
    const volta = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", volta);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", volta); };
    // O prazo conta da abertura da página; cada atualização não o reinicia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, seconds]);
  return null;
}

/** Botão que copia um texto pronto (mensagem, código) e confirma na tela. */
export function CopyText({ text, label = "Copiar mensagem", done = "Copiado" }: { text: string; label?: string; done?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" className="btn btn-ghost" onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch {} }}>
      {copied ? done : label}
      <span role="status" aria-live="polite" className="sr-only">{copied ? done : ""}</span>
    </button>
  );
}

/**
 * A compra confirmada vira o evento "purchase" do GA4, uma vez só por pedido (o GA4 também descarta repetidos
 * pelo transaction_id). Roda na página de acesso, no navegador de quem comprou: a origem da visita fica ligada à compra.
 */
export function PurchaseTracker({ orderId, cents, metodo }: { orderId: string; cents: number; metodo: "pix" | "cartao" }) {
  useEffect(() => {
    const key = `gs:compra-medida:${orderId}`;
    try { if (localStorage.getItem(key)) return; } catch { return; }
    if (getConsent() !== "granted") return;
    track("purchase", ecommerce(cents, { transaction_id: orderId, payment_type: metodo }));
    try { localStorage.setItem(key, "1"); } catch {}
  }, [orderId, cents, metodo]);
  return null;
}
