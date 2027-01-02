import Link from "next/link";
import { Shell } from "@/components/Shell";
import { pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata = pageMeta({ title: "Política de privacidade", description: `Quais dados o ${site.name} trata, para quê, por quanto tempo e como você exerce seus direitos previstos na LGPD.`, path: "/privacidade/" });

export default function Privacidade() {
  return (
    <Shell title="Política de privacidade" path="/privacidade/" lead="Resumo honesto: dá para usar o portal inteiro sem cadastro, e a medição de audiência só liga se você aceitar.">
      <div className="prose text-fg-muted">
        <p className="text-sm">Última atualização: 1º de janeiro de 2027.</p>
        <h2>O que fica só no seu aparelho</h2>
        <p>Favoritos, preferência de spoilers, histórico de buscas (se você ativar) e a sua escolha de consentimento e, por até 30 minutos, o atalho para um Pix que você ainda não pagou são guardados no armazenamento local do navegador. Esses dados não são enviados aos nossos servidores e somem se você limpar os dados do navegador.</p>
        <h2>O que recebemos quando você envia algo</h2>
        <ul>
          <li><strong>Envio de descoberta, correção ou contato:</strong> o texto que você escreveu, o link de evidência e, se você informar, nome e e-mail. Usamos para apurar, responder e dar crédito. Base legal: seu consentimento e nosso legítimo interesse em manter a informação correta.</li>
          <li><strong>Lista de aviso do aplicativo:</strong> seu e-mail e a data do consentimento, usados apenas para avisar sobre o lançamento. Você pode pedir a remoção a qualquer momento.</li>
          <li><strong>Compra do aplicativo:</strong> seu e-mail, o valor e a situação do pedido, mais o acesso gerado e os aparelhos em que ele foi aberto (um identificador aleatório, sem dado pessoal). Usamos o e-mail para mandar a confirmação da compra e o link de entrada ou de nova senha quando você pedir. Se você gerar um Pix e ele vencer sem pagamento, mandamos um único lembrete para esse e-mail. Quem comprou também pode receber, no máximo uma vez por semana, um e-mail com as novidades do app; base legal: nosso legítimo interesse em avisar o cliente do que entrou no que ele comprou. Todo e-mail desses tem um link para sair da lista, e sair não muda a compra nem o acesso. A senha nunca fica guardada: guardamos só um resumo dela que não dá para desfazer. O pagamento acontece na página do Mercado Pago; não recebemos nem guardamos dados de cartão. Guardamos o pedido pelo prazo exigido pela legislação fiscal e de consumo.</li>
          <li><strong>Proteção contra abuso:</strong> para limitar envios em massa, guardamos por até 24 horas um identificador derivado do endereço IP de forma irreversível (hash). Não guardamos o IP em si.</li>
        </ul>
        <h2>Medição de audiência</h2>
        <p>Se você aceitar no aviso de consentimento, carregamos o Google Analytics 4 para entender quais páginas ajudam mais: buscas feitas no site, páginas vistas, cliques em botões, vídeos assistidos e compras concluídas. A mesma medição vale para o aplicativo, que fica em app.missoessecretasgta.com.br. Com o aceite, também guardamos neste navegador de onde você chegou (por exemplo, um link do Instagram ou uma busca no Google); se você comprar, essa origem fica registrada junto com o pedido, para sabermos quais divulgações funcionam. Se você recusar, a medição não é carregada e nada é guardado no navegador. Você pode mudar de ideia em “Preferências de privacidade”, no rodapé.</p>
        <p>Uma coisa vale com ou sem aceite: quando alguém chega por um link de divulgação (de um anúncio ou de um vídeo, por exemplo), somamos 1 à contagem daquela divulgação. É só um número por dia, por link e por página. Não usa cookie, não grava nada no seu aparelho e não guarda nada que identifique você.</p>
        <p>Na página do aplicativo fazemos o mesmo, com ou sem aceite: somamos 1 quando alguém abre a página, começa a preencher a compra ou toca em comprar. Também é só um número por dia e por origem, sem cookie, sem gravar nada no seu aparelho e sem o que foi digitado. Serve para sabermos se a página funciona.</p>
        <p>No site inteiro contamos também as visitas e as páginas vistas, com ou sem aceite: somamos 1 para a página aberta e para a origem da visita (por exemplo, “busca no Google” ou “Instagram”). É só um número por dia, por página e por origem, sem cookie, sem gravar nada no seu aparelho e sem nada que identifique você.</p>
        <p>Outra coisa vale com ou sem aceite: se você chegar por um link de divulgação e comprar o aplicativo na mesma visita, o pedido leva junto de qual divulgação você veio (por exemplo, “Instagram, link da bio”) e a página por onde entrou. Isso também não usa cookie nem grava nada no seu aparelho: a informação existe só enquanto a página está aberta e fica guardada apenas com o pedido, para sabermos quais divulgações funcionam.</p>
        <h2>Com quem compartilhamos</h2>
        <p>Com os fornecedores que operam o site (hospedagem, banco de dados e, com seu consentimento, medição de audiência). Não vendemos dados pessoais.</p>
        <h2>Por quanto tempo</h2>
        <p>Envios da comunidade ficam guardados enquanto forem úteis para a apuração e o histórico editorial. E-mails da lista de aviso são apagados depois do lançamento ou quando você pedir, o que vier primeiro.</p>
        <h2>Seus direitos</h2>
        <p>Pela Lei Geral de Proteção de Dados (Lei 13.709/2018), você pode pedir confirmação, acesso, correção, anonimização, portabilidade e eliminação dos seus dados, além de revogar o consentimento. Faça o pedido pela página de <Link href="/contato/">contato</Link>.</p>
        <h2>Menores de idade</h2>
        <p>GTA 6 é um jogo com classificação indicativa para adultos, e este portal é voltado a esse público. Não coletamos intencionalmente dados de crianças.</p>
        <h2>Mudanças</h2>
        <p>Quando esta política mudar, a data no topo muda junto.</p>
      </div>
    </Shell>
  );
}
