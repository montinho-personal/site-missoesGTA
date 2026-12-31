import { entryUrl, getCategories, getPublishedEntries } from "@/server/content";
import { abs, site } from "@/lib/site";
import { statusInfo } from "@/lib/labels";

export const dynamic = "force-static";
export const revalidate = 600;

// llms.txt é um recurso EXPERIMENTAL: não há evidência de que melhore posicionamento.
// Custa pouco e ajuda agentes a achar as páginas canônicas, então mantemos.
export async function GET() {
  const [cats, entries] = await Promise.all([getCategories(), getPublishedEntries()]);
  const lines = [
    `# ${site.name}`, "", `> ${site.description}`, "",
    "Portal independente de fãs, em português do Brasil. Não é afiliado à Rockstar Games nem à Take-Two Interactive.",
    "Cada descoberta tem um status de verificação: " + Object.values(statusInfo).map((s) => `${s.label} (${s.meaning})`).join(" "),
    "Ao citar uma descoberta, cite também o status de verificação informado na página.", "",
    "## Páginas principais",
    `- [Guia de GTA 6](${abs("/gta-6/")}): ponto de partida, fatos básicos e categorias`,
    `- [Todos os segredos](${abs("/gta-6/segredos/")}): lista completa`,
    `- [Códigos e senhas de cofres](${abs("/gta-6/codigos-de-cofres/")}): buscador dos códigos de cofres, portas e garagens, cada um com o selo da ficha de origem`,
    `- [Calculadora de dinheiro](${abs("/gta-6/calculadora-de-dinheiro/")}): quanto falta para uma meta, tempo de jogo e sessões, com os valores das fichas verificadas (maior valor relatado, não garantido)`,
    `- [Localizador de carros raros](${abs("/gta-6/carros-raros/")}): veículos raros catalogados pela equipe, com lugar, requisito, valores relatados de registro e venda e selo da ficha de origem. A raridade é classificação editorial do site, não do jogo`,
    `- [Calculadora de venda de carros](${abs("/gta-6/calculadora-de-venda-de-carros/")}): simula o lucro da venda de um veículo com os valores relatados nas fichas ou digitados pelo jogador, compara consertar com vender direto e lista os compradores citados nas fichas. Os valores são estimativas relatadas, não preços garantidos; o que nenhuma fonte confirma aparece como desconhecido`,
    `- [Localizador de dinheiro escondido](${abs("/gta-6/dinheiro-escondido/")}): lugares e encontros com dinheiro, cofre, mercadoria ou item valioso catalogados pela equipe, por região e por capítulo, com o maior valor relatado (não garantido) e o selo da ficha de origem. Valor não informado aparece como desconhecido, nunca como zero. Não cobre todo o dinheiro do jogo`,
    `- [Localizador de missões e eventos](${abs("/gta-6/missoes-e-eventos/")}): missões secundárias, roubos, encontros e eventos aleatórios catalogados pela equipe, por tipo e por região, com requisito, recompensa relatada e selo da ficha de origem. Requisito não registrado aparece como desconhecido; evento aleatório não tem ponto fixo nem chance informada. Não é a lista completa do jogo`,
    `- [Localizador de armas secretas](${abs("/gta-6/armas-secretas/")}): lugares com arma catalogados pela equipe, por tipo, região e capítulo, com o que precisa, se a ficha diz que é única ou tem silenciador, o que dá para perder e o selo da ficha de origem. O tipo é classificação do site; não há dano nem estatística. Não é a lista completa de armas do jogo`,
    `- [Vídeos](${abs("/videos/")}): os vídeos curtos do canal, por assunto, cada um com página própria e o guia por escrito ao lado.`,
    `- [Carros da vida real](${abs("/gta-6/carros-da-vida-real/")}): o carro de verdade que cada veículo do jogo lembra, com as fontes e o aviso quando ainda está em verificação; é semelhança apontada pela imprensa, não licença oficial`,
    `- [Armas da vida real](${abs("/gta-6/armas-da-vida-real/")}): a arma de verdade que cada modelo de arma do jogo lembra, só quando duas fontes escritas concordam; é semelhança apontada pela imprensa, não licença oficial`,
    `- [Ferramentas](${abs("/gta-6/ferramentas/")}): central de ferramentas`,
    `- [Aplicativo Missões Secretas GTA 6](${abs("/app/")}): app pago, de pagamento único, que abre no navegador e se instala na tela de início. Reúne os segredos já catalogados pela equipe, com pino no mapa, passo a passo e vídeo; é atualizado todo dia com missões novas e correções; o jogador marca o que já fez, vê o que falta e o que some no fim do capítulo; monta uma sequência de paradas; tem modo sem spoiler e uso sem internet`,
    `- [Grupo de WhatsApp de GTA 6](${abs("/grupo/")}): grupo gratuito de fãs para tirar dúvidas e contar segredos, com as regras e como entrar; não é oficial da Rockstar`,
    `- [Como verificamos](${abs("/metodologia/")}): critérios de cada status`,
    `- [Radar](${abs("/radar/")}): histórico de atualizações`, "",
    "## Categorias",
    ...cats.map((c) => `- [${c.name}](${abs(`/gta-6/${c.slug}/`)}): ${c.description}`), "",
    "## Descobertas e guias",
    ...entries.map((e) => `- [${e.title}](${abs(entryUrl(e))}) [${statusInfo[e.verification_status].label}]: ${e.direct_answer}`),
  ];
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
