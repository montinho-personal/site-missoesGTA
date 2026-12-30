import { caminhoDaArte, LADO, type ArteResumo } from "@/lib/artes-resumo";
import { site } from "@/lib/site";

/** Imagem de resumo do artigo, feita por nós (src/lib/artes-resumo.ts). Os mesmos números estão no texto. */
export function ArteDoArtigo({ arte }: { arte: ArteResumo }) {
  return (
    <figure data-arte-resumo className="max-w-xl">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={caminhoDaArte(arte)} alt={arte.alt} width={LADO} height={LADO} loading="lazy" decoding="async" className="rounded-xl border border-ink-600 w-full h-auto" />
      <figcaption className="mt-2 text-sm text-fg-subtle">{arte.legenda} Arte: {site.name}.</figcaption>
    </figure>
  );
}
