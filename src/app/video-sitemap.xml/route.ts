// Sitemap de vídeos (docs/29): só as páginas próprias de /videos/, geradas da mesma lista que a central usa.
import { getCentralDeVideos } from "@/server/central-de-videos";
import { sitemapDeVideos } from "@/lib/central-de-videos";
import { abs } from "@/lib/site";

export const revalidate = 600;

export async function GET() {
  const { dentro } = await getCentralDeVideos();
  return new Response(sitemapDeVideos(dentro, abs), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
