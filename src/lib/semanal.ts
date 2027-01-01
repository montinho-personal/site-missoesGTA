// E-mail semanal para quem comprou o app. Cada edição é um arquivo em content/semanal/<dia>.json.
// Trava: a edição só sai com "liberado": true, e isso só muda depois do "pode" do dono.
import e20270102 from "../../content/semanal/2027-01-02.json";
import { site } from "./site";

export interface Edicao {
  dia: string; liberado: boolean; assunto: string; titulo: string; abertura: string;
  carro: { ref: string; nome: string; imagem: string; alt: string; texto: string; atencao?: string };
  missoes: { ref: string; icone: string; nome: string; texto: string }[];
  video: { id: string; imagem: string; titulo: string };
}
export const EDICOES: Edicao[] = [e20270102];

/** A edição sai do dia dela, às 9h, até o dia seguinte, e só das 9h às 21h de Brasília. */
export function edicaoDaVez(agora: Date, edicoes: Edicao[] = EDICOES): Edicao | null {
  const br = new Date(agora.getTime() - 3 * 3600_000), hora = br.getUTCHours();
  if (hora < 9 || hora >= 21) return null;
  const hoje = br.toISOString().slice(0, 10), ontem = new Date(br.getTime() - 86400_000).toISOString().slice(0, 10);
  return edicoes.find((e) => e.liberado && (e.dia === hoje || e.dia === ontem)) ?? null;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!).replace(/US\$ /g, () => "US$&nbsp;");

export function semanalEmail(e: Edicao, sair: string, app: string) {
  const link = (ref: string) => `${app.replace(/\/$/, "")}/app/s/${ref}?utm_source=email&utm_medium=semanal&utm_campaign=${e.dia}`;
  const video = `https://www.youtube.com/shorts/${e.video.id}`;
  const P = "margin:0;font-size:15px;line-height:1.5;color:#bdb8d9";
  const botao = (h: string, t: string, bg = "#6d43e0") => `<a href="${esc(h)}" style="display:inline-block;background:${bg};color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:13px 22px;border-radius:10px">${t}</a>`;
  const rotulo = (t: string, extra = "") => `<p style="margin:0 0 10px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#ffc053;font-weight:bold;${extra}">${t}</p>`;
  const porque = "Você recebe este e-mail porque comprou o app.", iguais = "a compra e o acesso continuam iguais.";
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#0c0b19;font-family:Arial,Helvetica,sans-serif;color:#f5f3ff">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 14px">
<table role="presentation" width="100%" style="max-width:520px;background:#131127;border:1px solid #2a2650;border-radius:14px" cellpadding="0" cellspacing="0"><tr><td style="padding:26px 22px">
<p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#ff4d9d;font-weight:bold">Missões Secretas GTA 6</p>
<h1 style="margin:0 0 12px;font-size:25px;line-height:1.2;color:#ffffff">${esc(e.titulo)}</h1>
<p style="${P};font-size:16px;margin-bottom:24px">${esc(e.abertura)}</p>
${rotulo("Carro raro da semana")}
<img src="${site.url}${e.carro.imagem}" width="474" alt="${esc(e.carro.alt)}" style="display:block;width:100%;height:auto;border-radius:10px">
<p style="margin:14px 0 6px;font-size:20px;font-weight:bold;color:#ffffff">${esc(e.carro.nome)}</p>
<p style="${P}">${esc(e.carro.texto)}</p>
${e.carro.atencao ? `<p style="${P};margin-top:8px"><b style="color:#ffc053">Atenção:</b> ${esc(e.carro.atencao)}</p>` : ""}
<p style="margin:16px 0 26px">${botao(link(e.carro.ref), "Ver onde pegar")}</p>
${rotulo(`Mais ${e.missoes.length} para fazer hoje`)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${e.missoes.map((m) => `<tr><td width="44" valign="top" style="padding:16px 0;border-top:1px solid #2a2650;font-size:26px;line-height:1.2">${m.icone}</td><td style="padding:16px 0;border-top:1px solid #2a2650"><p style="margin:0 0 4px;font-size:17px;font-weight:bold;color:#ffffff">${esc(m.nome)}</p><p style="${P}">${esc(m.texto)}</p><p style="margin:8px 0 0"><a href="${esc(link(m.ref))}" style="color:#5ce1f2;font-size:15px;font-weight:bold">Abrir no app</a></p></td></tr>`).join("")}</table>
${rotulo("Vídeo da semana", "margin-top:14px;padding-top:20px;border-top:1px solid #2a2650")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="154" valign="top"><img src="${site.url}${e.video.imagem}" width="140" alt="Capa do vídeo" style="display:block;border-radius:8px"></td><td valign="middle"><p style="margin:0 0 10px;font-size:17px;line-height:1.35;font-weight:bold;color:#ffffff">${esc(e.video.titulo)}</p>${botao(video, "▶ Assistir", "#2a2650")}</td></tr></table>
<p style="${P};margin-top:24px;padding-top:20px;border-top:1px solid #2a2650">Já fez alguma? Marca no app e vê quanto falta. ✅</p>
<p style="margin:14px 0 0;font-size:16px;font-weight:bold;color:#ffffff">A gente passa a visão. O corre é contigo.</p>
<p style="margin:22px 0 0;font-size:12px;line-height:1.6;color:#9690b8">${porque} Não quer mais? <a href="${esc(sair)}" style="color:#9690b8">Sair da lista</a>: ${iguais}<br>Guia não oficial, sem ligação com a Rockstar Games. <a href="${site.url}" style="color:#9690b8">${site.url.replace(/^https?:\/\//, "")}</a></p>
</td></tr></table></td></tr></table></body></html>`;
  const text = [e.titulo, "", e.abertura, "", `CARRO RARO DA SEMANA: ${e.carro.nome}`, e.carro.texto, ...(e.carro.atencao ? [`Atenção: ${e.carro.atencao}`] : []), link(e.carro.ref), "",
    ...e.missoes.flatMap((m) => [m.nome, m.texto, link(m.ref), ""]), `VÍDEO DA SEMANA: ${e.video.titulo}`, video, "", "A gente passa a visão. O corre é contigo.", "", `${porque} Sair da lista (${iguais.slice(0, -1)}): ${sair}`, "Guia não oficial, sem ligação com a Rockstar Games."].join("\n");
  return { subject: e.assunto, html, text };
}
