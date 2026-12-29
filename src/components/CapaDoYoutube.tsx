"use client";
// Capa de vídeo do YouTube em alta (pedido do dono em 28/12/2026). Se o vídeo não tiver a versão em alta,
// o YouTube responde com uma imagem cinza de 120 px: aí volta a capa padrão, que todo vídeo tem.
import { useState } from "react";
import { capaNitida, thumbUrl } from "@/lib/video-url";

export function CapaDoYoutube({ id, className = "", prioridade = false }: { id: string; className?: string; prioridade?: boolean }) {
  const [padrao, setPadrao] = useState(false);
  const confere = (img: HTMLImageElement | null) => { if (img?.complete && img.naturalWidth <= 120) setPadrao(true); };
  const src = padrao ? thumbUrl({ platform: "youtube", id })! : capaNitida(id);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img key={src} src={src} alt="" loading={prioridade ? undefined : "lazy"} fetchPriority={prioridade ? "high" : undefined} decoding="async" data-capa-youtube
      ref={padrao ? undefined : confere} onLoad={padrao ? undefined : (e) => confere(e.currentTarget)} onError={padrao ? undefined : () => setPadrao(true)}
      className={`absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.04] ${className}`} />
  );
}
