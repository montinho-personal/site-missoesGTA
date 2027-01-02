// Migrações versionadas. Cada item roda uma única vez (tabela _migrations).
// O mesmo SQL serve para Postgres (Supabase) e para o PGlite local.
export const migrations: { id: string; sql: string }[] = [
  {
    id: "001_init",
    sql: `
create table games (
  id text primary key,
  slug text not null unique,
  name text not null,
  short_name text not null,
  released_on date,
  published boolean not null default false,
  sort int not null default 0
);

create table categories (
  id text primary key,
  game_id text not null references games(id),
  slug text not null,
  name text not null,
  tagline text not null default '',
  description text not null default '',
  intro_md text not null default '',
  icon text not null default 'compass',
  cta_key text,
  seo_title text,
  seo_description text,
  faq jsonb not null default '[]',
  sort int not null default 0,
  published boolean not null default true,
  unique (game_id, slug)
);

create table regions (
  id text primary key,
  game_id text not null references games(id),
  slug text not null,
  name text not null,
  description text not null default '',
  source_url text,
  sort int not null default 0,
  unique (game_id, slug)
);

create table authors (
  id text primary key,
  slug text not null unique,
  name text not null,
  role text not null default '',
  bio text not null default ''
);

create table entries (
  id text primary key,
  app_ref text,
  game_id text not null references games(id),
  category_id text not null references categories(id),
  region_id text references regions(id),
  author_id text references authors(id),
  kind text not null default 'descoberta' check (kind in ('descoberta','guia')),
  slug text not null,
  title text not null,
  direct_answer text not null default '',
  summary text not null default '',
  body_md text not null default '',
  location_text text,
  landmark text,
  coords jsonb,
  character_req text,
  requirements text,
  progress_required text,
  conditions text,
  steps jsonb not null default '[]',
  reward text,
  reward_type text,
  repeatable text,
  missable text,
  common_mistakes jsonb not null default '[]',
  troubleshooting jsonb not null default '[]',
  platform_tested text,
  game_version text,
  last_verified_on date,
  verification_status text not null default 'investigacao'
    check (verification_status in ('confirmado','relato','investigacao','desmentido','desatualizado','mod')),
  evidence_type text not null default 'relatos'
    check (evidence_type in ('oficial','teste_direto','relatos','teoria','vazamento','mod','outra_versao')),
  spoiler_level text not null default 'nenhum' check (spoiler_level in ('nenhum','leve','historia')),
  sources jsonb not null default '[]',
  media jsonb not null default '[]',
  faq jsonb not null default '[]',
  related jsonb not null default '[]',
  tags jsonb not null default '[]',
  seo_title text,
  seo_description text,
  workflow_status text not null default 'rascunho'
    check (workflow_status in ('rascunho','revisao','aprovado','publicado','arquivado')),
  featured boolean not null default false,
  reviewed_by text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category_id, slug)
);
create index entries_public_idx on entries (workflow_status, published_at);

create table entry_changes (
  id serial primary key,
  entry_id text not null references entries(id) on delete cascade,
  changed_at timestamptz not null default now(),
  kind text not null default 'atualizacao',
  note text not null,
  is_public boolean not null default true
);

create table keywords (
  id serial primary key,
  keyword text not null,
  keyword_norm text not null unique,
  original_terms jsonb not null default '[]',
  sources jsonb not null default '[]',
  first_collected date,
  last_collected date,
  country text,
  language text,
  volume int,
  trend text,
  difficulty int,
  relevance int,
  intent_primary text,
  intent_secondary text,
  cluster text,
  subcluster text,
  entity text,
  game text,
  page_primary_keyword text,
  is_page_primary boolean not null default false,
  planned_url text,
  existing_url text,
  priority text,
  commercial_potential text,
  app_conversion_potential text,
  production_status text not null default 'nao_iniciado',
  indexing_status text,
  needs_update boolean not null default false,
  notes text
);

create table redirects (
  id serial primary key,
  from_path text not null unique,
  to_path text not null,
  code int not null default 301,
  created_at timestamptz not null default now()
);

create table ctas (
  key text primary key,
  eyebrow text not null default '',
  headline text not null,
  body text not null default '',
  button_label text not null,
  active boolean not null default true
);

create table submissions (
  id serial primary key,
  kind text not null check (kind in ('descoberta','correcao','contato')),
  status text not null default 'pendente' check (status in ('pendente','aprovado','rejeitado','spam')),
  name text,
  email text,
  payload jsonb not null default '{}',
  entry_id text,
  ip_hash text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  review_note text
);

create table waitlist (
  id serial primary key,
  email text not null unique,
  source text,
  consent_at timestamptz not null default now()
);

create table rate_events (
  bucket text not null,
  key text not null,
  at timestamptz not null default now()
);
create index rate_events_idx on rate_events (bucket, key, at);
`,
  },
  {
    // Alinhamento com o aplicativo: mesma regra de selos e as fichas dele como fonte única.
    id: "002_selos_e_fichas_do_app",
    sql: `
alter table entries add column if not exists pin_precision text;
alter table entries add column if not exists pin_evidence text;
alter table entries add column if not exists chapter int not null default 0;
alter table entries add column if not exists reward_value int;
alter table entries drop constraint if exists entries_verification_status_check;
update entries set verification_status = case verification_status
  when 'relato' then 'provavel' when 'investigacao' then 'nao_verificado'
  when 'desatualizado' then 'desmentido' when 'mod' then 'desmentido' else verification_status end;
alter table entries alter column verification_status set default 'nao_verificado';
alter table entries add constraint entries_verification_status_check
  check (verification_status in ('testado','confirmado','provavel','nao_verificado','desmentido'));
delete from entries where reviewed_by is null;
update entries set region_id = null;
delete from regions;
delete from categories c where not exists (select 1 from entries e where e.category_id = c.id);
delete from ctas;
`,
  },
  {
    // Venda do aplicativo: pedidos (Mercado Pago) e acessos (compra ou cortesia).
    id: "003_pedidos_e_acessos",
    sql: `
create table orders (
  id text primary key,
  email text not null,
  amount_cents int not null,
  status text not null default 'pendente' check (status in ('pendente','pago','recusado','estornado')),
  payment_id text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create table licenses (
  code text primary key,
  email text,
  origin text not null check (origin in ('compra','cortesia')),
  status text not null default 'ativa' check (status in ('ativa','revogada')),
  order_id text unique references orders(id),
  note text,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  last_used_at timestamptz
);
`,
  },
  {
    // Ajustes que o dono muda pelo painel, sem novo deploy (ex.: preço do aplicativo).
    id: "004_ajustes",
    sql: `
create table settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
`,
  },
  {
    // Pix direto no site: o QR Code fica guardado no pedido para a página de acesso mostrar.
    id: "005_pix",
    sql: `
alter table orders add column pix_qr text;
alter table orders add column pix_qr_b64 text;
alter table orders add column pix_expires_at timestamptz;
`,
  },
  {
    // Cortesias em quantidade: um código com várias vagas (cada aparelho ocupa uma) e lotes de códigos.
    id: "006_vagas_e_lotes",
    sql: `
alter table licenses add column max_uses int;
alter table licenses add column batch text;
create index licenses_batch on licenses (batch);
create table license_uses (
  code text not null references licenses(code) on delete cascade,
  device text not null,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  primary key (code, device)
);
`,
  },
  {
    // Acesso entregue: quando o e-mail de confirmação saiu (vazio = compra paga sem acesso entregue).
    id: "007_entrega_do_acesso",
    sql: `
alter table orders add column access_email_at timestamptz;
alter table orders add column access_email_error text;
`,
  },
  {
    // "Já comprei" no app instalado do iPhone: código de 6 dígitos por e-mail, válido por 15 minutos.
    id: "008_codigo_de_entrada",
    sql: `
create table login_codes (
  id bigserial primary key,
  email text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts int not null default 0,
  used_at timestamptz
);
create index login_codes_email on login_codes (email, expires_at);
`,
  },
  {
    // Conta do comprador: e-mail e senha (só o resumo scrypt fica guardado) e pedidos de nova senha.
    id: "009_contas",
    sql: `
create table accounts (
  email text primary key,
  pass_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table password_resets (
  token_hash text primary key,
  email text not null,
  expires_at timestamptz not null,
  used_at timestamptz
);
`,
  },
  {
    // Sem mudança de tabela: só faz o conteúdo-semente rodar de novo e trazer a categoria
    // "Guia do jogador" e os guias novos (o seed nunca sobrescreve o que já existe).
    id: "010_guia_do_jogador",
    sql: `select 1;`,
  },
  {
    // Conceito central do app (27/11/2026): "O segredo a gente revela. A aventura é você quem vive."
    id: "011_chamadas_do_app",
    sql: `
update ctas set eyebrow = 'Seu comparsa de bolso', headline = 'O segredo a gente revela. A aventura é você quem vive.', body = 'Segredos, localizações, orientações e vídeos de quem já fez, no seu bolso. R$ 4,20, pagamento único, sem mensalidade.', button_label = 'Conhecer o aplicativo' where key = 'padrao';
update ctas set eyebrow = 'Seu comparsa de bolso', headline = 'A missão que o jogo não te mostra. O app mostra onde ela começa.', body = 'O resto, a perseguição e o caos, é história sua. O segredo a gente revela; a aventura é você quem vive.', button_label = 'Conhecer o aplicativo' where key = 'missoes';
update ctas set eyebrow = 'Seu comparsa de bolso', headline = 'O app mostra a porta. Entrar é com você.', body = 'Bunkers e esconderijos com localização e vídeo de quem já foi. O segredo a gente revela; a aventura é sua.', button_label = 'Conhecer o aplicativo' where key = 'lugares';
update ctas set eyebrow = 'Seu comparsa de bolso', headline = 'Saber onde está o dinheiro é metade do assalto.', body = 'A outra metade é escapar com ele. O app mostra o esconderijo e o caminho; a fuga é com você.', button_label = 'Conhecer o aplicativo' where key = 'dinheiro';
update ctas set eyebrow = 'Seu comparsa de bolso', headline = 'Saber onde está o carro não faz a polícia facilitar.', body = 'O app mostra o pino e o vídeo de quem já pegou. Chegar lá inteiro é com você.', button_label = 'Conhecer o aplicativo' where key = 'veiculos';
update ctas set eyebrow = 'Seu comparsa de bolso', headline = 'Quanta aventura você já deixou para trás?', body = 'O app lembra o que você achou e mostra o que ainda falta. O segredo a gente revela; a aventura é sua.', button_label = 'Conhecer o aplicativo' where key = 'colecionaveis';
update ctas set eyebrow = 'Seu comparsa de bolso', headline = 'Tem coisa em Leonida que pouca gente viu.', body = 'O app mostra onde procurar. O que acontece lá é história sua.', button_label = 'Conhecer o aplicativo' where key = 'misterios';
update ctas set eyebrow = 'Seu comparsa de bolso', headline = 'Você conhece GTA 6. Mas conhece tudo que ele esconde?', body = 'Segredos, localizações e vídeos no seu bolso, por R$ 4,20. O segredo a gente revela; a aventura é você quem vive.', button_label = 'Conhecer o aplicativo' where key = 'dicas';
`,
  },
  {
    // Voz da rua (27/11/2026, decisão do Montinho): gíria, sátira e humor nas chamadas do app. "{n} segredos pra meter o loko."
    id: "012_chamadas_na_lingua_da_rua",
    sql: `
update ctas set eyebrow = '{n} segredos pra meter o loko', headline = 'O segredo a gente revela. A aventura é você quem vive.', body = 'Onde tá a grana, o carro raro e o bunker, com mapa e vídeo de quem já fez. R$ 4,20, uma vez só, sem mensalidade.' where key = 'padrao';
update ctas set eyebrow = 'Seu comparsa de bolso', headline = 'Missão que o jogo esconde? A gente entrega onde começa.', body = 'A perseguição e o caos ficam por sua conta, parça. O segredo a gente revela; a aventura é você quem vive.' where key = 'missoes';
update ctas set eyebrow = 'Seu comparsa de bolso', headline = 'O app mostra a porta. Entrar é contigo, mano.', body = 'Bunker e esconderijo com localização e vídeo de quem já colou lá. O segredo a gente revela; a aventura é sua.' where key = 'lugares';
update ctas set eyebrow = 'Seu comparsa de bolso', headline = 'Saber onde tá a grana é metade do assalto.', body = 'A outra metade é sair vazado com ela. O app mostra o esconderijo e o caminho; a fuga é contigo.' where key = 'dinheiro';
update ctas set eyebrow = 'Seu comparsa de bolso', headline = 'Achar o carro raro é fácil. Quero ver despistar os homi.', body = 'O app dá o pino no mapa e o vídeo de quem já pegou. Chegar lá inteiro é contigo.' where key = 'veiculos';
update ctas set eyebrow = 'Seu comparsa de bolso', headline = 'Quanto rolê você já deixou passar batido?', body = 'O app lembra o que você já achou e mostra o que falta, sem caô. O segredo a gente revela; a aventura é sua.' where key = 'colecionaveis';
update ctas set eyebrow = 'Seu comparsa de bolso', headline = 'Tem coisa em Leonida que pouca gente viu, tá ligado?', body = 'O app mostra onde procurar. O que rola lá é história sua.' where key = 'misterios';
update ctas set eyebrow = '{n} segredos pra meter o loko', headline = 'Tu manja de GTA 6. Mas manja do que ele esconde?', body = 'Mapa, passo a passo e vídeo de quem já fez, por R$ 4,20. Sim, 4,20. Entendedores entenderão.' where key = 'dicas';
`,
  },
  {
    // A 012 chegou ao banco com o número escrito à mão (128). O número agora vem do app: "{n}" vira a contagem do dia.
    id: "013_numero_de_segredos_automatico",
    sql: `
update ctas set eyebrow = replace(eyebrow, '128 segredos', '{n} segredos'), headline = replace(headline, '128 segredos', '{n} segredos'), body = replace(body, '128 segredos', '{n} segredos');
`,
  },
  {
    // De onde veio cada compra: UTM, clique de anúncio e site de origem (primeiro e último toque), quando a pessoa aceitou a medição.
    id: "014_origem_do_pedido",
    sql: `alter table orders add column if not exists attribution jsonb;`,
  },
  {
    // Treino de Leonida: vídeos de dica (YouTube e TikTok tocam; Instagram é link), sempre de terceiros, com crédito.
    // Entram como rascunho e só aparecem depois de aprovados no painel. Cada vídeo pode pertencer a uma dica (entries).
    id: "015_videos_de_dica",
    sql: `
create table if not exists tip_videos (
  id serial primary key,
  entry_id text references entries(id) on delete set null,
  platform text not null check (platform in ('youtube','tiktok','instagram')),
  video_id text not null,
  url text not null,
  title text not null default '',
  creator_name text not null default '',
  creator_url text,
  theme text,
  status text not null default 'rascunho' check (status in ('rascunho','aprovado','rejeitado')),
  note text,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  unique (platform, video_id)
);
create index if not exists tip_videos_entry on tip_videos (entry_id, status, sort);
`,
  },
  {
    // Primeira leva do Treino de Leonida (pesquisa de 27/11/2026): 6 dicas e 24 vídeos, TUDO como rascunho, no conteúdo-semente
    // (content/seed/tips-entries.json e tip-videos.json). Sem mudança de tabela: só faz o seed rodar de novo.
    id: "016_treino_primeira_leva",
    sql: `select 1;`,
  },
  {
    // Treino de Leonida: textos das 6 dicas conferidos nos artigos completos (27/11/2026). Só troca o que ainda é rascunho intocado.
    id: "017_treino_textos_conferidos",
    sql: `
update entries set title = 'Comandos do GTA 6 no PS5 e no Xbox: o que mudou', verification_status = 'provavel', direct_answer = 'No esquema padrão, correr não é mais apertar o X várias vezes: você clica o analógico esquerdo (L3) para correr. Se preferir o jeito antigo, o esquema Clássico troca os botões de correr e agachar, e ainda tem a opção para canhotos. Tudo isso fica em Configurações > Esquema de controle, com prévia de cada botão.', sources = '[{"nome": "GTABase: guia completo de controles", "url": "https://www.gtabase.com/articles/gta-6/gta-6-controls-guide-ps5-xbox-button-layout", "tipo": "imprensa", "data": "2026-11-27", "nota": "Lido na íntegra em 27/11/2026."}, {"nome": "Shacknews: controles no PS5", "url": "https://www.shacknews.com/article/151396/gta6-ps5-controls", "tipo": "imprensa", "data": "2026-11-27", "nota": "Lido na íntegra em 27/11/2026."}, {"nome": "Push Square: o fim de apertar X para correr", "url": "https://www.pushsquare.com/news/2026/09/its-a-miracle-gta-6-wont-make-you-mash-the-x-button-to-sprint", "tipo": "imprensa", "data": "2026-11-27", "nota": "Lido na íntegra em 27/11/2026."}]'::jsonb where id = 'gta6-dica-comandos' and workflow_status = 'rascunho' and reviewed_by is null;
update entries set title = 'Melhores configurações de mira no GTA 6', verification_status = 'provavel', direct_answer = 'Os guias recomendam o modo de mira Parcial: ele ajuda a apontar sem travar no inimigo. Como ponto de partida, a Critical Hits sugere sensibilidade de mira 5 (horizontal) e 6 (vertical) com aceleração 5; a Dexerto sugere 5 e 5, aceleração 4 e zona morta 2 nos dois analógicos. São gostos pessoais: ajuste aos poucos até ficar do teu jeito.', sources = '[{"nome": "Critical Hits: melhores configurações para PS5 e Xbox", "url": "https://criticalhits.com.br/dicas/gta-6-melhores-configuracoes-para-ps5-e-xbox-series-xs", "tipo": "imprensa", "data": "2026-11-27", "nota": "Lido na íntegra em 27/11/2026."}, {"nome": "Dexerto: melhores configurações de controle", "url": "https://www.dexerto.com/wikis/gta-6/best-controller-settings/", "tipo": "imprensa", "data": "2026-11-27", "nota": "Lido na íntegra em 27/11/2026."}]'::jsonb where id = 'gta6-dica-mira' and workflow_status = 'rascunho' and reviewed_by is null;
update entries set title = 'Como fazer um assalto sem dar errado no GTA 6', verification_status = 'provavel', direct_answer = 'Comece pelos mercadinhos: aponte a arma para o caixa e ameace para ele abrir a registradora. Rende pouco, mas é o assalto mais simples do começo. Joalherias e casas de penhores pagam mais e têm mais segurança, então faça o reconhecimento antes. Bancos só depois que uma missão te der o bloqueador de tinta; lá, o maior risco é alguém disparar o alarme.', sources = '[{"nome": "VGC: como ganhar dinheiro", "url": "https://www.videogameschronicle.com/guide/how-to-make-money-in-gta-6/", "tipo": "imprensa", "data": "2026-11-27", "nota": "Lido na íntegra em 27/11/2026."}, {"nome": "PC Gamer: os jeitos mais rápidos de ganhar dinheiro", "url": "https://www.pcgamer.com/games/grand-theft-auto/gta-6-how-to-make-money/", "tipo": "imprensa", "data": "2026-11-27", "nota": "Lido na íntegra em 27/11/2026."}]'::jsonb where id = 'gta6-dica-assaltos' and workflow_status = 'rascunho' and reviewed_by is null;
update entries set title = 'Como ganhar dinheiro rápido no começo do GTA 6', verification_status = 'provavel', direct_answer = 'No começo, assaltar mercadinho é rápido mas rende pouco; as missões principais e secundárias pagam bem melhor. A partir do Capítulo 2 dá para vender carros sem rastreador para o Moses, de US$ 1.000 a US$ 5.000 cada, segundo a VGC. E leve a grana ao banco: o dinheiro do bolso pode ser perdido se você for preso ou morrer.', sources = '[{"nome": "VGC: como ganhar dinheiro", "url": "https://www.videogameschronicle.com/guide/how-to-make-money-in-gta-6/", "tipo": "imprensa", "data": "2026-11-27", "nota": "Lido na íntegra em 27/11/2026."}, {"nome": "PC Gamer: os jeitos mais rápidos de ganhar dinheiro", "url": "https://www.pcgamer.com/games/grand-theft-auto/gta-6-how-to-make-money/", "tipo": "imprensa", "data": "2026-11-27", "nota": "Lido na íntegra em 27/11/2026."}]'::jsonb where id = 'gta6-dica-dinheiro' and workflow_status = 'rascunho' and reviewed_by is null;
update entries set title = 'Como despistar a polícia no GTA 6', verification_status = 'provavel', direct_answer = 'O nível de procurado vai até 6 estrelas. Para fugir, entre em becos e ruas laterais para quebrar a linha de visão e saia da área de busca sem ser visto: as estrelas piscam e somem. Mas a polícia continua procurando na área quente marcada no mapa. Se for voltar lá, troque de roupa numa loja e de carro, ou pinte o seu na oficina. Se a polícia procura um casal, separe Jason e Lucia.', sources = '[{"nome": "GTABase: procurado e área quente", "url": "https://www.gtabase.com/articles/gta-6/gta-6-wanted-level-explained-police-system-guide", "tipo": "imprensa", "data": "2026-11-27", "nota": "Lido na íntegra em 27/11/2026."}, {"nome": "Dexerto: como despistar a polícia", "url": "https://www.dexerto.com/wikis/gta-6/how-to-lose-the-police/", "tipo": "imprensa", "data": "2026-11-27", "nota": "Lido na íntegra em 27/11/2026."}]'::jsonb where id = 'gta6-dica-direcao' and workflow_status = 'rascunho' and reviewed_by is null;
update entries set title = 'Combate no GTA 6: o básico', verification_status = 'nao_verificado', direct_answer = 'No corpo a corpo, o contra-ataque e a esquiva funcionam logo antes do golpe do inimigo chegar. Em cobertura, dá para contornar a quina sem se expor. E o menu de equipamento reúne armas, itens, acessórios e colete: deixe tudo pronto antes do tiroteio.', sources = '[{"nome": "GTABase: guia completo de controles", "url": "https://www.gtabase.com/articles/gta-6/gta-6-controls-guide-ps5-xbox-button-layout", "tipo": "imprensa", "data": "2026-11-27", "nota": "Lido na íntegra em 27/11/2026."}]'::jsonb where id = 'gta6-dica-combate' and workflow_status = 'rascunho' and reviewed_by is null;
`,
  },
  {
    // O Montinho mandou publicar as 6 dicas do Treino de Leonida (27/11/2026, depois de aprovar os vídeos no painel).
    id: "018_treino_publicar_dicas",
    sql: `
update entries set workflow_status = 'publicado', reviewed_by = 'Montinho', published_at = now(), updated_at = now()
  where category_id = 'gta6-dicas' and tags @> '["treino-de-leonida"]'::jsonb and workflow_status = 'rascunho';
insert into entry_changes (entry_id, kind, note)
  select id, 'criacao', 'Dica do Treino de Leonida publicada, com fontes lidas e vídeos aprovados.' from entries e
  where category_id = 'gta6-dicas' and tags @> '["treino-de-leonida"]'::jsonb and workflow_status = 'publicado'
    and not exists (select 1 from entry_changes c where c.entry_id = e.id);
`,
  },
  {
    // Duas fichas novas pedidas pelo Montinho em 28/11/2026 (bonés do Mario e Growler rosa da Vanessa), no conteúdo-semente
    // (content/seed/radar-entries.json). Sem mudança de tabela: só faz o seed rodar de novo.
    id: "019_fichas_do_radar_28_11",
    sql: `select 1;`,
  },
  {
    // Teste grátis com prazo (ideia vinda da análise do Clube GTA 6, 28/11/2026): o código vale X horas a partir do primeiro uso.
    id: "020_teste_gratis",
    sql: `
alter table licenses add column if not exists trial_hours int;
alter table licenses add column if not exists expires_at timestamptz;
`,
  },
  {
    // Retrato do guia do app de 28/11/2026 (130 fichas): 5 fichas novas e 49 revisadas. Sem mudança de tabela:
    // faz o seed rodar, que agora também atualiza as fichas vindas do app (os campos do site ficam como estão).
    id: "021_retrato_do_app_28_11",
    sql: `select 1;`,
  },
  {
    // Bloco 1 de artigos do Guia do jogador (03/12/2026): plataformas, Xbox Series S e PS5. Só faz o seed rodar.
    id: "022_guia_bloco_1",
    sql: `select 1;`,
  },
  {
    // Bloco 2 de artigos do Guia do jogador (03/12/2026): PC, trailers e mapa. Só faz o seed rodar.
    id: "023_guia_bloco_2",
    sql: `select 1;`,
  },
  {
    // Bloco 1 de fichas novas (03/12/2026): caixa eletrônico no guincho, joalheria Donovan Banks e carta Vanessa dourada.
    // Entram em revisão (não aparecem no site) até o Montinho aprovar.
    id: "024_fichas_bloco_1",
    sql: `select 1;`,
  },
  {
    // O Montinho aprovou o bloco 1 de fichas (03/12/2026): saem da revisão e vão ao ar.
    id: "025_publica_fichas_bloco_1",
    sql: `
update entries set workflow_status = 'publicado', reviewed_by = 'Montinho', published_at = now(), updated_at = now()
  where id in ('gta6-caixa-no-guincho', 'gta6-donovan-banks', 'gta6-carta-vanessa-dourada') and workflow_status = 'revisao';
insert into entry_changes (entry_id, kind, note)
  select e.id, 'criacao', 'Ficha criada a partir de pistas conferidas em fontes independentes.' from entries e
  where e.id in ('gta6-caixa-no-guincho', 'gta6-donovan-banks', 'gta6-carta-vanessa-dourada')
    and not exists (select 1 from entry_changes c where c.entry_id = e.id);
`,
  },
  {
    // Bloco 2 de fichas (03/12/2026): Covgari, trabalhos do Yasmani e coleção do Jack of Hearts, em revisão até o Montinho aprovar.
    // E a carta Vanessa dourada passa a Confirmado (três fontes põem a carta no cofre dos fundos).
    id: "026_fichas_bloco_2",
    sql: `
update entries set verification_status = 'confirmado', landmark = 'Dentro do cofre da sala dos fundos da loja.', direct_answer = 'A carta dourada da Vanessa, da coleção das dançarinas do Jack of Hearts, fica dentro do cofre da sala dos fundos da loja de bebidas Uncle Jack''s Liquor, em Bayside (Vice City). Recompensa: carta colecionável.', steps = '["Vá até a Uncle Jack''s Liquor, em Bayside.", "Entre na sala dos fundos e abra o cofre.", "Pegue a carta Vanessa dourada."]'::jsonb, body_md = '## Bom saber

- A coleção Jack of Hearts tem 36 cartas (12 dançarinas em 3 versões cada). A Vanessa prateada fica em outro lugar: Juliet Terrace Apartments, em South Salton.
- O código do cofre que circula aparece num único comentário de leitor, então não está confirmado.
- Veja a [coleção completa do Jack of Hearts](/gta-6/armas-e-itens/cartas-jack-of-hearts/).', sources = '[{"nome": "KeenGamer: todas as cartas colecionáveis", "url": "https://www.keengamer.com/articles/guides/all-collectible-cards-in-gta-6-locations-sets-prices-and-rewards/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "The Click: cartas do Jack of Hearts", "url": "https://www.theclick.gg/?p=126419", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GTABoss: cartas colecionáveis", "url": "https://www.gtaboss.gg/gta-6/collectibles/collectible-cards", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "LibertyCity: caixa com carta na loja", "url": "https://libertycity.net/map/gta6/3653-lockbox-may-hold-a-card.html", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GTABoss: Uncle Jack''s Liquor, Bayside", "url": "https://www.gtaboss.gg/gta-6/map/liquor-stores-uncle-jack-s-liquor-bayside", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GTA 6 - All 36 Jack of Hearts Dancers Card Locations", "url": "https://www.youtube.com/watch?v=LTbw8B0DQHA", "tipo": "video", "data": null, "nota": "Em inglês"}]'::jsonb, updated_at = now() where id = 'gta6-carta-vanessa-dourada';
`,
  },
  {
    // O Montinho aprovou o bloco 2 de fichas (03/12/2026): saem da revisão e vão ao ar.
    id: "027_publica_fichas_bloco_2",
    sql: `
update entries set workflow_status = 'publicado', reviewed_by = 'Montinho', published_at = now(), updated_at = now()
  where id in ('gta6-covgari', 'gta6-yasmani-joias', 'gta6-cartas-jack-of-hearts') and workflow_status = 'revisao';
insert into entry_changes (entry_id, kind, note)
  select e.id, 'criacao', 'Ficha criada a partir de fontes independentes.' from entries e
  where e.id in ('gta6-covgari', 'gta6-yasmani-joias', 'gta6-cartas-jack-of-hearts')
    and not exists (select 1 from entry_changes c where c.entry_id = e.id);
`,
  },
  {
    // Bloco 3 de fichas (03/12/2026), em revisão: Richardson, Casa de Empeño, Blanc & Giroux e Roval.
    // E a Covgari passa para o Decor District (Vice-Dale): duas fontes lidas, nenhuma cita Belville.
    id: "028_fichas_bloco_3",
    sql: `
update entries set direct_answer = 'Joalheria pequena e de alto padrão no Decor District, em Vice-Dale: é a mais ao norte do grupo, em frente ao Leaf Links, ao lado das joalherias Blanc & Giroux e Roval. É um roubo livre, liberado depois dos trabalhos de joalheria do Yasmani, no Capítulo 3. Segurança média. Recompensa: de US$ 14 mil a 25 mil em joias.', location_text = 'Decor District, Vice-Dale: a mais ao norte do grupo de joalherias, em frente ao Leaf Links', body_md = '## Bom saber

- O passo a passo acima é a regra geral das joalherias; porta dos fundos, posição do alarme e código do cofre da Covgari ainda não foram confirmados.
- Veja as vizinhas [Blanc & Giroux e Roval](/gta-6/dinheiro/joalherias-blanc-giroux-e-roval/).
- O teto do valor também diverge: a maioria fala em US$ 25 mil, um guia diz US$ 35 mil.
- Não é a Donovan Banks: o reel que circulou com "US$ 14 a 25 mil" mostrava a loja errada.

## Risco

Médio: segurança média e polícia se o alarme tocar.', sources = '[{"nome": "GTABase: mapa de roubos de joalheria", "url": "https://www.gtabase.com/gta-6/map/?feature=smash-n-grab", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GAMES.GG: guia das joalherias", "url": "https://games.gg/grand-theft-auto-vi/guides/grand-theft-auto-6-jewelry-stores-guide-locations-codes/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "MeowDB: roubos de GTA 6", "url": "https://meowdb.com/gta6/robberies", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "MetaForge: guia de roubos", "url": "https://metaforge.app/gta-6/gta-6-robberies-heists-guide", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GTA 6: Covgari Jewelry Robbery Safe Location & Loot", "url": "https://www.youtube.com/watch?v=InzO8DdeUf4", "tipo": "video", "data": null, "nota": "Em inglês"}, {"nome": "KeenGamer: as 20 joalherias", "url": "https://www.keengamer.com/articles/guides/all-20-jewelry-store-locations-in-gta-6/", "tipo": "imprensa", "data": null, "nota": null}]'::jsonb, seo_description = 'Covgari, no Decor District: roubo livre depois do Yasmani, segurança média e de US$ 14 mil a 25 mil em joias. Passo a passo para não disparar o alarme.', updated_at = now() where id = 'gta6-covgari';
`,
  },
  {
    // O dono aprovou em 03/12/2026: publica o bloco 3 e a Capri Cops, e liga os vídeos que ele mandou por link.
    id: "029_publica_bloco_3_e_videos_de_link",
    sql: `
update entries set workflow_status = 'publicado', reviewed_by = 'Montinho', published_at = now() - interval '1 minute', updated_at = now()
  where id in ('gta6-richardson', 'gta6-casa-de-empeno', 'gta6-joalherias-decor', 'gta6-policiais-de-capri') and workflow_status = 'revisao';
-- Banco novo: as fichas ainda não existem aqui (o seed vem depois e traz os vídeos); só liga o que já existe.
insert into tip_videos (entry_id, platform, video_id, url, title, creator_name, creator_url, theme, note, status, sort, approved_at)
  select v.*, 'aprovado', 0, now() from (values
  ('gta6-policiais-de-capri', 'instagram', 'DgSJtjMpGNt', 'https://www.instagram.com/reel/DgSJtjMpGNt/', 'A missão secreta da milícia no GTA 6', 'LukZ (@lukazegames)', 'https://www.instagram.com/lukazegames/', 'combate', 'Link do dono em 03/12/2026. Assistido inteiro. O foco permanente e a roupa que o reel cita não têm fonte: a ficha diz isso.'),
  ('gta6-cascara', 'youtube', 'VpXhWJdGRjY', 'https://www.youtube.com/watch?v=VpXhWJdGRjY', 'GTA 6 Solo Stealth Raid – Abandoned Motel (La Cascara Motel)', 'Golden Wombat', 'https://www.youtube.com/@GoldenWombat', 'assaltos', 'Link do dono em 03/12/2026. Assistido inteiro: invasão furtiva e fuga de barco. Na venda, narcóticos deram US$ 20.780 (uma partida só, não é fonte).')
  ) as v(entry_id, platform, video_id, url, title, creator_name, creator_url, theme, note)
  where exists (select 1 from entries e where e.id = v.entry_id)
  on conflict (platform, video_id) do update set entry_id = excluded.entry_id, status = 'aprovado', approved_at = coalesce(tip_videos.approved_at, now());
`,
  },
  {
    // 03/12/2026: o dono passou a mandar reels do Facebook. Publica a ficha dos contêineres de Millport com o reel.
    id: "030_videos_do_facebook_e_conteineres",
    sql: `
alter table tip_videos drop constraint if exists tip_videos_platform_check;
alter table tip_videos add constraint tip_videos_platform_check check (platform in ('youtube','tiktok','instagram','facebook'));
update entries set workflow_status = 'publicado', reviewed_by = 'Montinho', published_at = now() - interval '1 minute', updated_at = now()
  where id = 'gta6-conteineres-millport' and workflow_status = 'revisao';
insert into tip_videos (entry_id, platform, video_id, url, title, creator_name, creator_url, theme, note, status, sort, approved_at)
  select 'gta6-conteineres-millport', 'facebook', '2167739943919390', 'https://www.facebook.com/reel/2167739943919390/', '4 containers secretos no GTA 6',
    'Rosk (@renatorosk)', null, 'combate', 'Link do dono em 03/12/2026. Assistido inteiro. Dos quatro contêineres, só dois têm fonte.', 'aprovado', 0, now()
  where exists (select 1 from entries where id = 'gta6-conteineres-millport')
  on conflict (platform, video_id) do update set entry_id = excluded.entry_id, status = 'aprovado', approved_at = coalesce(tip_videos.approved_at, now());
`,
  },
  {
    // 03/12/2026: fichas nascidas no site ganham a região do mapa, pela mesma regra das fichas do app
    // (Downtown, Bayside e Peacock Bay = Vice City; Ocean/Vice Beach = Vice Beach; Millport = Mount Kalaga e Lummox).
    // Decor District, Yasmani, cartas e caixas eletrônicos ficam sem região: lugar sem referência ou espalhado pelo mapa.
    id: "031_regiao_das_fichas_do_site",
    sql: `
update entries set region_id = 'gta6-capri', updated_at = now() where id = 'gta6-policiais-de-capri' and region_id is null;
update entries set region_id = 'gta6-mount-kalaga-e-lummox', updated_at = now() where id = 'gta6-conteineres-millport' and region_id is null;
update entries set region_id = 'gta6-vice-city', updated_at = now() where id = 'gta6-richardson' and region_id is null;
update entries set region_id = 'gta6-vice-city', updated_at = now() where id = 'gta6-carta-vanessa-dourada' and region_id is null;
update entries set region_id = 'gta6-vice-city', updated_at = now() where id = 'gta6-donovan-banks' and region_id is null;
update entries set region_id = 'gta6-vice-beach', updated_at = now() where id = 'gta6-casa-de-empeno' and region_id is null;
`,
  },
  {
    // 03/12/2026: um segundo reel (Max Vianna) mostra os mesmos contêineres de Millport com mais detalhe:
    // helicóptero, caminhão e veículo de carga para chegar; dinheiro, relógio e lança-granadas. Atualiza a ficha e liga o vídeo.
    id: "032_conteineres_millport_segundo_reel",
    sql: `
update entries set title = 'Contêineres de Millport: fuzil Copperheads W-14, Bullion Gauntlet, dinheiro e relógio', direct_answer = 'No porto de Millport, a nordeste da cidade, contêineres trancados guardam itens raros: o fuzil Copperheads W-14, o carro Bullion Gauntlet (um ''69 inspirado no Dodge Challenger), dinheiro, um relógio de luxo e um lança-granadas. Cada um pede um jeito de chegar: helicóptero, caminhão ou o veículo de carga do porto. Para abrir, você precisa da ferramenta de corte, que vem na missão Meet the Heders, no Capítulo 3.', steps = '["Avance até a missão Meet the Heders, no Capítulo 3: é nela que você ganha a ferramenta de corte de contêiner.", "Pegue um helicóptero (tem um no heliponto do Lake Tallaloko, logo ao norte) e voe até o porto de Millport.", "Contêiner do alto: pouse o helicóptero em cima da pilha, abra e pegue o dinheiro e o relógio.", "Contêiner do fuzil: estacione um caminhão do porto encostado na pilha, suba por ele e abra o contêiner amarelo de artigos esportivos: dentro está o Copperheads W-14.", "Contêiner do carro: use o veículo de carga amarelo do porto para tirar o que bloqueia a porta, abra e saia com o Bullion Gauntlet.", "No outro lado do porto, um quarto contêiner guarda um lança-granadas.", "Os trabalhadores chamam a segurança se virem você: seja rápido."]'::jsonb, reward = 'Fuzil Copperheads W-14, carro Bullion Gauntlet, dinheiro (até uns US$ 10 mil), relógio de luxo e lança-granadas', body_md = '## O que tem dentro

| Contêiner | Como chegar | O que tem |
|---|---|---|
| No alto da pilha | Pousando o helicóptero em cima | Dinheiro (até uns US$ 10 mil, em maços de US$ 2 mil) e um relógio de luxo |
| Amarelo, de artigos esportivos | Subindo por um caminhão encostado | Fuzil Copperheads W-14 |
| Bloqueado | Tirando o bloqueio com o veículo de carga amarelo | Carro Bullion Gauntlet |
| Do outro lado do porto | A pé | Lança-granadas |

- **Copperheads W-14:** fuzil tático da Wortham, variante única do W-14, com silenciador e pente de 20 tiros. Não aceita modificação.
- **Bullion Gauntlet:** muscle car Bravado de 1969, versão do Gauntlet Custom ''69 inspirada no Dodge Challenger, com faixas douradas e neon amarelo embaixo. Faz parte do conjunto de carros "Ripped & Shredded".

## Não é o carro do Dom

O Bullion Gauntlet usa a mesma carroceria do [Charger do Dom](/gta-6/veiculos/gauntlet-dom/), mas é outro carro: o do Dom é o DriveShaft Gauntlet, enferrujado, atrás da casa de Sid Thompson em Grayson.

## Grau de certeza

- O fuzil, o carro, o porto de Millport e a ferramenta de corte estão em guias escritos.
- O jeito de chegar em cada contêiner (helicóptero, caminhão, veículo de carga), o dinheiro e o relógio aparecem em vídeos de dois criadores diferentes, mas ainda não em guias escritos.
- O lança-granadas aparece em um vídeo só, sem o nome da arma.
- O nome do relógio ainda não tem fonte: um vídeo fala em Novak Laurent Haute Grandeur.
- A carta do Tusi Taufua, citada num vídeo, não tem fonte que a ponha num contêiner.

## Veja também

- [Lake Tallaloko: helicóptero, estufa e faca](/gta-6/veiculos/tallaloko/)', sources = '[{"nome": "GTABase: Copperheads W-14", "url": "https://www.gtabase.com/gta-6/weapons/copperheads-w-14", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "Critical Hits: como encontrar a Copperheads W-14", "url": "https://criticalhits.com.br/dicas/grand-theft-auto-vi-como-encontrar-a-wortham-copperheads-w-14/", "tipo": "imprensa", "data": null, "nota": "Mesmo roteiro do GTABase"}, {"nome": "GTABase: Bullion Gauntlet", "url": "https://www.gtabase.com/gta-6/vehicles/bullion-gauntlet", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "All Things How: o carro do Dom e os outros Gauntlet ''69", "url": "https://allthings.how/?p=370763", "tipo": "imprensa", "data": null, "nota": "Traz a descrição do jogo: \\"descoberto num contêiner de carga em Millport\\""}, {"nome": "VGC: ferramenta de corte", "url": "https://www.videogameschronicle.com/guide/gta-6-cut-off-tool/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "Insider Gaming: ferramenta de corte e contêineres", "url": "https://insider-gaming.com/where-to-find-gta-6-cut-off-tool-containers/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "Rosk: 4 containers secretos no GTA 6", "url": "https://www.facebook.com/reel/2167739943919390/", "tipo": "video", "data": null, "nota": "Reel no Facebook, em português"}, {"nome": "Max Vianna: 4 contêineres secretos no GTA 6", "url": "https://www.facebook.com/reel/1186104250586594/", "tipo": "video", "data": null, "nota": "Reel no Facebook, em português"}]'::jsonb, tags = '["armas", "carros", "contêiner", "dinheiro", "ferramenta de corte", "helicóptero", "lummox", "millport", "relógio"]'::jsonb, seo_title = 'Contêineres secretos de Millport em GTA 6: fuzil, carro e dinheiro', seo_description = 'Os contêineres do porto de Millport em GTA 6: Copperheads W-14, Bullion Gauntlet, dinheiro, relógio e lança-granadas. Como chegar em cada um e abrir.', common_mistakes = '["Ir antes do Capítulo 3: sem a ferramenta de corte o contêiner não abre.", "Tentar subir a pé no contêiner do alto: o jeito é pousar o helicóptero em cima.", "Confundir o Bullion Gauntlet com o carro do Dom, que fica em Grayson."]'::jsonb, updated_at = now() where id = 'gta6-conteineres-millport';
insert into tip_videos (entry_id, platform, video_id, url, title, creator_name, creator_url, theme, note, status, sort, approved_at)
  select 'gta6-conteineres-millport', 'facebook', '1186104250586594', 'https://www.facebook.com/reel/1186104250586594/', 'Você já encontrou esses 4 contêineres secretos no GTA 6?',
    'Max Vianna', null, 'combate', 'Link do dono em 03/12/2026. Assistido inteiro.', 'aprovado', 1, now()
  where exists (select 1 from entries where id = 'gta6-conteineres-millport')
  on conflict (platform, video_id) do update set entry_id = excluded.entry_id, status = 'aprovado', approved_at = coalesce(tip_videos.approved_at, now());
`,
  },
  {
    // 03/12/2026: três reels do Facebook mandados pelo dono eram de fichas que já existem (Carrier, mansão de Watson Bay, Sunrise Motel).
    // Só liga os vídeos; o que eles trazem de novo foi como recado para a rotina do app, que é a fonte dessas fichas.
    id: "033_videos_de_fichas_do_app",
    sql: `
insert into tip_videos (entry_id, platform, video_id, url, title, creator_name, theme, note, status, sort, approved_at)
  select v.*, 'aprovado', 0, now() from (values
    ('gta6-carrier', 'facebook', '1505256434889847', 'https://www.facebook.com/reel/1505256434889847/', 'Best loot spot early in GTA 6', 'Nahvigate', 'assaltos', 'Link do dono em 03/12/2026. Assistido inteiro: armazém com vários fuzis, lança-mísseis, cofre de US$ 20 mil e a picape que arranca caixa eletrônico.'),
    ('gta6-watson-mansao', 'facebook', '1514661524126199', 'https://www.facebook.com/reel/1514661524126199/', 'Do NOT miss this hidden safehouse in Watson Bay', 'Whel Gaming', 'assaltos', 'Link do dono em 03/12/2026. Assistido inteiro: fuzil VF-G1, relógio, cofre e a picape Black Moth Kamacho na garagem.'),
    ('gta6-sunrise-motel', 'facebook', '1828548721412834', 'https://www.facebook.com/reel/1828548721412834/', 'Cómo conseguir el fusil de asalto M4 legendario en GTA 6', 'Kitos', 'combate', 'Link do dono em 03/12/2026. Em espanhol. Assistido inteiro: depósito atrás de porta de enrolar perto do Sunrise Motel, em Tequesta.')
  ) as v(entry_id, platform, video_id, url, title, creator_name, theme, note)
  where exists (select 1 from entries e where e.id = v.entry_id)
  on conflict (platform, video_id) do update set entry_id = excluded.entry_id, status = 'aprovado', approved_at = coalesce(tip_videos.approved_at, now());
`,
  },
  {
    id: "034_relogios_e_reel_do_tingo",
    sql: `
update entries set workflow_status = 'publicado'
  where id in ('gta6-relogio-argonaut-catalan', 'gta6-relogio-ambassador-vespucci', 'gta6-relogio-kaleidoscope-casanova', 'gta6-relogio-ark-royal-vespucci');
insert into tip_videos (entry_id, platform, video_id, url, title, creator_name, theme, note, status, sort, approved_at)
  select v.*, 'aprovado', 0, now() from (values
    ('gta6-yasmani-joias', 'facebook', '1631870154829143', 'https://www.facebook.com/reel/1631870154829143/', 'Mecânica de assalto do jeito certo no GTA', 'É o Tingo', 'assaltos', 'Link do dono em 03/12/2026. Assistido inteiro: joalheria do Yasmani com silenciador, código do cofre, segurança desligada e gravações destruídas.')
  ) as v(entry_id, platform, video_id, url, title, creator_name, theme, note)
  where exists (select 1 from entries e where e.id = v.entry_id)
  on conflict (platform, video_id) do update set entry_id = excluded.entry_id, status = 'aprovado', approved_at = coalesce(tip_videos.approved_at, now());
`,
  },
  {
    // Retrato novo do app (151 fichas). As cinco que o site já tinha com ficha própria não viram página nova:
    // a ficha do site ganha o app_ref. O Flusher mudou de categoria no app, então a URL antiga redireciona.
    id: "035_retrato_do_app_sem_duplicar",
    sql: `
update entries set app_ref = v.app from (values
  ('gta6-growler-vanessa', 'growler-vanessa'), ('gta6-bones-mario', 'bones-mario'), ('gta6-carta-vanessa-dourada', 'carta-vanessa'),
  ('gta6-caixa-no-guincho', 'atm-guincho'), ('gta6-cartas-jack-of-hearts', 'cartas-jack-of-hearts')
) as v(id, app) where entries.id = v.id;
insert into redirects (from_path, to_path, code) values ('/gta-6/lugares-secretos/flusher/', '/gta-6/veiculos/flusher/', 301)
  on conflict (from_path) do update set to_path = excluded.to_path;
`,
  },
  {
    // Vídeos do lote de 03/12/2026 ligados a fichas que já existiam (os vídeos entram pelo seed).
    // Textos de ficha que já está no banco não mudam pelo seed: atualiza aqui.
    id: "036_videos_do_lote_e_truques_do_parceiro",
    sql: `
update entries set body_md = $c$Carro roubado some em três situações: se você abandonar, se ele for destruído ou se você sair do jogo sem cuidar dele. A única forma de virar dono é o registro.

## Onde registrar

| Quando | Quem registra | O que aceita |
|---|---|---|
| Capítulo 2 | Moses, em Port Gellhorn | Veículos sem rastreador |
| Capítulo 3 | Qualquer Pay 'N' Spray | Carros sem rastreador avançado |
| Depois de conhecer Randy | Randy, em Vice City | Até os carros de luxo com rastreador |

A taxa depende do valor do carro e vai de alguns milhares a dezenas de milhares de dólares, segundo a Polygon. Não temos tabela de valores verificada. Como exemplo, o Detonated cita um carro registrado por 14 mil no Moses.

## E a garagem?

A garagem é um cofre, não um cartório. Estacionar lá guarda o carro, mas não muda o dono. Se estiver sem dinheiro, deixe o carro na garagem e só tire quando puder pagar o registro.

## Antes de roubar

Segundo o Voxel, o app WAiNK escaneia o carro e mostra se ele tem alarme e rastreador. Carro com ícone vermelho de GPS pode ser rastreado pela polícia quando você reduz a velocidade ou para.

## Dois truques com o parceiro

Dois vídeos de criadores diferentes mostram o mesmo comando: com o parceiro por perto, **segure o direcional para a direita** e escolha o que ele deve fazer.

- **Levar dois carros de uma vez.** Entre com Jason e Lucia no primeiro carro, segure o direcional e mande o parceiro esperar. Saia, segure de novo e escolha "você dirige": ele passa para o banco do motorista. Entre no segundo carro, segure de novo e escolha "me siga". O parceiro vem atrás com o primeiro carro.
- **Entregar ao Randy sem bater o carro.** Com o carro roubado e o parceiro dentro, mande ele esperar. Marque a oficina do Randy no mapa, chame um táxi pelo celular e use a viagem rápida. Na porta da oficina, mande o parceiro dirigir até lá: segundo o vídeo, o carro chega inteiro e sem o rastreador chamar a polícia. O clonador de chave, que o Randy libera no Capítulo 3, ajuda a levar carros trancados.

Os dois truques estão nos vídeos desta página. Nenhuma fonte escrita os confirma ainda.

## De onde vem a referência

As lojas Pay 'N' Spray são velhas conhecidas da série. Antes serviam para despistar a polícia com uma pintura nova.$c$, updated_at = now() where id = 'gta6-0017';
update entries set body_md = $c$## Bom saber

- Uma imagem que circula põe este relógio no noroeste de **Vespucci Island**. As fontes dizem **Casanova Island**.
- As fontes divergem sobre o móvel: mesinha de cabeceira ou mesa ao lado de uma poltrona vermelha. Os dois estão no quarto de cima.
- Dá para pegar desde o começo do jogo.
- Um vídeo mostra a casa sem guarda e sem alarme, e uma carta colecionável com um pacote no primeiro quarto à direita de quem sobe a escada.

## A coleção

O jogo tem cerca de 34 relógios de luxo (as contagens variam de 30 a 36). Cada um que você equipa entra em Progresso > Estilos descobertos. Veja todos com o filtro **Relógios** nas listas do site.$c$, updated_at = now() where id = 'gta6-relogio-kaleidoscope-casanova';
insert into entry_changes (entry_id, changed_at, kind, note)
  select 'gta6-0017', now(), 'atualizacao', 'Novos truques com o parceiro: levar dois carros de uma vez e entregar ao Randy sem bater o carro, vistos em dois vídeos.'
  where exists (select 1 from entries where id = 'gta6-0017');
`,
  },
  {
    // Ficha nova dos finais (radar-entries.json): sem mudança de tabela, só faz o seed rodar de novo.
    id: "037_ficha_dos_finais",
    sql: `
update entries set steps = $s$["Vá ao norte de Vespucci Island.", "Entre na casa grande à beira d'água.", "Procure o relógio no quarto do andar de cima. As fontes divergem sobre o móvel: mesa à direita ou mesinha de cabeceira.", "Aproveite: a casa também tem uma carta colecionável e uma revista."]$s$::jsonb, updated_at = now() where id = 'gta6-relogio-ambassador-vespucci';
`,
  },
  {
    // Retrato do app de 04/12 (165 fichas): seis fichas novas entram pelo seed; as oito que o site já tinha
    // com ficha própria ganham o app_ref, sem página nova.
    id: "038_retrato_do_app_0412",
    sql: `
update entries set app_ref = v.app from (values
  ('gta6-relogio-argonaut-catalan', 'relogio-argonaut'),
  ('gta6-relogio-ambassador-vespucci', 'relogio-ambassador-vespucci'),
  ('gta6-relogio-kaleidoscope-casanova', 'relogio-kaleidoscope'),
  ('gta6-relogio-ark-royal-vespucci', 'relogio-ark-royal-vespucci'),
  ('gta6-policiais-de-capri', 'capri-cops'),
  ('gta6-covgari', 'covgari'),
  ('gta6-yasmani-joias', 'yasmani-joias'),
  ('gta6-conteineres-millport', 'conteineres-millport')
) as v(id, app) where entries.id = v.id;
`,
  },
  {
    // Dois reels do Instagram de 04/12 (entram pelo seed) e o caminho do Argonaut visto em vídeo.
    id: "039_reels_argonaut_e_thrax",
    sql: `
update entries set body_md = $c$## Bom saber

- Uma imagem que circula chama este relógio de "Nautilus cravejado". No jogo o nome é Novak Laurent Argonaut.
- Há outros Argonaut no mapa, como o do Kamar Devon Community Center e o do cofre da Augie's Accounting Solutions.
- Um vídeo mostra o caminho: pular o portão, passar pelo guarda, subir no telhado da garagem e descer na varanda dos fundos, onde está o relógio. A tela do jogo mostra o relógio cravejado valendo cerca de US$ 1,15 milhão.
- O vídeo diz que a garagem da mesma casa tem três carros caros. Nenhuma fonte escrita confirma quais.

## A coleção

O jogo tem cerca de 34 relógios de luxo (as contagens variam de 30 a 36). Cada um que você equipa entra em Progresso > Estilos descobertos. Veja todos com o filtro **Relógios** nas listas do site.

## Risco

Médio: tem guarda na casa.$c$, updated_at = now() where id = 'gta6-relogio-argonaut-catalan';
`,
  },
  {
    // Terceiro reel do Argonaut (Rota Gamer, 04/12) entra pelo seed; o texto ganha o cofre de código sorteado.
    id: "040_argonaut_cofre_e_reel",
    sql: `
update entries set body_md = $c$## Bom saber

- Uma imagem que circula chama este relógio de "Nautilus cravejado". No jogo o nome é Novak Laurent Argonaut.
- Há outros Argonaut no mapa, como o do Kamar Devon Community Center e o do cofre da Augie's Accounting Solutions.
- Um vídeo mostra o caminho: pular o portão, passar pelo guarda, subir no telhado da garagem e descer na varanda dos fundos, onde está o relógio. A tela do jogo mostra o relógio cravejado valendo cerca de US$ 1,15 milhão.
- O vídeo diz que a garagem da mesma casa tem três carros caros. Nenhuma fonte escrita confirma quais.
- Outro vídeo mostra a mesma casa, mas chama a ilha de Corsair Key. O portão preto e dourado, o guarda, o telhado da garagem e o relógio na sacada são os desta casa.

## O cofre da casa

Uma fonte (repetida por outro site) fala de um cofre no escritório do andar de cima de uma casa vigiada de Catalan Key. **O código muda a cada jogo:** procure o bilhete numa mesa do térreo, perto da entrada. Por isso não publicamos um código fixo. Um dos vídeos mostra o cofre, mas nenhuma fonte escrita diz quanto ele guarda nem confirma que é esta mesma casa.

## A coleção

O jogo tem cerca de 34 relógios de luxo (as contagens variam de 30 a 36). Cada um que você equipa entra em Progresso > Estilos descobertos. Veja todos com o filtro **Relógios** nas listas do site.

## Risco

Médio: tem guarda na casa.$c$, updated_at = now() where id = 'gta6-relogio-argonaut-catalan';
`,
  },
  {
    // Ficha nova do navio Meerwunder (radar-entries.json) e o reel do yPauloC: sem mudança de tabela, só faz o seed rodar de novo.
    id: "041_ficha_navio_meerwunder",
    sql: `select 1;`,
  },
  {
    // Ficha nova do Spiderweb Coquette (radar-entries.json) e o reel do Adriel Maia: só faz o seed rodar de novo.
    id: "042_ficha_spiderweb_coquette",
    sql: `select 1;`,
  },
  {
    // Duas fichas novas do radar de 05/12 (radar-entries.json): Bad Driver e a cobertura do Giorgio. Só faz o seed rodar de novo.
    id: "043_fichas_bad_driver_e_cobertura",
    sql: `select 1;`,
  },
  {
    // Ficha nova da Weed Grow da M7 (radar-entries.json) e o reel do ganbit.games: só faz o seed rodar de novo.
    id: "044_ficha_weed_grow_m7",
    sql: `select 1;`,
  },
  {
    // Retrato do app de 05/12 (168 fichas): as três fichas que o site já tinha (Starlet, Meerwunder e Spiderweb Coquette)
    // ganham o app_ref, sem página nova; o resto entra ou se atualiza pelo seed.
    id: "045_retrato_do_app_0512",
    sql: `
update entries set app_ref = v.app from (values
  ('gta6-starlet-motel-capitulo-2', 'starlet-motel'),
  ('gta6-navio-meerwunder', 'meerwunder'),
  ('gta6-spiderweb-coquette', 'spiderweb-coquette')
) as v(site, app) where entries.id = v.site and entries.app_ref is null;
`,
  },
  {
    // Duas fichas novas do radar de 06/12 (radar-entries.json): Hidden Charges e a coleção Blinged Up. Só faz o seed rodar de novo.
    id: "046_fichas_hidden_charges_e_blinged_up",
    sql: `select 1;`,
  },
  {
    // Buscador de códigos de cofres: cinco fichas do radar ganham a seção "## Códigos", no mesmo formato das fichas do app.
    // O código já estava no texto de cada uma; aqui ele só passa a ficar onde a ferramenta lê.
    id: "047_codigos_nas_fichas_do_radar",
    sql: `update entries set body_md = $c$## Códigos

- **92665**: Teclado da porta da garagem com laço rosa, em La Perle (o código está no laptop antigo da Vanessa)

Os códigos valem o que vale o selo desta ficha: confira o selo antes de atravessar o mapa.

## Bom saber

- O Pfister é a marca do jogo inspirada na Porsche; por isso a galera chama de "Porsche rosa".
- Pode ser perdido: uma fonte diz que some depois do Capítulo 3; outra, que o código para de funcionar no começo do Capítulo 4. Não deixe para depois.
- A senha do laptop aparece em uma fonte só.$c$ where id = 'gta6-growler-vanessa' and body_md not like '## Códigos%';
update entries set body_md = $c$## Códigos

- **0104**: Cofre do colar de ametista, na missão do Yasmani (fora dela a combinação pode mudar)

Os códigos valem o que vale o selo desta ficha: confira o selo antes de atravessar o mapa.

## Bom saber

- O código do cofre citado para a missão do Yasmani é 0104, mas fora da missão a combinação pode mudar: ameace o atendente ou procure a pista no escritório.
- O valor do saque não está confirmado: há uma volta furtiva registrada em vídeo com cerca de US$ 11,5 mil. O número de US$ 14 a 25 mil que circula aparece numa base de dados para outra joalheria, a Covgari.

## Risco

Médio: alarme, câmeras e polícia se der errado.$c$ where id = 'gta6-donovan-banks' and body_md not like '## Códigos%';
update entries set body_md = $c$## Códigos

- **6815**: Cofre do canto nordeste, só na missão do Yasmani (no roubo livre o código muda)

Os códigos valem o que vale o selo desta ficha: confira o selo antes de atravessar o mapa.

## Bom saber

- O código 6815 vale só para a missão dos [trabalhos de joalheria do Yasmani](/gta-6/missoes-secretas/trabalhos-de-joalheria-do-yasmani/). No roubo livre, o código do cofre muda.
- Roubar sem ser visto pode contar para a conquista "Invisible", segundo uma fonte.
- A rua exata da loja ainda não apareceu em nenhuma fonte.

## Risco

Médio: alarme, câmeras e polícia se você for visto.$c$ where id = 'gta6-richardson' and body_md not like '## Códigos%';
update entries set body_md = $c$## Códigos

- **1680**: Cofre do escritório dos fundos, na missão do Yasmani

Os códigos valem o que vale o selo desta ficha: confira o selo antes de atravessar o mapa.

## Bom saber

- É a loja ideal para começar os [trabalhos de joalheria do Yasmani](/gta-6/missoes-secretas/trabalhos-de-joalheria-do-yasmani/): a primeira entrega já te dá a Snap Gun, que abre as portas dos fundos das outras lojas.
- No roubo livre, a regra é quebrar as vitrines e depois esvaziar o cofre; o valor ainda não está confirmado (uma fonte só fala em US$ 4.500 a 12.000).
- O lugar exato ainda precisa ser conferido no mapa do jogo: por isso a ficha está como Não verificado.

## Risco

Médio: só tem a porta da frente.$c$ where id = 'gta6-casa-de-empeno' and body_md not like '## Códigos%';
update entries set body_md = $c$## Códigos

- **092319**: Teclado da garagem da casa da festa (é a data da foto da sala)

Os códigos valem o que vale o selo desta ficha: confira o selo antes de atravessar o mapa.

## O carro

O Spiderweb Coquette é um Invetero Coquette com pintura de teia de aranha. É um veículo de destaque, da série Retro, e conta para a coleção de destaques. Uma fonte dá a venda em US$ 11.200 e o registro em US$ 8.750.

## O código

Uma fonte escrita e o vídeo mostram o mesmo código: **092319**. Nenhuma fonte diz que ele muda de jogo para jogo. Se a porta não abrir, confira a data na foto da sala.

## Bom saber

- O vídeo diz que a casa é amarela e tem um lagarto pintado na parede. As fontes escritas a reconhecem pela caixa de correio em forma de foca e, segundo outra, por uma estátua verde de morsa na frente.
- Também há mercadoria para vender pela casa. O vídeo mostra cerca de US$ 1.377, mas nenhuma fonte escrita confirma o valor.
- Uma fonte chama o bairro de Marbles. É a mesma casa.

## Risco

Nenhum: a casa está vazia.$c$ where id = 'gta6-spiderweb-coquette' and body_md not like '## Códigos%';`,
  },
  {
    // Ficha nova do radar: a loja de penhores Avery Pawn (Port Gellhorn), cujo cofre tem código diferente em cada jogo.
    // Só faz o seed rodar; o seed nunca sobrescreve o que já está no banco.
    id: "048_ficha_avery_pawn",
    sql: `select 1;`,
  },
  {
    // Retrato do app de 07/12 (commit 2649f37 do app): 12 carros dourados novos e 9 fichas corrigidas.
    // Só faz o seed rodar: as novas entram e as que vêm do app se atualizam; nada do site é sobrescrito.
    id: "049_retrato_do_app_0712",
    sql: `select 1;`,
  },
  {
    // Campanhas do dono (cortesias agora, cupons de desconto na etapa 2) e os dados de quem foi liberado à mão.
    id: "050_campanhas_e_pessoas",
    sql: `
create table if not exists campaigns (
  id text primary key,
  name text not null,
  channel text,
  starts_on date,
  ends_on date,
  note text,
  created_at timestamptz not null default now()
);
alter table licenses add column if not exists campaign_id text references campaigns(id) on delete set null;
alter table licenses add column if not exists person_name text;
alter table licenses add column if not exists whatsapp text;
create index if not exists licenses_campaign on licenses (campaign_id);
create index if not exists licenses_email on licenses (lower(email));
`,
  },
  {
    // Cupons de desconto do dono (etapa 2). O pedido guarda o cupom e o preço de tabela; amount_cents já é o valor com desconto.
    id: "051_cupons_de_desconto",
    sql: `
create table if not exists coupons (
  code text primary key,
  campaign_id text references campaigns(id) on delete set null,
  kind text not null check (kind in ('percentual','valor')),
  value int not null check (value > 0),
  starts_on date,
  ends_on date,
  max_uses int check (max_uses is null or max_uses > 0),
  active boolean not null default true,
  note text,
  created_at timestamptz not null default now()
);
alter table orders add column if not exists coupon_code text references coupons(code);
alter table orders add column if not exists list_cents int;
create index if not exists orders_coupon on orders (coupon_code);
`,
  },
  {
    // Retrato do app de 08/12 (commit 480cf14 do app): 8 fichas novas (murais do 1010, iate de Belpoint, três Emerus,
    // Dirty Drifter, Scared Shit, casa pintada de Capri), 15 corrigidas e a versão 1.003.001. Só faz o seed rodar.
    id: "052_retrato_do_app_0812",
    sql: `select 1;`,
  },
  {
    // Retrato extra do app de 08/12 (commit 134ad54 do app): gun-nut e comshot com pino "perto", paramotor com prova nova.
    id: "053_retrato_extra_do_app_0812",
    sql: `select 1;`,
  },
  {
    // Retrato do app de 09/12 (commit 2b0ccaa do app): gentrifier-comet e rita-vidente novas; alien e slator-towing
    // com pino em lugar novo; sete fichas com prova refeita. Só faz o seed rodar.
    id: "054_retrato_do_app_0912",
    sql: `select 1;`,
  },
  {
    // Retrato extra do app de 09/12 (commit 61a5eff do app): gentrifier-comet (sem a linha do Reel), gentrifier-luta,
    // gravekeeper-walton e comet-s2-gellhorn novas; 19 fichas alteradas. Só faz o seed rodar.
    id: "055_retrato_extra_do_app_0912",
    sql: `select 1;`,
  },
  {
    // Artigos do bloco 1 (09/12): os cinco Emerus e as cartomantes de GTA 6. Só faz o seed rodar.
    id: "056_artigos_bloco_1",
    sql: `select 1;`,
  },
  {
    // Vídeo do dono de 10/12 na ficha hyde (caçada de Hyde Island). Só faz o seed rodar.
    id: "057_video_hyde_1012",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha torre-badger: só o seed relê tip-videos.json.
    id: "058_short_proprio_torre_badger",
    sql: `select 1;`,
  },
  {
    // Visitas por link rastreável (UTM), pedido do dono em 10/12/2026. Só a contagem por dia, origem, campanha e página.
    id: "059_visitas_por_link",
    sql: `
create table if not exists link_visits (
  dia date not null,
  source text not null,
  medium text not null default '',
  campaign text not null default '',
  landing text not null default '',
  visitas int not null default 0,
  primary key (dia, source, medium, campaign, landing)
);
create index if not exists link_visits_campaign on link_visits (campaign, dia);
`,
  },
  {
    // Retrato do app de 10/12 (041cefa): 9 fichas alteradas; tsunami-zorrusso esperando. Só faz o seed rodar de novo.
    id: "060_retrato_do_app_1012",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha caranguejo: só o seed relê tip-videos.json.
    id: "061_short_proprio_caranguejo",
    sql: `select 1;`,
  },
  {
    // Artigo dos 5 Emerus: trecho do Royal Ruby acertado com a ficha vespucci-mansao de 10/12 (lugar, vigias e selo). "Pode" do dono em 10/12/2026.
    id: "062_artigo_emerus_royal_ruby",
    sql: `
update entries set body_md = replace(replace(body_md,
'- **Onde:** na garagem do pátio de uma mansão em Vespucci Island.
- **O que precisa:** Capítulo 3. Há dois guardas no portão: entre pela sebe ou pelo muro.',
'- **Onde:** numa garagem pequena e aberta, junto da entrada de uma mansão em Vespucci Island, a ilha do meio das Rialto Islands, logo ao sul do ponto de ônibus da Rialto Causeway.
- **O que precisa:** Capítulo 3. Há vigias no terraço e na varanda e um guarda no corredor: evite o portão da frente e entre pela sebe ou pelo muro. O carro está destrancado e sem rastreador.'),
'- Purple Drank, Royal Ruby, Honeycomb e Seaspray: o lugar aparece em vários guias. A ficha de cada um tem o selo provável.',
'- Royal Ruby: a ficha tem o selo confirmado desde 10/12/2026, com o lugar conferido no mapa.
- Purple Drank, Honeycomb e Seaspray: o lugar aparece em vários guias. A ficha de cada um tem o selo provável.'), updated_at = now()
where id = 'gta6-emerus-os-cinco';
`,
  },
  {
    // Retrato extra do app de 10/12 (bb2ad38): old-goliath, lovers-lookout, roda-gigante e ganado-mcclane. Só faz o seed rodar de novo.
    id: "063_retrato_extra_do_app_1012",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha old-goliath: só o seed relê tip-videos.json.
    id: "064_short_proprio_old_goliath",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha growler-vanessa: só o seed relê tip-videos.json.
    id: "065_short_proprio_growler_vanessa",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha ganado-mcclane: só o seed relê tip-videos.json.
    id: "066_short_proprio_ganado_mcclane",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha spiderweb-coquette: só o seed relê tip-videos.json.
    id: "067_short_proprio_spiderweb_coquette",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha capri-cops: só o seed relê tip-videos.json.
    id: "068_short_proprio_capri_cops",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha murais-1010: só o seed relê tip-videos.json.
    id: "069_short_proprio_murais_1010",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha quatro-cavaleiros: só o seed relê tip-videos.json.
    id: "070_short_proprio_quatro_cavaleiros",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha weed-big-pine: só o seed relê tip-videos.json.
    id: "071_short_proprio_weed_big_pine",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha apollo: só o seed relê tip-videos.json.
    id: "072_short_proprio_apollo",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha sunlite: só o seed relê tip-videos.json.
    id: "073_short_proprio_sunlite",
    sql: `select 1;`,
  },
  {
    // Retrato do guia de 11/12: ficha nova hung-carbon-rs (moto pendurada) e baypoint desmentida (duplicata).
    id: "074_retrato_app_11_12",
    sql: `select 1;`,
  },
  {
    // Guia novo do site: GTA 6 x GTA 5 (gta6-g009).
    id: "075_guia_gta6_vs_gta5",
    sql: `select 1;`,
  },
  {
    // Shorts do canal sem lugar no app tocando na página: praias (gta6-g009) e botões (gta6-dica-comandos). Só o seed relê tip-videos.json.
    id: "076_shorts_tocam_no_site",
    sql: `select 1;`,
  },
  {
    // Segundo Short no guia GTA 6 x GTA 5: Vice City 24 anos depois (MU0DagqCvqo). Só o seed relê tip-videos.json.
    id: "077_short_vice_city_no_guia",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha cool-dog: só o seed relê tip-videos.json.
    id: "078_short_proprio_cool_dog",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha hung-carbon-rs: só o seed relê tip-videos.json.
    id: "079_short_proprio_hung_carbon_rs",
    sql: `select 1;`,
  },
  {
    // Parte 3 dos botões (fkDAF_sJzzE) na dica de comandos, depois do Mais 7 botões. Só o seed relê tip-videos.json.
    id: "080_short_botoes_parte_3",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha hyde: só o seed relê tip-videos.json.
    id: "081_short_proprio_hyde",
    sql: `select 1;`,
  },
  {
    // Retrato do guia de 12/12: fichas novas estacoes-burg, faca-amaldicoada e emerus-ocean-beach; 14 selos subiram; 13 fichas revistas.
    id: "082_retrato_app_12_12",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha papagaio: só o seed relê tip-videos.json.
    id: "083_short_proprio_papagaio",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha hog-stars: só o seed relê tip-videos.json.
    id: "084_short_proprio_hog_stars",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha emerus-black-widow: só o seed relê tip-videos.json.
    id: "085_short_proprio_emerus_black_widow",
    sql: `select 1;`,
  },
  {
    // Retrato do guia de 13/12 (rodada extra): ficha nova dante-vitello e 17 fichas revistas.
    id: "086_retrato_app_13_12",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha dante-vitello: só o seed relê tip-videos.json.
    id: "087_short_proprio_dante_vitello",
    sql: `select 1;`,
  },
  {
    // Retrato do guia b3c07e5 (13/12): ficha nova lombank-downtown e 37 fichas revistas.
    id: "088_retrato_app_13_12_b",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha gauntlet-dom: só o seed relê tip-videos.json.
    id: "089_short_proprio_gauntlet_dom",
    sql: `select 1;`,
  },
  {
    // Retrato do guia 1f51fe4 (13/12): nenhuma ficha nova, 29 fichas revistas.
    id: "090_retrato_app_13_12_c",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha ritual-capri: só o seed relê tip-videos.json.
    id: "091_short_proprio_ritual_capri",
    sql: `select 1;`,
  },
  {
    // Retrato do guia 282af38 (14/12): nenhuma ficha nova, 16 fichas revistas.
    id: "092_retrato_app_14_12",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha lombank-downtown: só o seed relê tip-videos.json.
    id: "093_short_proprio_lombank_downtown",
    sql: `select 1;`,
  },
  {
    // Retrato do guia 27ac5a2 (15/12): 3 fichas novas (homem-imortal, fonte-juventude, terminal-e-porto) e 12 revistas.
    id: "094_retrato_app_15_12",
    sql: `select 1;`,
  },
  {
    // Bloco 2 de artigos: cheats e GTA 6 Online. Só o seed relê radar-entries.json.
    id: "095_bloco2_cheats_e_online",
    sql: `select 1;`,
  },
  {
    // Retrato do guia 2c2e1b9 (15/12): 1 ficha nova (black-eagle-armazem) e 18 revistas.
    id: "096_retrato_app_15_12_b",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha terminal-e-porto: só o seed relê tip-videos.json.
    id: "097_short_proprio_terminal_e_porto",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha black-eagle-armazem e o retrato do guia 1f385a5 (16/12, sunrise-motel revista): o seed relê os arquivos.
    id: "098_short_proprio_black_eagle_armazem",
    sql: `select 1;`,
  },
  {
    // Retrato do guia faae0b7 (16/12): 3 fichas novas (dolce-vita-rsx, schutzen-catalan, armazem-bluegrass) e 28 revistas.
    id: "099_retrato_app_16_12",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha schutzen-catalan e o retrato do guia 7f59325 (16/12, 24 fichas revistas): o seed relê os arquivos.
    id: "100_short_proprio_schutzen_catalan",
    sql: `select 1;`,
  },
  {
    // Short certo da black-eagle-armazem (hGaiaOw-B10) entra na frente do antigo (sort -2). O antigo fica no banco até o Montinho decidir.
    id: "101_short_black_eagle_corrigido",
    sql: `select 1;`,
  },
  {
    // Retrato do guia c9625338 (16/12, noite): 6 fichas novas e 24 revistas.
    id: "102_retrato_app_16_12_noite",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha rsx: só o seed relê tip-videos.json.
    id: "103_short_proprio_rsx",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha picape-palafita-gellhorn: só o seed relê tip-videos.json.
    id: "104_short_proprio_picape_palafita_gellhorn",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha status-rsx: só o seed relê tip-videos.json.
    id: "105_short_proprio_status_rsx",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha casanova: só o seed relê tip-videos.json.
    id: "106_short_proprio_casanova",
    sql: `select 1;`,
  },
  {
    // Retrato do app 2dd682f (17/12): fichas chameleon-elegy e chapeu-faca-donnie; o seed relê entries.json.
    id: "107_retrato_app_17_12",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha pixel-elegy: só o seed relê tip-videos.json.
    id: "108_short_proprio_pixel_elegy",
    sql: `select 1;`,
  },
  {
    // Retrato do app 25aff1e (17/12, atualização diária): 11 fichas revistas; o seed relê entries.json.
    id: "109_retrato_app_17_12_diario",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha chameleon-elegy: só o seed relê tip-videos.json.
    id: "110_short_proprio_chameleon_elegy",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha ufo: só o seed relê tip-videos.json.
    id: "111_short_proprio_ufo",
    sql: `select 1;`,
  },
  {
    // Vídeo deitado do próprio canal na ficha alien: só o seed relê tip-videos.json.
    id: "112_video_proprio_alien",
    sql: `select 1;`,
  },
  {
    // Retrato do app b0b8224 (17/12, segunda leva): fr36-gellhorn, schutzen-dwnply e cofre-mount-hailes; o seed relê entries.json.
    id: "113_retrato_app_17_12_segunda_leva",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha alien (parte 2 do OVNI), na frente do vídeo deitado: só o seed relê tip-videos.json.
    id: "114_short_proprio_alien",
    sql: `select 1;`,
  },
  {
    // Retrato do app 9056b45 (18/12): flusher, crimsonpalms e tallaloko revistas; o seed relê entries.json.
    id: "115_retrato_app_18_12",
    sql: `select 1;`,
  },
  {
    // Retrato do app 7aa3207 (19/12): ficha moto-franklin e 3 revistas; o seed relê entries.json.
    id: "116_retrato_app_19_12",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha fr36-gellhorn: só o seed relê tip-videos.json.
    id: "117_short_proprio_fr36_gellhorn",
    sql: `select 1;`,
  },
  {
    // Retrato do app 5228068 (20/12): ficha gato-fantasma-grayson e 4 revistas; o seed relê entries.json.
    id: "118_retrato_app_20_12",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha emerus-ocean-beach: só o seed relê tip-videos.json.
    id: "119_short_proprio_emerus_ocean_beach",
    sql: `select 1;`,
  },
  {
    // Retrato do app 4dbdf27 (21/12): 11 fichas novas e 23 revistas; o seed relê entries.json.
    id: "120_retrato_app_21_12",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha lovers-lookout: só o seed relê tip-videos.json.
    id: "121_short_proprio_lovers_lookout",
    sql: `select 1;`,
  },
  {
    // Retrato do app 224e8d7 (22/12): jaqueta-andy, crawler-nancy e rainy-day-fund, 11 revistas; o seed relê entries.json.
    id: "122_retrato_app_22_12",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha black-eagle-armazem (fuzil e códigos), na frente do anterior: só o seed relê tip-videos.json.
    id: "123_short_proprio_black_eagle_armazem",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha comet-buttermilk: só o seed relê tip-videos.json.
    id: "124_short_proprio_comet_buttermilk",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha roda-gigante: só o seed relê tip-videos.json.
    id: "125_short_proprio_roda_gigante",
    sql: `select 1;`,
  },
  {
    // Títulos finais dos artigos de Cheats e de GTA 6 Online ("Pode trocar!" do dono em 22/12/2026). A prévia do ramo tinha gravado
    // a primeira versão, mais longa, e o seed não sobrescreve linha que já existe. Só troca se o título ainda for o antigo.
    id: "126_titulos_cheats_e_online",
    sql: `update entries set title = 'Cheats de GTA 6: os 21 códigos confirmados e como usar', seo_title = 'GTA 6 cheats: os 21 códigos confirmados e como usar', seo_description = 'Cheats de GTA 6 para PS5 e Xbox: os 21 códigos confirmados, como digitar no celular, o que bloqueia troféus e save e por que os códigos do GTA 5 não valem.' where id = 'gta6-cheats-e-codigos' and title = 'Cheats e códigos de GTA 6: os 21 confirmados e como usar no PS5 e no Xbox';
update entries set title = 'GTA 6 Online: quando sai, se vai ser pago e o que é boato', seo_title = 'GTA 6 Online: quando sai, se vai ser pago e o que é boato', seo_description = 'GTA 6 tem online? Ainda não. Veja o que a Rockstar disse, o que a imprensa apurou sobre 2027 e o que é boato: preço, crossplay e progresso do GTA Online.' where id = 'gta6-online' and title = 'GTA 6 Online: o que já se sabe (data, preço, crossplay e boatos)';`,
  },
  {
    // Short do próprio canal na ficha armazem-bluegrass: só o seed relê tip-videos.json.
    id: "127_short_proprio_armazem_bluegrass",
    sql: `select 1;`,
  },
  {
    // Retrato do app de 23/12/2026 (commit a67d761): só o seed relê os arquivos.
    id: "128_retrato_app_a67d761",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha alvino-starfish: só o seed relê tip-videos.json.
    id: "129_short_proprio_alvino_starfish",
    sql: `select 1;`,
  },
  {
    // Segundo retrato do app de 23/12/2026 (commit 3cc6354): só o seed relê os arquivos.
    id: "130_retrato_app_3cc6354",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha driveshaft-marshall: só o seed relê tip-videos.json.
    id: "131_short_proprio_driveshaft_marshall",
    sql: `select 1;`,
  },
  {
    // Retrato do app f5cedef0 com a ficha banco-sinfrontera, liberada pelo dono em 23/12/2026 ("Quero que entre essa ficha"): só o seed relê os arquivos.
    id: "132_retrato_app_f5cedef0_banco",
    sql: `select 1;`,
  },
  {
    // Terceiro retrato do app de 23/12/2026 (commit af3e10e): só o seed relê os arquivos.
    id: "133_retrato_app_af3e10e",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha mamba-gt-wyman: só o seed relê tip-videos.json.
    id: "134_short_proprio_mamba_gt_wyman",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha wendy-ronny: só o seed relê tip-videos.json.
    id: "135_short_proprio_wendy_ronny",
    sql: `select 1;`,
  },
  {
    // Quarto retrato do app de 23/12/2026 (commit 569dd0a): só o seed relê os arquivos.
    id: "136_retrato_app_569dd0a",
    sql: `select 1;`,
  },
  {
    // Quinto retrato do app de 23/12/2026 (commit 70b61132): só o seed relê os arquivos.
    id: "137_retrato_app_70b61132",
    sql: `select 1;`,
  },
  {
    // O Short t5Srj_q36-E (ficha wendy-ronny) saiu do ar no YouTube (vídeo e capa em 404 em 23/12/2026): a capa quebrada sai da página.
    // Não apaga: volta a "Para revisar" no painel, e o dono religa quando houver vídeo novo.
    id: "138_tira_do_ar_short_indisponivel",
    sql: `update tip_videos set status = 'rascunho', note = 'Vídeo indisponível no YouTube em 23/12/2026. Tirado do ar; religar quando houver vídeo novo.' where platform = 'youtube' and video_id = 't5Srj_q36-E';`,
  },
  {
    // Short do próprio canal na ficha mascaras-onde-pegar: só o seed relê tip-videos.json.
    id: "139_short_proprio_mascaras_onde_pegar",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha crimsonpalms: só o seed relê tip-videos.json.
    id: "140_short_proprio_crimsonpalms",
    sql: `select 1;`,
  },
  {
    // Artigos do bloco 3 (23/12): missões que aumentam atributos e a lista de desejos do Randy. Só faz o seed rodar.
    id: "141_artigos_bloco_3",
    sql: `select 1;`,
  },
  {
    // Artigos de Natal (24/12): casa de Natal de Key Lento e Candy Cane Lure. Só faz o seed rodar.
    id: "142_artigos_de_natal",
    sql: `select 1;`,
  },
  {
    // Artigos dos aplicativos do celular (24/12): guia geral, BuckMe e WAiNK. Só faz o seed rodar.
    id: "143_artigos_aplicativos_do_celular",
    sql: `select 1;`,
  },
  {
    // Liga os três artigos dos aplicativos à área "Aplicativos do celular" do app (24/12). Só acrescenta um bloco ao texto.
    id: "144_artigos_apontam_para_aplicativos_do_app",
    sql: `update entries set body_md = replace(body_md, '## Risco', '## No app

Quem já tem o app Missões Secretas GTA 6 encontra as dicas e todas as fichas que usam cada aplicativo na área [Aplicativos do celular](https://app.missoessecretasgta.com.br/app/aplicativos?utm_source=site&utm_medium=artigo&utm_campaign=aplicativos).

## Risco') where id = 'gta6-aplicativos-do-celular' and body_md not like '%app/aplicativos%';
update entries set body_md = replace(body_md, '## Risco', '## No app

Quem já tem o app Missões Secretas GTA 6 encontra as dicas e todas as fichas que usam o BuckMe na área [Aplicativos do celular](https://app.missoessecretasgta.com.br/app/aplicativos?utm_source=site&utm_medium=artigo&utm_campaign=aplicativos#app-buckme).

## Risco') where id = 'gta6-buckme' and body_md not like '%app/aplicativos%';
update entries set body_md = replace(body_md, '## Risco', '## No app

Quem já tem o app Missões Secretas GTA 6 encontra as dicas e todas as fichas que usam o WAiNK na área [Aplicativos do celular](https://app.missoessecretasgta.com.br/app/aplicativos?utm_source=site&utm_medium=artigo&utm_campaign=aplicativos#app-waink).

## Risco') where id = 'gta6-waink' and body_md not like '%app/aplicativos%';`,
  },
  {
    // Liga os três artigos dos aplicativos às ferramentas que já existem (24/12). Só acrescenta um bloco ao texto.
    id: "145_artigos_dos_aplicativos_ligam_ferramentas",
    sql: `update entries set body_md = replace(body_md, '## O que ainda não se sabe', '## Ferramentas do site para cada aplicativo

- **WAiNK:** [comparador de veículos](/gta-6/comparar-veiculos/), [calculadora de venda de carros](/gta-6/calculadora-de-venda-de-carros/) e [localizador de carros raros](/gta-6/carros-raros/).
- **BuckMe:** [calculadora de dinheiro](/gta-6/calculadora-de-dinheiro/) e [localizador de dinheiro escondido](/gta-6/dinheiro-escondido/).
- **Fitness:** as [missões que aumentam vida, fôlego e foco](/gta-6/missoes-secretas/missoes-que-aumentam-atributos/).
- **Câmera:** os [segredos por região](/gta-6/mapa/), para achar o que fotografar.

Todas ficam na [central de ferramentas](/gta-6/ferramentas/).

## O que ainda não se sabe') where id = 'gta6-aplicativos-do-celular' and body_md not like '%## Ferramentas%';
update entries set body_md = replace(body_md, '## O que não vira dinheiro na conta', '## Ferramentas para planejar o dinheiro

- A [calculadora de dinheiro](/gta-6/calculadora-de-dinheiro/) mostra quanto falta para a sua meta e o que rende mais.
- O [localizador de dinheiro escondido](/gta-6/dinheiro-escondido/) lista o que dá para pegar na região onde você está.

O controle é seu: o que você anota nas ferramentas fica só no seu aparelho, sem ligação com o jogo.

## O que não vira dinheiro na conta') where id = 'gta6-buckme' and body_md not like '%## Ferramentas%';
update entries set body_md = replace(body_md, '## Coleções que contam só de escanear', '## Ferramentas para usar junto com o scan

- O scan mostrou o valor e o rastreador? A [calculadora de venda de carros](/gta-6/calculadora-de-venda-de-carros/) diz quanto sobra depois dos custos.
- Em dúvida entre dois carros? Use o [comparador de veículos](/gta-6/comparar-veiculos/).
- Para saber onde aparecem os modelos difíceis, abra o [localizador de carros raros](/gta-6/carros-raros/).

## Coleções que contam só de escanear') where id = 'gta6-waink' and body_md not like '%## Ferramentas%';`,
  },
  {
    // Artigos de garagens e do Scooter Bros (24/12): o seed relê os arquivos; o artigo pilar ganha os dois links.
    id: "146_artigos_garagens_e_scooter_bros",
    sql: `update entries set body_md = replace(body_md, 'Só vale para carro seu.', 'Só vale para carro seu. Preços e a conta do Premium estão no [guia do Scooter Bros](/gta-6/veiculos/scooter-bros/).') where id = 'gta6-aplicativos-do-celular' and body_md not like '%er Bros](/gta-6/veiculos/scooter-bros/%';
update entries set body_md = replace(body_md, 'as garagens têm 20% de desconto, segundo a games.gg.', 'as garagens têm 20% de desconto, segundo a games.gg. A lista com preços está em [garagens do GTA 6](/gta-6/veiculos/garagens/).') where id = 'gta6-aplicativos-do-celular' and body_md not like '%ns do GTA 6](/gta-6/veiculos/garagens/%';`,
  },
  {
    // Retrato do app de 24/12 (fichas casa-natal e isca-candy-cane, 23 alteradas): o seed relê os arquivos.
    // Os dois artigos de Natal passam a apontar para as fichas novas.
    id: "147_retrato_do_app_24_12_e_artigos_de_natal_ligam_fichas",
    sql: `update entries set body_md = replace(body_md, '## Grau de certeza', '## Ficha com o pino no mapa

O ponto exato da casa está na ficha [Casa de Natal de Key Lento](/gta-6/easter-eggs/casa-natal/).

## Grau de certeza') where id = 'gta6-casa-de-natal' and body_md not like '%Ficha com o pino%';
update entries set body_md = replace(body_md, '## Grau de certeza', '## Ficha com o pino no mapa

O ponto exato da casa e do lago está na ficha [Isca Candy Cane e o Peixe-Doce](/gta-6/easter-eggs/isca-candy-cane/).

## Grau de certeza') where id = 'gta6-candy-cane-lure' and body_md not like '%Ficha com o pino%';`,
  },
  {
    // Decisão do dono em 24/12: os dois artigos de Natal se juntam às fichas novas do app (mesmo assunto, uma página só).
    // Os artigos ficam arquivados (não apagados) e o endereço antigo leva à ficha.
    id: "148_artigos_de_natal_viram_redirecionamento",
    sql: `
update entries set workflow_status = 'arquivado', updated_at = now() where id in ('gta6-casa-de-natal', 'gta6-candy-cane-lure') and workflow_status = 'publicado';
update entries set body_md = replace(body_md, '/gta-6/easter-eggs/casa-de-natal/', '/gta-6/easter-eggs/casa-natal/') where id = 'gta6-waink';
insert into redirects (from_path, to_path, code) values
  ('/gta-6/easter-eggs/casa-de-natal/', '/gta-6/easter-eggs/casa-natal/', 301),
  ('/gta-6/armas-e-itens/candy-cane-lure/', '/gta-6/easter-eggs/isca-candy-cane/', 301)
  on conflict (from_path) do update set to_path = excluded.to_path;
`,
  },
  {
    // Artigos do Fitness e do RydeMe (25/12): o seed relê os arquivos; o artigo pilar ganha os dois links.
    id: "149_artigos_fitness_e_rydeme",
    sql: `update entries set body_md = replace(body_md, '- **Fitness:** as [missões que aumentam vida, fôlego e foco](/gta-6/missoes-secretas/missoes-que-aumentam-atributos/).', '- **Fitness:** o [guia do Fitness](/gta-6/dicas/fitness/) e as [missões que aumentam vida, fôlego e foco](/gta-6/missoes-secretas/missoes-que-aumentam-atributos/).') where id = 'gta6-aplicativos-do-celular' and body_md not like '%dicas/fitness/%';
update entries set body_md = replace(body_md, 'Um aviso: viagem rápida nem sempre ajuda.', 'Como pedir, pular a viagem e quanto custa está no [guia do RydeMe](/gta-6/dicas/rydeme/).

Um aviso: viagem rápida nem sempre ajuda.') where id = 'gta6-aplicativos-do-celular' and body_md not like '%dicas/rydeme/%';`,
  },
  {
    // Artigos da Câmera e dos plug-ins do celular (25/12): o seed relê os arquivos; o artigo pilar ganha os dois links.
    id: "150_artigos_camera_e_plugins",
    sql: `update entries set body_md = replace(body_md, '- **Câmera:** para os [murais 1010]', '- **Guias:** a [Câmera do celular](/gta-6/dicas/camera-do-celular/) e os [plug-ins do celular](/gta-6/dicas/plug-ins-do-celular/), com o scanner da polícia e o Key Cloner.\n- **Câmera:** para os [murais 1010]') where id = 'gta6-aplicativos-do-celular' and body_md not like '%dicas/camera-do-celular/%';`,
  },
  {
    // Retrato do app de 25/12 (ficha nova ocean-view-trofeu): o seed relê os arquivos.
    id: "151_retrato_do_app_25_12",
    sql: `select 1;`,
  },
  {
    // Shorts de Natal do próprio canal nas fichas casa-natal e key-lento-destaques: só o seed relê tip-videos.json.
    id: "152_shorts_de_natal",
    sql: `select 1;`,
  },
  {
    // Artigos de fugir da polícia e do WhatUp com Contatos (25/12): o seed relê os arquivos; dois artigos ganham os links.
    id: "153_artigos_policia_e_whatup",
    sql: `update entries set body_md = replace(body_md, '- **Guias:** a [Câmera do celular]', '- **Mensagens e ligações:** o guia do [WhatUp e dos Contatos](/gta-6/dicas/whatup-e-contatos/). E, para usar o scanner, [como fugir da polícia](/gta-6/dicas/como-fugir-da-policia/).\n- **Guias:** a [Câmera do celular]') where id = 'gta6-aplicativos-do-celular' and body_md not like '%dicas/whatup-e-contatos/%';
update entries set body_md = replace(body_md, '## O que ainda não se sabe', 'Para usar o scanner numa fuga, veja [como fugir da polícia](/gta-6/dicas/como-fugir-da-policia/).\n\n## O que ainda não se sabe') where id = 'gta6-plug-ins-do-celular' and body_md not like '%dicas/como-fugir-da-policia/%';`,
  },
  {
    // Artigo de garagens: passo a passo da garagem de Scuttlebutt Drive, com a segunda fonte (ok do dono em 26/12).
    id: "154_garagem_scuttlebutt_drive",
    sql: `update entries set body_md = replace(replace(replace(body_md, '- **Scuttlebutt Drive Garage, em Key Lento:** o KeenGamer liga aos desafios de pesca do Cal. Fonte única.', '- **Scuttlebutt Drive Garage, em Key Lento:** prêmio dos desafios de pesca do Cal. O passo a passo está logo abaixo.'), '## Grau de certeza', '## Como liberar a garagem de Scuttlebutt Drive

1. Jogue com o Jason e faça todos os desafios de pesca do Cal. Eles começam no Capítulo 1, com o desafio Catch a Bigger Fish.
2. No último, pesque uma cobia de mais de 9,5 kg em Ocean Beach.
3. Fale com o Joey na Coastal Auto Care, em Key Lento.

O Joey entrega a garagem e o carro Blazin'' Phoenix. A garagem fica atrás da loja Canoes and Kayaks e tem uma vaga. Ela não está à venda e não conta para o troféu Little Boxes. O passo a passo é da Critical Hits, de 26/12; o KeenGamer já ligava a garagem à pesca do Cal.

## Grau de certeza'), '- Se dá para vender garagem: nenhuma fonte diz.', '- Garagem de Scuttlebutt Drive: duas fontes ligam à pesca do Cal; o passo a passo e o nome do carro vêm de uma (Critical Hits).
- Se dá para vender garagem: nenhuma fonte diz.'), sources = sources || '[{"nome": "Critical Hits: garagem de Scuttlebutt Drive", "url": "https://criticalhits.com.br/dicas/gta-6-como-desbloquear-a-garagem-scuttlebutt-drive/", "tipo": "imprensa", "data": null, "nota": null}]'::jsonb, faq = faq || '[{"q": "Como liberar a garagem de Scuttlebutt Drive?", "a": "Termine os desafios de pesca do Cal com o Jason e fale com o Joey na Coastal Auto Care. Ele entrega a garagem e o carro Blazin'' Phoenix."}]'::jsonb, last_verified_on = '2026-12-26', updated_at = now() where id = 'gta6-garagens' and body_md not like '%Como liberar a garagem de Scuttlebutt%';`,
  },
  {
    // Artigos do perfil criminal e da pesca (26/12): o seed relê os arquivos; três artigos ganham os links.
    id: "155_artigos_perfil_criminal_e_pesca",
    sql: `update entries set body_md = replace(body_md, 'Atacar policiais e civis puxa o perfil criminal do personagem para o lado violento. São cinco níveis, e o último não tem volta, segundo a Beebom.', 'Atacar policiais e civis puxa o [perfil criminal](/gta-6/dicas/perfil-criminal/) do personagem para o lado violento. São cinco níveis, e o último não tem volta.') where id = 'gta6-como-fugir-da-policia' and body_md not like '%dicas/perfil-criminal/%';
update entries set body_md = replace(body_md, 'O passo a passo é da Critical Hits, de 26/12; o KeenGamer já ligava a garagem à pesca do Cal.', 'O passo a passo é da Critical Hits, de 26/12; o KeenGamer já ligava a garagem à pesca do Cal. A lista dos cinco desafios está no [guia de pesca](/gta-6/dicas/pesca/).') where id = 'gta6-garagens' and body_md not like '%dicas/pesca/%';
update entries set body_md = replace(body_md, '| Pesca | 5% |', '| [Pesca](/gta-6/dicas/pesca/) | 5% |') where id = 'gta6-fitness' and body_md not like '%dicas/pesca/%';`,
  },
  {
    // Artigos de preso ou morrer e do Modo Foco, e revisão dos artigos de 23 a 26/12 com a pesquisa do SerpApi (26/12).
    id: "156_preso_ou_morrer_modo_foco_e_revisao",
    sql: `update entries set body_md = replace(replace(replace(replace(replace(replace(replace(replace(body_md, '| Nível | Como se chega | Bônus de Foco | O que muda |
|---|---|---|---|
| Professional | Derrubar sem matar e não ser visto | Ações sem morte | Dá para se render |
| Hardened | Usar a força com frequência | Ações sem morte | Pode subir ou descer |
| Violent | Matar policiais e civis sem necessidade, atirar em quem já caiu | Tiro na cabeça | Voltar exige mudar o jeito de jogar |
| Psycho | Matar civis, policiais e animais domésticos com frequência | Tiro na cabeça | Não dá mais para se render |
| Irredeemable | Continuar violento depois do Psycho | Nenhum | Permanente |

', '| Nível | Em inglês | Ícone | Bônus de Foco | O que muda |
|---|---|---|---|---|
| Profissional | Professional | Amarelo | Ações sem morte | Dá para se render |
| Hostil | Hardened | Laranja | Ações sem morte | Pode subir ou descer |
| Brutal | Violent | Roxo | Tiro na cabeça | Voltar exige mudar o jeito de jogar |
| Psicopata | Psycho | Cinza | Tiro na cabeça | Não dá mais para se render |
| Irremediável | Irredeemable | Preto | Nenhum | Permanente |

**Como se chega a cada um**

- **Profissional:** derrubar sem matar e não ser visto.
- **Hostil:** usar a força com frequência.
- **Brutal:** matar policiais e civis sem necessidade, atirar em quem já caiu.
- **Psicopata:** matar civis, policiais e animais domésticos com frequência.
- **Irremediável:** continuar violento depois do Psicopata.

'), 'que se apoia no texto de ajuda do próprio jogo.', 'que se apoia no texto de ajuda do próprio jogo. Os nomes em português e as cores dos ícones são do IGN Brasil. No resto desta página usamos os nomes em inglês, como aparecem na maioria dos guias.'), 'A Beebom diz que o ícone do Psycho racha em três estágios de aviso antes, e que a única saída é carregar um salvamento de antes da mudança.', 'Antes de travar, o jogo avisa que o perfil está se aproximando do Irredeemable e, depois, que está muito perto (games.gg). A Beebom fala em três estágios, com o ícone rachando. As duas dizem que a única saída é carregar um salvamento de antes da mudança.'), 'Veja [como fugir da polícia](/gta-6/dicas/como-fugir-da-policia/).', 'Render-se não muda o perfil, segundo a games.gg. Veja [como fugir da polícia](/gta-6/dicas/como-fugir-da-policia/) e [o que você perde ao ser preso ou morrer](/gta-6/dicas/preso-ou-morrer/).'), 'No modo Foco (L3 e R3 mirando; LS e RS no Xbox)', 'No [Modo Foco](/gta-6/dicas/modo-foco/) (L3 e R3 mirando; LS e RS no Xbox)'), '- Onde ver o perfil: uma fonte só (All Things How).', '- Onde ver o perfil: All Things How, IGN Brasil e games.gg.
- Nomes em português e cores dos ícones: IGN Brasil (25/11). A games.gg descreve os dois últimos como cinza claro e cinza escuro rachado.'), '- Estágios de aviso e o salvamento como saída: uma fonte só (Beebom).', '- Avisos antes do Irredeemable e o salvamento como saída: Beebom e games.gg.'), '- O Irredeemable muda o final: uma fonte só (VGC).', '- O perfil conta para o final: VGC e IGN Brasil.'), sources = sources || '[{"nome": "IGN Brasil: perfil criminal", "url": "https://br.ign.com/grand-theft-auto-vi/157927/perfil-criminal-em-gta-6-quais-os-niveis-e-como-funciona-o-sistema-de-moralidade-que-impacta-o-final", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "games.gg: perfil criminal", "url": "https://games.gg/pt-BR/grand-theft-auto-vi/guides/gta-6-criminal-profile-entenda-todos-os-estados-e-como-funcionam/", "tipo": "imprensa", "data": null, "nota": null}]'::jsonb, faq = faq || '[{"q": "O perfil criminal muda o final do GTA 6?", "a": "Sim, segundo a VGC e o IGN Brasil: é uma das coisas que contam para o final. Não contamos aqui como."}, {"q": "Como diminuir o perfil criminal no GTA 6?", "a": "Derrube inimigos sem matar, mirando nas áreas amarelas do Modo Foco, fuja sem ser visto e não mate civis, policiais nem animais domésticos."}, {"q": "Como se chamam os perfis criminais em português?", "a": "Profissional, Hostil, Brutal, Psicopata e Irremediável, segundo o IGN Brasil."}]'::jsonb, direct_answer = 'O perfil criminal do GTA 6 mede o quanto o personagem é violento. São cinco níveis: Profissional, Hostil, Brutal, Psicopata e Irremediável (em inglês: Professional, Hardened, Violent, Psycho e Irredeemable). Nos dois primeiros, derrubar sem matar dá bônus de Foco; no Brutal e no Psicopata, quem dá o bônus é o tiro na cabeça. No Psicopata você perde a opção de se render à polícia. Os quatro primeiros níveis têm volta. O Irremediável é permanente. Jason e Lucia têm perfis separados.', last_verified_on = '2026-12-26', updated_at = now() where id = 'gta6-perfil-criminal' and not (faq::text like '%O perfil criminal muda o final do GTA 6?%');
update entries set body_md = replace(replace(replace(replace(replace(replace(body_md, '| # | Peixe | Peso mínimo | Isca | Onde |
|---|---|---|---|---|
| 1 | Stoplight Parrotfish | 2 lb | Salgada pequena | Gambit Bay |
| 2 | Atlantic Spadefish | 6 lb | Salgada média | Leonida Straits, ao sul de Key Lento |
| 3 | Channel Catfish | 6 lb 2 oz | Doce média | Buckskin Swamp |
| 4 | Permit | 20 lb 2 oz | Salgada grande | Ao largo de Catalan Key |
| 5 | Cobia | 21 lb 1 oz | Salgada grande | Atlântico, a leste de Vice Beach |

', '| # | Peixe | Em inglês | Peso mínimo | Isca | Onde |
|---|---|---|---|---|---|
| 1 | Bodião-comum | Stoplight Parrotfish | 2 lb (0,9 kg) | Salgada pequena | Gambit Bay, a oeste de Key Lento |
| 2 | Peixe-enxada | Atlantic Spadefish | 6 lb (2,7 kg) | Salgada média | Estreitos de Leonida, ao sul de Key Lento |
| 3 | Bagre | Channel Catfish | 6 lb 2 oz (2,8 kg) | Doce média | Pântano Buckskin |
| 4 | Sernambiguara | Permit | 20 lb 2 oz (9,1 kg) | Salgada grande | A leste da ponta sul de Catalan Key |
| 5 | Bijupirá | Cobia | 21 lb 1 oz (9,6 kg) | Salgada grande | A leste de Vice Beach, em frente a Ocean Beach |

- O primeiro desafio se chama Pegue um peixe maior.
- No segundo, o Cal pede antes que você compre a isca salgada média e avise que comprou. Só então ele manda o lugar.
- Na ficha do peixe, escolha enviar o resultado ao Cal. Se só aparecer a opção de soltar, o peso não bateu.
'), 'A lista é da games.gg, atualizada em 24/12.', 'A lista bate na games.gg (atualizada em 24/12) e na Etalon Game (30/11), de onde vêm os nomes em português.'), '- O jogo mostra o peso em libras (lb). Uma libra dá cerca de 0,45 kg: a cobia do último desafio passa de 9,5 kg.
', '- O jogo mostra o peso em libras (lb). Uma libra dá cerca de 0,45 kg.
'), '- **Dinheiro:** nenhum. Peixe não se vende.', '- **Jantar:** dá para ficar com o peixe e grelhar na churrasqueira.
- **Dinheiro:** nenhum. Peixe não se vende.'), '- Se dá para guardar o peixe: uma fonte fala em pescar e soltar, outra mostra a opção Keep na tela.
', ''), '- Lista dos cinco desafios, com peso e isca: uma fonte só (games.gg). O KeenGamer confirma o primeiro.', '- Lista dos cinco desafios, com peso e isca: games.gg e Etalon Game batem.
- Ficar com o peixe para grelhar: Solo Jugadores e Eurogamer.'), sources = sources || '[{"nome": "Etalon Game: desafios de pesca do Cal", "url": "https://etalongame.com/pt/gta-6-pesca-desafios-cal/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "Solo Jugadores: como pescar", "url": "https://www.solojugadores.com/pt/gta-vi-como-pescar-dicas/", "tipo": "imprensa", "data": null, "nota": null}]'::jsonb, faq = faq || '[{"q": "Onde comprar vara de pesca no GTA 6?", "a": "A vara não se compra. Pegue de graça no píer atrás da casa do Jason ou em outros cais e barcos de pesca. O que se compra são as iscas, na Iscas e Armas Chuck''s, em Key Lento."}, {"q": "Qual isca usar no desafio Pegue um peixe maior?", "a": "A isca de água salgada pequena, que já vem com você. O peixe é o bodião-comum, de mais de 2 libras, em Gambit Bay."}]'::jsonb, last_verified_on = '2026-12-26', updated_at = now() where id = 'gta6-pesca' and not (faq::text like '%Onde comprar vara de pesca no GTA 6?%');
update entries set body_md = replace(body_md, 'São cinco níveis, e o último não tem volta.', 'São cinco níveis, e o último não tem volta. Se não der para fugir, veja [o que você perde ao ser preso ou morrer](/gta-6/dicas/preso-ou-morrer/) e como se render. O [Modo Foco](/gta-6/dicas/modo-foco/) mostra os policiais em azul.'), faq = faq || '[{"q": "O que acontece se eu for preso no GTA 6?", "a": "Você perde o dinheiro do bolso e as armas que não são suas, paga uma taxa no BuckMe e é solto perto dali. O carro pode ir para o pátio."}]'::jsonb, last_verified_on = '2026-12-26', updated_at = now() where id = 'gta6-como-fugir-da-policia' and not (faq::text like '%O que acontece se eu for preso no GTA 6?%');
update entries set body_md = replace(body_md, '- A pesca libera quando o Cal convida, na história.
- Os percentuais vêm de uma fonte só.', '- A pesca dá para fazer desde o começo, com a vara do píer da casa do Jason.
- Os percentuais vêm de uma fonte só.
- Os ganhos de Foco são permanentes e o nível vai de 1 a 4 (Pizza Fria e games.gg). Veja o [guia do Modo Foco](/gta-6/dicas/modo-foco/).'), sources = sources || '[{"nome": "Pizza Fria: atributos de Jason e Lucia", "url": "https://pizzafria.ig.com.br/artigos/gta-vi-aumentar-atributos-jason-lucia/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "games.gg: como aumentar o Foco", "url": "https://games.gg/pt-BR/grand-theft-auto-vi/guides/grand-theft-auto-6-como-aumentar-o-focus-e-subir-de-n%C3%ADvel/", "tipo": "imprensa", "data": null, "nota": null}]'::jsonb, faq = faq || '[{"q": "Como deixar o Jason musculoso no GTA 6?", "a": "Treinando força com frequência: pesos no terraço da casa dele ou aparelhos de academia. Termine o exercício antes de sair, senão o progresso da sessão se perde, e coma proteína depois."}]'::jsonb, last_verified_on = '2026-12-26', updated_at = now() where id = 'gta6-fitness' and not (faq::text like '%Como deixar o Jason musculoso no GTA 6?%');
update entries set faq = faq || '[{"q": "Dá para jogar GTA 6 no celular?", "a": "Não. O GTA 6 saiu para PS5 e Xbox Series. Este guia é sobre o celular que Jason e Lucia usam dentro do jogo."}]'::jsonb, last_verified_on = '2026-12-26', updated_at = now() where id = 'gta6-aplicativos-do-celular' and not (faq::text like '%Dá para jogar GTA 6 no celular?%');
update entries set faq = faq || '[{"q": "O GTA 6 tem WhatsApp?", "a": "Não com esse nome. O aplicativo de mensagens do jogo se chama WhatUp e funciona como uma paródia."}]'::jsonb, last_verified_on = '2026-12-26', updated_at = now() where id = 'gta6-whatup-e-contatos' and not (faq::text like '%O GTA 6 tem WhatsApp?%');
update entries set body_md = replace(body_md, 'O risco é andar com dinheiro no bolso.', 'O risco é andar com dinheiro no bolso. Veja [o que você perde ao ser preso ou morrer](/gta-6/dicas/preso-ou-morrer/).'), last_verified_on = '2026-12-26', updated_at = now() where id = 'gta6-buckme' and body_md not like '%erde ao ser preso ou morrer](/gta-6/dicas/preso-ou-morrer/).%';`,
  },
  {
    // Artigos de meditação e do pátio de apreensão (26/12): o seed relê os arquivos; quatro artigos ganham os links.
    id: "157_artigos_meditacao_e_patio",
    sql: `update entries set body_md = replace(replace(body_md, 'As páginas que lemos não dão o endereço nem o preço do pátio.', 'Veja [onde ficam os pátios e como tirar o carro](/gta-6/veiculos/patio-de-apreensao/).'), '- Onde fica o pátio de apreensão e quanto custa tirar o carro.
', ''), updated_at = now() where id = 'gta6-preso-ou-morrer' and body_md not like '%veiculos/patio-de-apreensao/%';
update entries set body_md = replace(replace(body_md, '- Meditação, nos pontos de meditação de Leonida', '- [Meditação](/gta-6/dicas/meditacao/), nos 10 pontos de Leonida'), '- Onde ficam todos os pontos de meditação.
', ''), updated_at = now() where id = 'gta6-modo-foco' and body_md not like '%dicas/meditacao/%';
update entries set body_md = replace(body_md, '| Meditação | 12% |', '| [Meditação](/gta-6/dicas/meditacao/) | 12% |'), updated_at = now() where id = 'gta6-fitness' and body_md not like '%dicas/meditacao/%';
update entries set body_md = replace(body_md, '## Grau de certeza', '## Carro no pátio da polícia

O Scooter Bros também tira carro apreendido, por US$ 550 a US$ 700, mas as sacolas do porta-malas podem sumir. Veja [os 11 pátios e como tirar o carro de graça](/gta-6/veiculos/patio-de-apreensao/).

## Grau de certeza'), updated_at = now() where id = 'gta6-scooter-bros' and body_md not like '%veiculos/patio-de-apreensao/%';`,
  },
  {
    // Artigos do fim do Capítulo 1 e do estande de tiro (26/12): o seed relê os arquivos; quatro artigos ganham os links.
    id: "158_artigos_capitulo_1_e_estande",
    sql: `update entries set body_md = replace(body_md, '1. Vá ao Rodgers Ranch & Shooting Range, em Kelly County', '1. Vá ao [Rodgers Ranch & Shooting Range](/gta-6/dicas/estande-de-tiro/), em Kelly County'), updated_at = now() where id = 'gta6-modo-foco' and body_md not like '%dicas/estande-de-tiro/%';
update entries set body_md = replace(body_md, 'Isso é da história, não de morrer ou ser preso.', 'Isso é da história, não de morrer ou ser preso. Veja [o que fazer antes do fim do Capítulo 1](/gta-6/dicas/antes-do-fim-do-capitulo-1/).'), updated_at = now() where id = 'gta6-preso-ou-morrer' and body_md not like '%dicas/antes-do-fim-do-capitulo-1/%';
update entries set body_md = replace(replace(body_md, 'faça antes da missão Tourist Trap, que é o ponto sem volta do Capítulo 1, segundo o TechTudo.', 'faça antes da missão Tourist Trap, que é o ponto sem volta. Veja [o que mais fazer antes do fim do Capítulo 1](/gta-6/dicas/antes-do-fim-do-capitulo-1/).'), '- Prazo antes de Tourist Trap: uma fonte só (TechTudo).', '- Prazo antes de Tourist Trap: TechTudo e IGN Brasil.'), updated_at = now() where id = 'gta6-meditacao' and body_md not like '%dicas/antes-do-fim-do-capitulo-1/%';
update entries set body_md = replace(body_md, '## Antes de fechar o Capítulo 1
', '## Antes de fechar o Capítulo 1

A lista completa, com itens e missões, está em [o que fazer antes do fim do Capítulo 1](/gta-6/dicas/antes-do-fim-do-capitulo-1/).
'), updated_at = now() where id = 'gta6-buckme' and body_md not like '%dicas/antes-do-fim-do-capitulo-1/%';`,
  },
  {
    // Retrato do app de 26/12: fichas pesca-cal-phoenix e recem-casados e 21 alteradas (o seed relê os arquivos); dois artigos ligam à ficha da pesca.
    id: "159_retrato_do_app_26_12",
    sql: `update entries set body_md = replace(body_md, 'Veja [todas as garagens](/gta-6/veiculos/garagens/).', 'Veja [o lugar exato no mapa](/gta-6/veiculos/pesca-cal-phoenix/) e [todas as garagens](/gta-6/veiculos/garagens/).'), updated_at = now() where id = 'gta6-pesca' and body_md not like '%pesca-cal-phoenix%';
update entries set body_md = replace(body_md, 'está no [guia de pesca](/gta-6/dicas/pesca/).', 'está no [guia de pesca](/gta-6/dicas/pesca/), e o lugar no mapa, na [ficha do Blazin'' Phoenix](/gta-6/veiculos/pesca-cal-phoenix/).'), updated_at = now() where id = 'gta6-garagens' and body_md not like '%pesca-cal-phoenix%';`,
  },
  {
    // Shorts do próprio canal abertos em 26/12 (serial killer, onde vender, clonador de chave): só o seed relê tip-videos.json.
    id: "160_shorts_de_26_12",
    sql: `select 1;`,
  },
  {
    // Artigos dos carros à prova de balas e do relacionamento (27/12): o seed relê os arquivos; quatro artigos ganham os links.
    id: "161_artigos_blindados_e_relacionamento",
    sql: `update entries set body_md = replace(body_md, 'O nível máximo é Hot Together (4/4).', 'O nível máximo é Hot Together (4/4): veja [como aumentar](/gta-6/dicas/relacionamento-jason-e-lucia/).'), updated_at = now() where id = 'gta6-finais' and body_md not like '%relacionamento-jason-e-lucia%';
update entries set body_md = replace(body_md, '| Relação com a Lucia |', '| [Relação com a Lucia](/gta-6/dicas/relacionamento-jason-e-lucia/) |'), updated_at = now() where id = 'gta6-antes-do-fim-do-capitulo-1' and body_md not like '%relacionamento-jason-e-lucia%';
update entries set body_md = replace(body_md, 'segundo a games.gg. Nenhuma fonte dá números.', 'segundo a games.gg. Nenhuma fonte dá números. Veja [o que aumenta e o que faz cair](/gta-6/dicas/relacionamento-jason-e-lucia/).'), updated_at = now() where id = 'gta6-whatup-e-contatos' and body_md not like '%relacionamento-jason-e-lucia%';
update entries set body_md = replace(body_md, '## O que ainda não se sabe', '## Carro que aguenta tiro

Quatro carros já vêm com alguma proteção. Veja [onde achar os carros à prova de balas](/gta-6/veiculos/carros-a-prova-de-balas/).

## O que ainda não se sabe'), updated_at = now() where id = 'gta6-como-fugir-da-policia' and body_md not like '%carros-a-prova-de-balas%';`,
  },
  {
    // Retrato do app de 27/12: cinco fichas novas e 29 alteradas (o seed relê os arquivos); o artigo dos atributos liga às fichas do Kyle e do Projeto Rumba.
    id: "162_retrato_do_app_27_12",
    sql: `update entries set body_md = replace(body_md, '## O que outros guias listam e ainda não temos em ficha

A GTABase lista mais três missões e duas atividades. Ainda não conferimos nenhuma delas em outras fontes, por isso ficam aqui só como aviso:

- Um percurso de obstáculos depois de comer um pacote num contêiner laranja, à beira do Lake Tallaloko (fôlego).
- Um morango gigante do fazendeiro Kyle McKittrick, em Kelly County, no Capítulo 2 (fôlego).
- O Project Rumba, no fim do mistério dos bunkers, no Capítulo 3 (foco).
- Os pontos de meditação e as medalhas de ouro nos estandes de tiro (foco).

Quando cada uma tiver ficha com fonte conferida, ela entra na tabela.', '## Outros aumentos permanentes

- **Morango do fazendeiro Kyle** (fôlego), em Kelly County, no Capítulo 2. Só o primeiro morango vale para sempre. [Veja a ficha](/gta-6/easter-eggs/kyle-morango/).
- **Projeto Rumba** (foco), no bunker perto de Big Pine, no Capítulo 3. [Veja a ficha](/gta-6/easter-eggs/projeto-rumba/).
- **[Meditação](/gta-6/dicas/meditacao/)** e **[estande de tiro](/gta-6/dicas/estande-de-tiro/)** (foco).

A GTABase lista mais um, que ainda não conferimos em outra fonte: um percurso de obstáculos depois de comer um pacote num contêiner laranja, à beira do Lake Tallaloko (fôlego).'), updated_at = now() where id = 'gta6-missoes-que-aumentam-atributos' and body_md not like '%easter-eggs/kyle-morango/%';`,
  },
  {
    // Ok do dono em 27/12: artigo dos atributos passa a seis segredos; o de preço ganha a brincadeira do 4,20 e perde a contagem velha do app.
    id: "163_atributos_seis_e_preco",
    sql: `update entries set body_md = $j$## Os seis segredos, lado a lado

| Segredo | O que aumenta | A partir de |
|---|---|---|
| Resgate do alien | Vida, fôlego e foco | Capítulo 2 |
| The Final Flush | Fôlego | Capítulo 1 |
| Luta contra Satã (Circles of Hell) | Vida, segundo os guias | Capítulo 2 |
| Droga experimental da Mill Station | Vida | Capítulo 1 |
| Morango mutante do Kyle | Fôlego | Capítulo 2 |
| Projeto Rumba (lavagem cerebral) | Foco | Capítulo 3 |

## Resgate do alien: vida, fôlego e foco

- **Onde:** começa na nave, depois da abdução por OVNI, e termina no laboratório subterrâneo sob a torre de rádio abandonada, a leste da pista do Southpoint Airfield.
- **O que precisa:** Capítulo 2. Dentro da nave, alinhe as luzes do painel e ponha a garrafa de leite na máquina: o código do laboratório aparece. Ele muda de jogador para jogador.
- **O que ganha:** quatro avisos na tela, com foco reforçado na hora e vida, fôlego e foco máximos maiores. Só para o personagem que termina.
- **Ficha completa:** [Resgate do alien](/gta-6/lugares-secretos/alien/).

## The Final Flush: fôlego

- **Onde:** começa num cartaz "Stop! Don't Flush" com QR code em banheiro público. O mais citado é o de Corsair Key. Termina na estação de esgoto de Gloriana Key.
- **O que precisa:** Capítulo 1. Escaneie o cartaz com o WAiNK, responda TRUTH e vá sozinho, à noite, ao Frank's Waffles, em Tequesta. Salve antes.
- **O que ganha:** você acorda em casa com o fôlego máximo maior. A GTABase diz que a missão conta para os 100%.
- **Ficha completa:** [The Final Flush](/gta-6/easter-eggs/final-flush/).

## Luta contra Satã: vida

- **Onde:** casa amarela de esquina na Gellhorn Ave, no norte de Port Gellhorn, com "Welcome to the Hell hole" na parede.
- **O que precisa:** Capítulo 2, que é quando Port Gellhorn abre. Vá sozinho, de madrugada: duas fontes citam de 0h a 4h.
- **O que ganha:** a escopeta Hellspawn Comshot 12, a camiseta Circles of Hell e tatuagens. O aumento permanente de vida aparece em vários guias, mas uma fonte avisa que ninguém conferiu de forma independente.
- **Ficha completa:** [Circles of Hell](/gta-6/easter-eggs/circulos-inferno/).

## Droga experimental da Mill Station: vida

- **Onde:** Mill Station Radar Base, um complexo cercado logo ao norte de Watson Bay, depois da ponte, no lado oeste da estrada.
- **O que precisa:** o Hold to Reset diz que abre no modo livre do Capítulo 1. É uma Operação Ilegal, com guardas de colete.
- **O que ganha:** a droga fica numa mesa da sala do canto, ao lado da cadeira de paciente, e aumenta a vida máxima de quem toma. O lugar ainda guarda a escopeta única Hostile Super400 e um cofre que abre sem código.
- **Ficha completa:** [Mill Station Radar Base](/gta-6/armas-e-itens/mill-station/).

## Morango mutante do Kyle: fôlego

- **Onde:** começa no cartaz "Pilot Wanted", do lado de fora da recepção do Starlet Motel, em Kelly County. O morango fica na McKittrick Farm, a fazenda com pista de pouso em Frogswater.
- **O que precisa:** Capítulo 2. Faça os dois trabalhos do Kyle: pulverizar os campos com o avião e levar a van de químicos ao celeiro.
- **O que ganha:** quando ele oferecer o morango, escolha Comer. O fôlego máximo sobe para sempre, mas só com o primeiro. Se recusar, você perde o aumento.
- **Ficha completa:** [Morango mutante do Kyle](/gta-6/easter-eggs/kyle-morango/).

## Projeto Rumba: foco

- **Onde:** no bunker da IAA a oeste de Big Pine, na sala da cadeira com a TV em espiral.
- **O que precisa:** Capítulo 3 e os bunkers do presidente Russo já terminados. Escolha o personagem antes de sentar: só quem termina ganha.
- **O que ganha:** foco máximo maior para sempre, a pistola única Brainwasher 1922 e a tatuagem Brainwash. Pegue a pistola ao lado da TV antes de sair.
- **Ficha completa, com os códigos:** [Projeto Rumba](/gta-6/easter-eggs/projeto-rumba/).

## O que não é permanente

A [Fonte da Juventude de Capri](/gta-6/easter-eggs/fonte-juventude/) enche vida, fôlego e foco de uma vez, acima do normal, mas o efeito passa. Vale como reforço antes de uma missão difícil, não como melhoria.

## Outros aumentos permanentes

- **Foco:** [meditação](/gta-6/dicas/meditacao/) e [estande de tiro](/gta-6/dicas/estande-de-tiro/).
- **Fôlego:** a GTABase cita um percurso de obstáculos depois de comer um pacote num contêiner laranja, à beira do Lake Tallaloko. Ainda não conferimos em outra fonte.

## Grau de certeza

- Alien (confirmado): três fontes descrevem os mesmos quatro avisos, e a ficha tem o selo confirmado.
- The Final Flush (provável): cinco fontes descrevem o mesmo começo e o mesmo prêmio. O lugar do fim está em conflito: três dizem Gloriana Key e uma diz Hamlet.
- Satã: a missão e a escopeta estão confirmadas. O aumento de vida, não.
- Mill Station (confirmado): seis fontes descrevem o lugar. Nenhuma diz em quanto a vida aumenta.
- Morango do Kyle (confirmado): GTA Playbook, KeenGamer e MetaForge descrevem o aumento.
- Projeto Rumba (confirmado): a maioria das fontes dá o foco ao terminar a simulação. Só a HeistAtlas diz que ele vem depois, no fim da história do José.

## Mais missões secretas

Veja o [localizador de missões e eventos](/gta-6/missoes-e-eventos/) e a categoria de [missões secretas](/gta-6/missoes-secretas/).

## Risco

Varia: a Mill Station tem guardas armados, e depois do alien aparecem agentes armados do lado de fora do laboratório. No trabalho do Kyle, roubar a van dá tiroteio e duas estrelas; pagar US$ 5.000 evita a briga.$j$, direct_answer = $j$Seis segredos do nosso guia aumentam um atributo para sempre em GTA 6. No Capítulo 1: The Final Flush (fôlego) e a droga experimental da Mill Station Radar Base (vida). No Capítulo 2: o resgate do alien (vida, fôlego e foco de uma vez), o morango mutante do Kyle (fôlego) e a luta contra Satã, em Port Gellhorn (vida, segundo os guias). No Capítulo 3: o Projeto Rumba (foco). A Fonte da Juventude de Capri não entra na lista: o efeito dela passa.$j$, progress_required = $j$Dois segredos saem no Capítulo 1, três no Capítulo 2 e um no Capítulo 3$j$, missable = $j$O do Kyle se perde se você recusar o morango. Dos outros, nenhuma fonte diz que se perdem$j$, location_text = $j$Grassrivers, Leonida Keys, Kelly County, Big Pine, Port Gellhorn e o norte de Watson Bay$j$, steps = $j$["Capítulo 1: faça The Final Flush. Escaneie o cartaz \\"Stop! Don't Flush\\" de um banheiro público (o de Corsair Key é o mais citado), responda TRUTH e encontre o Dr. Merle no Frank's Waffles, à noite.", "Capítulo 1: entre na Mill Station Radar Base, ao norte de Watson Bay, e tome a droga experimental da mesa ao lado da cadeira de paciente.", "Capítulo 2: depois da abdução por OVNI, resolva a nave e o laboratório subterrâneo do Southpoint Airfield e leve o alien para fora.", "Capítulo 2: de madrugada e sozinho, vá à casa amarela do norte de Port Gellhorn, siga os metaleiros e vença Satã.", "Capítulo 2: leia o cartaz \\"Pilot Wanted\\" no Starlet Motel, faça os dois trabalhos do Kyle e coma o morango que ele oferecer.", "Capítulo 3: termine os bunkers do presidente Russo, volte ao de Big Pine e sente na cadeira da TV em espiral para fazer o Projeto Rumba.", "Troque de personagem e repita o que der: na maioria, só quem termina ganha o aumento."]$j$::jsonb, common_mistakes = $j$["Contar a Fonte da Juventude de Capri como aumento permanente: ela enche as barras acima do normal só por um tempo.", "Ir com o parceiro: na casa do Inferno a garagem fica fechada, e o Dr. Merle só aparece para quem vai sozinho.", "Procurar o Dr. Merle de dia: o ícone do encontro aparece com cadeado. Volte à noite.", "Achar que o código do laboratório do alien é fixo: quatro fontes dizem que muda de jogador para jogador.", "Recusar o morango do Kyle: só o primeiro que ele oferece aumenta o fôlego para sempre."]$j$::jsonb, sources = $j$[{"nome": "GTABase: missões de aumento permanente de atributos", "url": "https://www.gtabase.com/pt/gta-6/articles/all-permanent-stat-boost-missions-in-gta-6", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "Red Bull: easter eggs", "url": "https://www.redbull.com/int-en/gta-6-easter-eggs", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GTA6MissionPassed: mapa de loot", "url": "https://gta6missionpassed.com/pages/loot", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "AOEAH: mais de 30 easter eggs", "url": "https://www.aoeah.com/news/4948--top-30-gta-6-best-easter-eggs--secrets-location--loot", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GTA Base: The Final Flush", "url": "https://www.gtabase.com/gta-6/strangers/the-final-flush", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GTA Boss: The Final Flush", "url": "https://www.gtaboss.gg/gta-6/guides/gta-6-final-flush", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "AltChar: fôlego permanente", "url": "https://www.altchar.com/guides/grand-theft-auto-6-how-to-permanently-boost-your-stamina-a4PE82k6cfLs", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GTA BOOM: Satã e a escopeta Hellspawn (jogado pelo autor)", "url": "https://www.gtaboom.com/how-to-find-and-beat-satan-in-gta-6-for-the-hellspawn-shotgun-98d3", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GAMINGbible: a missão secreta do Inferno", "url": "https://www.gamingbible.com/news/gta-6-secret-hell-mission-satan-location-rewards-623661-20261123", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "ShowGamer: Satã e a Hellspawn Comshot 12", "url": "https://showgamer.com/en/guides/8163-gta-6-gde-nayti-satanu-pobedit-bossa-i-poluchit-drobovik-hellspawn", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "Hold to Reset: Mill Station Radar Base", "url": "https://holdtoreset.com/how-to-find-the-mill-station-radar-base-and-get-the-experimental-drug-in-gta-6/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "Item Level: Mill Station Radar Base", "url": "https://itemlevel.net/gta-6-how-to-clear-mill-station-radar-base-all-key-valuables-locations-safe-code/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "Insider Gaming: Operações Ilegais", "url": "https://insider-gaming.com/all-illegal-operations-locations-key-valuables-in-gta-6/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GTA BOOM: Fonte da Juventude", "url": "https://www.gtaboom.com/where-to-find-the-fountain-of-youth-in-gta-6-0ccc", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "The Click: Fonte da Juventude", "url": "https://www.theclick.gg/gta-6-fountain-of-youth-location/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "IGGM (sobre o clipe da IGN): Fonte da Juventude", "url": "https://www.iggm.com/news/gta-6-fountain-of-youth-capri-stat-buffs", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GTA Playbook: missões do Kyle", "url": "https://gtaplaybook.com/gta6/answers/kyle/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "KeenGamer: missões do Kyle", "url": "https://www.keengamer.com/articles/guides/gta-6-kyle-mckittrick-red-hulk-questline-walkthrough/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "MetaForge: Kyle e o morango", "url": "https://metaforge.app/gta-6/gta-6-kyle-mckittrick-farm-collect-chemicals", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GameSpot: Project Rumba", "url": "https://www.gamespot.com/articles/gta-6-project-rumba-brainwash/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "HeistAtlas: Project Rumba", "url": "https://heistatlas.com/en/database/missions/project-rumba/", "tipo": "imprensa", "data": null, "nota": null}]$j$::jsonb, last_verified_on = '2026-12-27', updated_at = now() where id = 'gta6-missoes-que-aumentam-atributos';
update entries set body_md = replace(body_md, $j$com os 125 segredos, o pino no mapa e os vídeos de quem já fez, custa R$ 4,20, uma vez só. É o troco do jogo.$j$, $j$com todos os segredos do guia, o pino no mapa e os vídeos de quem já fez, custa R$ 4,20, uma vez só. Sim, 4,20. Entendedores entenderão. 😏 É o troco do jogo.$j$), updated_at = now() where id = 'gta6-g002';`,
  },
  {
    // Artigos das bicicletas Pedal Power e do fim do Capítulo 2 (27/12): o seed relê os arquivos; três páginas ganham os links.
    id: "164_artigos_bicicletas_e_capitulo_2",
    sql: `update entries set body_md = replace(body_md, '## Risco', '## E no resto do capítulo?

Veja [o que fazer antes do fim do Capítulo 2](/gta-6/dicas/antes-do-fim-do-capitulo-2/): o que some, o que passa adiante e as missões que travam.

## Risco'), updated_at = now() where id = 'gta6-starlet-motel-capitulo-2' and body_md not like '%antes-do-fim-do-capitulo-2%';
update entries set body_md = replace(body_md, '## Risco', '## O próximo ponto sem volta

Veja [o que fazer antes do fim do Capítulo 2](/gta-6/dicas/antes-do-fim-do-capitulo-2/).

## Risco'), updated_at = now() where id = 'gta6-antes-do-fim-do-capitulo-1' and body_md not like '%antes-do-fim-do-capitulo-2%';
update entries set body_md = replace(body_md, '- **Lugares:** marcos', '- **Bicicletas:** as [seis da coleção Pedal Power](/gta-6/veiculos/bicicletas-pedal-power/).
- **Lugares:** marcos'), updated_at = now() where id = 'gta6-waink' and body_md not like '%bicicletas-pedal-power%';`,
  },
  {
    // Segundo retrato do app de 27/12: furia-dragon-gate, placa-buckskin e 16 fichas alteradas, mais o Short do portal de Vice City (o seed relê os arquivos).
    id: "165_retrato_do_app_27_12_b",
    sql: `select 1;`,
  },
  {
    // Artigos do fim do Capítulo 3 e dos relógios de luxo (28/12): o seed relê os arquivos; duas páginas ganham os links.
    id: "166_artigos_capitulo_3_e_relogios",
    sql: `update entries set body_md = replace(body_md, '## Risco', '## O próximo ponto sem volta

Veja [o que fazer antes do fim do Capítulo 3](/gta-6/dicas/antes-do-fim-do-capitulo-3/).

## Risco'), updated_at = now() where id = 'gta6-antes-do-fim-do-capitulo-2' and body_md not like '%antes-do-fim-do-capitulo-3%';
update entries set body_md = replace(body_md, ' e os de avançar e parar o tempo.', ' e os de avançar e parar o tempo. As setas destes dois já aparecem na GTABase e no TechTudo, que não são fontes independentes: estão no artigo dos [relógios de luxo](/gta-6/armas-e-itens/relogios-de-luxo/), que liberam os dois.'), updated_at = now() where id = 'gta6-cheats-e-codigos' and body_md not like '%relogios-de-luxo%';`,
  },
  {
    // O colar da Lucia depois do Capítulo 2 (28/12): uma origem só, dita no texto.
    id: "167_colar_da_lucia_no_capitulo_3",
    sql: `update entries set body_md = replace(body_md, 'Nenhuma fonte que lemos diz que o colar se perde de vez se você não pagar.', '### Não pagou? Dá para tentar depois

A Insider Gaming diz que o colar pode estar na recepção no Capítulo 3. É uma fonte só, então pagar a Linda antes ainda é o mais seguro.

- A polícia ocupa o motel em quase todo o Capítulo 3. Entre na recepção sem ser visto.
- Atrás do balcão, vá ao escritório e arrombe a caixa trancada.
- Dentro há dinheiro e joias. Se você já pagou a dívida, as joias não são o colar.'), sources = sources || '[{"nome": "Insider Gaming: voltar ao Starlet Motel depois do Capítulo 2", "url": "https://insider-gaming.com/starlet-motel-gta-6/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "Critical Hits: voltar ao Starlet depois do Capítulo 2", "url": "https://criticalhits.com.br/dicas/gta-6-o-que-acontece-ao-voltar-ao-starlet-hotel-depois-do-capitulo-2/", "tipo": "imprensa", "data": null, "nota": "Repete a apuração da Insider Gaming; conta como a mesma origem."}]'::jsonb, last_verified_on = '2026-12-28', updated_at = now() where id = 'gta6-starlet-motel-capitulo-2' and body_md not like '%Insider Gaming%';
update entries set body_md = replace(replace(body_md, '- Quanto do motel fica aberto depois. O IGN Brasil diz que dá para visitar; a Beebom e a GTABase dizem que o interior fecha.
- Se dá para recuperar o colar depois da mudança.', '- Quanto do motel fica aberto depois. O IGN Brasil diz que dá para visitar; a Beebom e a GTABase dizem que o interior fecha. A Insider Gaming diz que o quarto fecha de vez, mas dá para entrar escondido na recepção.
- Se o colar da Lucia fica mesmo lá. Só a Insider Gaming diz que ele pode estar na caixa trancada do escritório, para quem não pagou a Linda. O passo a passo está no [guia do Starlet Motel](/gta-6/missoes-secretas/starlet-motel-o-que-fazer-antes-de-sair-capitulo-2/).'), '| Colar da Lucia | Pague a Linda cedo: a conta sobe |', '| Colar da Lucia | Pague a Linda cedo: a conta sobe. Depois da mudança, reaver é incerto |'), sources = sources || '[{"nome": "Insider Gaming: voltar ao Starlet Motel depois do Capítulo 2", "url": "https://insider-gaming.com/starlet-motel-gta-6/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "Critical Hits: voltar ao Starlet depois do Capítulo 2", "url": "https://criticalhits.com.br/dicas/gta-6-o-que-acontece-ao-voltar-ao-starlet-hotel-depois-do-capitulo-2/", "tipo": "imprensa", "data": null, "nota": "Repete a apuração da Insider Gaming; conta como a mesma origem."}]'::jsonb, last_verified_on = '2026-12-28', updated_at = now() where id = 'gta6-antes-do-fim-do-capitulo-2' and body_md not like '%Insider Gaming%';`,
  },
  {
    // Retrato do app de 28/12: 5 fichas novas e 10 alteradas (o seed relê os arquivos).
    id: "168_retrato_do_app_28_12",
    sql: `select 1;`,
  },
  {
    // Artigos do fim do Capítulo 4 e das melhores motos (28/12): o seed relê os arquivos; três páginas ganham os links.
    id: "169_artigos_capitulo_4_e_motos",
    sql: `update entries set body_md = replace(body_md, '## Risco', '## O próximo ponto sem volta

Veja [o que fazer antes do fim do Capítulo 4](/gta-6/dicas/antes-do-fim-do-capitulo-4/).

## Risco'), updated_at = now() where id = 'gta6-antes-do-fim-do-capitulo-3' and body_md not like '%antes-do-fim-do-capitulo-4%';
update entries set body_md = replace(body_md, '## Risco', '## Até quando dá para fazer

Antes de começar a missão Cabo de guerra (Power Play). Veja [tudo o que some no Capítulo 4](/gta-6/dicas/antes-do-fim-do-capitulo-4/).

## Risco'), updated_at = now() where id = 'gta6-bad-driver-felipe' and body_md not like '%antes-do-fim-do-capitulo-4%';
update entries set body_md = replace(body_md, '## O que ainda não se sabe', '## Quer motor?

Veja as [melhores motos do GTA 6 e onde achar cada uma](/gta-6/veiculos/melhores-motos/).

## O que ainda não se sabe'), updated_at = now() where id = 'gta6-bicicletas-pedal-power' and body_md not like '%melhores-motos%';`,
  },
  {
    // Artigos dos animais do Snapmatic e das corridas de rua (29/12): o seed relê os arquivos; quatro páginas ganham os links.
    id: "170_artigos_animais_e_corridas",
    sql: `update entries set body_md = replace(body_md, '## Risco', '## Prefere caçar?

Veja [onde achar os 9 animais do Snapmatic](/gta-6/dicas/animais-do-snapmatic/).

## Risco'), updated_at = now() where id = 'gta6-pesca' and body_md not like '%animais-do-snapmatic%';
update entries set body_md = replace(body_md, '## Risco', '## Foco na caça

Ele mostra o rastro e o contorno dos bichos. Veja [onde achar os 9 animais do Snapmatic](/gta-6/dicas/animais-do-snapmatic/).

## Risco'), updated_at = now() where id = 'gta6-modo-foco' and body_md not like '%animais-do-snapmatic%';
update entries set body_md = replace(body_md, '## O que ainda não se sabe', '## Onde correr com ela

Veja [onde ficam as corridas do GTA 6 e como liberar](/gta-6/dicas/corridas-de-rua/).

## O que ainda não se sabe'), updated_at = now() where id = 'gta6-melhores-motos' and body_md not like '%corridas-de-rua%';
update entries set body_md = replace(body_md, '## O próximo ponto sem volta', '## Corridas de rua

Elas abrem neste capítulo. Veja [onde ficam e como ganhar](/gta-6/dicas/corridas-de-rua/).

## O próximo ponto sem volta'), updated_at = now() where id = 'gta6-antes-do-fim-do-capitulo-3' and body_md not like '%corridas-de-rua%';`,
  },
  {
    // Artigos dos 100% e da Status Auto Imports; artigo de garagens com a lista de 21 (29/12). O seed relê os arquivos.
    id: "171_artigos_100_e_status_auto",
    sql: `update entries set body_md = replace(body_md, 'o Kamacho vai melhor na terra.', 'o Kamacho vai melhor na terra. Veja [os cinco lado a lado](/gta-6/veiculos/carro-gratis-status-auto-imports/).'), updated_at = now() where id = 'gta6-antes-do-fim-do-capitulo-4' and body_md not like '%carro-gratis-status-auto-imports%';
update entries set body_md = replace(body_md, '## Leia também
', '## Leia também

- [Como fazer 100%: a lista do que falta](/gta-6/dicas/como-fazer-100/)
- [Qual carro grátis escolher na Status Auto Imports](/gta-6/veiculos/carro-gratis-status-auto-imports/)'), updated_at = now() where id = 'gta6-corridas-de-rua' and body_md not like '%como-fazer-100%';
update entries set body_md = replace(body_md, 'As 42 de ouro são obrigatórias para os 100%.', 'As 42 de ouro são obrigatórias para [os 100%](/gta-6/dicas/como-fazer-100/).'), updated_at = now() where id = 'gta6-estande-de-tiro' and body_md not like '%como-fazer-100%';
update entries set body_md = replace(body_md, 'contam nos Estilos Descobertos.', 'contam nos Estilos Descobertos. Veja [a lista dos 100%](/gta-6/dicas/como-fazer-100/).'), updated_at = now() where id = 'gta6-relogios-de-luxo' and body_md not like '%como-fazer-100%';
update entries set body_md = replace(body_md, '## Risco', '## Para os 100%

As 15 listas do Bret e 100 animais estudados entram na conta. Veja [a lista completa](/gta-6/dicas/como-fazer-100/).

## Risco'), updated_at = now() where id = 'gta6-animais-do-snapmatic' and body_md not like '%como-fazer-100%';
update entries set body_md = replace(body_md, '(/gta-6/veiculos/growler/)', '(/gta-6/veiculos/growler-rosa-da-vanessa/)'), updated_at = now() where id = 'gta6-garagens' and body_md not like '%growler-rosa-da-vanessa%';
update entries set body_md = replace(body_md, '| Company Cars, Capítulo 4 |', '| [Company Cars](/gta-6/veiculos/carro-gratis-status-auto-imports/), Capítulo 4 |'), updated_at = now() where id = 'gta6-garagens' and body_md not like '%carro-gratis-status-auto-imports%';
update entries set body_md = replace(body_md, '- Total de garagens no mapa: uma fonte diz 14, outra 15.', '- Total de garagens: a GTABase lista 21, com 25 vagas. Fontes mais antigas falavam em 14 ou 15.'), updated_at = now() where id = 'gta6-garagens' and body_md not like '%a GTABase lista 21%';
update entries set body_md = replace(body_md, '

## Garagens de edições especiais', '
- **Diablo Roofing Garage, em Salton:** prêmio de quem escaneia as 112 artes de rua Ahol com o [WAiNK](/gta-6/dicas/waink/). Traz o Ahol Blista e US$ 25.000. A última arte só abre no Capítulo 2, segundo a GTABase.

## Garagens de edições especiais'), updated_at = now() where id = 'gta6-garagens' and body_md not like '%Diablo Roofing%';
update entries set faq = replace(faq::text, 'Oito à venda e quatro grátis da história. Somando as secretas e as de edições especiais, as fontes falam em 14 ou 15 no mapa.', 'São 21: oito à venda, quatro grátis da história, seis que vêm de segredos e três de edições especiais. Juntas, têm 25 vagas.')::jsonb, last_verified_on = '2026-12-29', updated_at = now() where id = 'gta6-garagens';
update entries set sources = sources || '[{"nome": "GTABase: mapa das 21 garagens", "url": "https://www.gtabase.com/gta-6/map/?feature=garages", "tipo": "imprensa", "data": null, "nota": null}]'::jsonb where id = 'gta6-garagens' and sources::text not like '%feature=garages%';`,
  },
  {
    // Artigos das corridas de drone e das artes Ahol (29/12): o seed relê os arquivos; quatro páginas ganham os links.
    id: "172_artigos_drones_e_ahol",
    sql: `update entries set body_md = replace(body_md, '- as 42 medalhas de ouro no tiro e as 42 provas de drone;', '- as 42 medalhas de ouro no tiro e as 42 [provas de drone](/gta-6/dicas/corridas-de-drone/);'), updated_at = now() where id = 'gta6-como-fazer-100' and body_md not like '%corridas-de-drone%';
update entries set body_md = replace(body_md, 'dobrões de ouro e artes de rua Ahol', 'dobrões de ouro e [artes de rua Ahol](/gta-6/veiculos/artes-de-rua-ahol/)'), updated_at = now() where id = 'gta6-como-fazer-100' and body_md not like '%artes-de-rua-ahol%';
update entries set body_md = replace(body_md, 'prêmio de quem escaneia as 112 artes de rua Ahol com o [WAiNK](/gta-6/dicas/waink/).', 'prêmio de quem escaneia as [112 artes de rua Ahol](/gta-6/veiculos/artes-de-rua-ahol/) com o [WAiNK](/gta-6/dicas/waink/).'), updated_at = now() where id = 'gta6-garagens' and body_md not like '%artes-de-rua-ahol%';
update entries set body_md = replace(body_md, '- **No Flusher Tags:**', '- **Artes de rua Ahol:** são [112, por bairro](/gta-6/veiculos/artes-de-rua-ahol/), e dão um carro único. Têm contador próprio.
- **No Flusher Tags:**'), updated_at = now() where id = 'gta6-waink' and body_md not like '%artes-de-rua-ahol%';
update entries set body_md = replace(body_md, '## Leia também
', '## Leia também

- [Corridas de drone: os 14 locais e os tempos](/gta-6/dicas/corridas-de-drone/)'), updated_at = now() where id = 'gta6-corridas-de-rua' and body_md not like '%corridas-de-drone%';`,
  },
  {
    // Retrato do app de 29/12: 3 fichas novas e 40 alteradas (o seed relê os arquivos); o artigo dos 100% aponta para as revistas de estilo.
    id: "173_retrato_do_app_29_12",
    sql: `update entries set body_md = replace(body_md, '[relógios de luxo, que contam como estilos](/gta-6/armas-e-itens/relogios-de-luxo/)', '[revistas de estilo](/gta-6/easter-eggs/revistas-estilo/), [relógios de luxo, que contam como estilos](/gta-6/armas-e-itens/relogios-de-luxo/)'), updated_at = now() where id = 'gta6-como-fazer-100' and body_md not like '%revistas-estilo%';`,
  },
  {
    // Seis Shorts do próprio canal ligados às fichas (29/12): só o seed relê tip-videos.json.
    id: "174_shorts_de_29_12",
    sql: `select 1;`,
  },
  {
    // Short do canal na ficha da casa dos recém-casados (29/12): só o seed relê tip-videos.json.
    id: "175_short_recem_casados",
    sql: `select 1;`,
  },
  {
    // Retrato do app de 29/12 (tarde): 1 ficha nova e 15 alteradas; só o seed relê os arquivos.
    id: "176_retrato_do_app_29_12_tarde",
    sql: `select 1;`,
  },
  {
    // Artigos: cabelos e barbas; roupas secretas. Links de volta em três artigos já no banco.
    id: "177_artigos_cabelos_e_roupas",
    sql: `
      update entries set body_md = replace(body_md, '(/gta-6/dicas/aplicativos-do-celular/).', '(/gta-6/dicas/aplicativos-do-celular/). Para mudar o visual, veja [como trocar cabelo e barba](/gta-6/dicas/cabelos-e-barbas/) e [as roupas secretas](/gta-6/dicas/roupas-secretas/).'), updated_at = now() where id = 'gta6-como-fugir-da-policia' and body_md not like '%/gta-6/dicas/roupas-secretas/%';
      update entries set body_md = replace(body_md, '- O crédito da descoberta é disputado entre alguns criadores de vídeo.', '- O crédito da descoberta é disputado entre alguns criadores de vídeo.' || chr(10) || '- Tem mais peça escondida em [roupas secretas: onde achar cada uma](/gta-6/dicas/roupas-secretas/).'), updated_at = now() where id = 'gta6-bones-mario' and body_md not like '%/gta-6/dicas/roupas-secretas/%';
      update entries set body_md = replace(body_md, '(/gta-6/dicas/antes-do-fim-do-capitulo-2/).', '(/gta-6/dicas/antes-do-fim-do-capitulo-2/). Para as peças que somem cedo, veja [as roupas secretas](/gta-6/dicas/roupas-secretas/).'), updated_at = now() where id = 'gta6-antes-do-fim-do-capitulo-1' and body_md not like '%/gta-6/dicas/roupas-secretas/%';
    `,
  },
  {
    // Shorts do canal nas fichas do gato fantasma e da casa pintada; só o seed relê os arquivos.
    id: "178_shorts_gato_e_casa_pintada",
    sql: `select 1;`,
  },
  {
    // Artigo do Batmóvel e link de volta em carros à prova de balas.
    id: "179_artigo_batmovel",
    sql: `
      update entries set body_md = replace(body_md, 'vale pela velocidade, não pela proteção.', 'vale pela velocidade, não pela proteção. É também a base do [Batmóvel](/gta-6/veiculos/batmovel/).'), updated_at = now() where id = 'gta6-carros-a-prova-de-balas' and body_md not like '%/gta-6/veiculos/batmovel/%';
    `,
  },
  {
    // A origem da compra era gravada como texto dentro do jsonb (faltava o ::text::jsonb) e o painel lia vazio. Recupera o que já existe.
    id: "180_origem_da_compra_legivel",
    sql: `
      update orders set attribution = (attribution #>> '{}')::jsonb where jsonb_typeof(attribution) = 'string';
    `,
  },
  {
    // Shorts próprios nas fichas vitello e flusher: só o seed relê tip-videos.json.
    id: "181_shorts_vitello_flusher",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha animais-mutantes: só o seed relê tip-videos.json.
    id: "182_short_proprio_animais_mutantes",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha russo: só o seed relê tip-videos.json.
    id: "183_short_proprio_russo",
    sql: `select 1;`,
  },
  {
    // Artigos das tatuagens secretas e dos saltos BASE, com links de volta em cabelos e barbas e em como fazer 100%.
    id: "184_artigos_tatuagens_e_base_jump",
    sql: `
      update entries set body_md = replace(body_md, '- [Roupas secretas: onde achar cada uma](/gta-6/dicas/roupas-secretas/)', '- [Tatuagens secretas: as 17 revistas](/gta-6/dicas/tatuagens-secretas/)' || chr(10) || '- [Roupas secretas: onde achar cada uma](/gta-6/dicas/roupas-secretas/)'), updated_at = now() where id = 'gta6-cabelos-e-barbas' and body_md not like '%/gta-6/dicas/tatuagens-secretas/%';
      update entries set body_md = replace(body_md, '[revistas de estilo](/gta-6/easter-eggs/revistas-estilo/),', '[revistas de estilo](/gta-6/easter-eggs/revistas-estilo/), [revistas de tatuagem](/gta-6/dicas/tatuagens-secretas/),'), updated_at = now() where id = 'gta6-como-fazer-100' and body_md not like '%/gta-6/dicas/tatuagens-secretas/%';
      update entries set body_md = replace(body_md, '5. **No fim:** acrobacias, drones e desafios.', '5. **No fim:** acrobacias, como os [25 saltos BASE](/gta-6/dicas/base-jump/), drones e desafios.'), updated_at = now() where id = 'gta6-como-fazer-100' and body_md not like '%/gta-6/dicas/base-jump/%';
    `,
  },
  {
    // Short do próprio canal na ficha brooks: só o seed relê tip-videos.json.
    id: "185_short_proprio_brooks",
    sql: `select 1;`,
  },
  {
    // Conversão da página do app, pedido do dono em 30/12/2026. Só a contagem por dia, etapa e origem; "criado_em" diz quando a conta começou.
    id: "186_conversao_do_app",
    sql: `
create table if not exists funil_app (
  dia date not null,
  etapa text not null check (etapa in ('visita','formulario','comprar')),
  source text not null default '',
  medium text not null default '',
  campaign text not null default '',
  total int not null default 0,
  criado_em timestamptz not null default now(),
  primary key (dia, etapa, source, medium, campaign)
);
`,
  },
  {
    // Short do próprio canal na ficha ej-k17: só o seed relê tip-videos.json.
    id: "187_short_proprio_ej_k17",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha revista-1159: só o seed relê tip-videos.json.
    id: "188_short_proprio_revista_1159",
    sql: `select 1;`,
  },
  {
    // Retrato do app de 30/12: 6 fichas novas e 49 alteradas, sem anotação interna no texto; só o seed relê os arquivos.
    id: "189_retrato_do_app_30_12",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha delegacia-hamlet: só o seed relê tip-videos.json.
    id: "190_short_proprio_delegacia_hamlet",
    sql: `select 1;`,
  },
  {
    // Códigos de cofre da Carta Vanessa (7869) e da Covgari (0502, só na dica do Yasmani), com o "pode" do dono em 30/12/2026.
    id: "191_codigos_vanessa_e_covgari",
    sql: `
      update entries set direct_answer = $s$A carta dourada da Vanessa, da coleção das dançarinas do Jack of Hearts, fica no cofre da sala dos fundos da loja de bebidas Uncle Jack's Liquor, em Bayside (Vice City). O código do cofre é 7869. Recompensa: carta colecionável.$s$, location_text = $s$Loja Uncle Jack's Liquor, na esquina da Velo Fino Dr com a Catalan Blvd, em Bayside, a poucos metros a leste do apartamento de Vice City$s$, steps = $s$["Vá à Uncle Jack's Liquor de Bayside, na esquina da Velo Fino Dr com a Catalan Blvd.", "Entre pela porta dos fundos, não pela frente. Uma fonte abre com a ferramenta do Yasmani; outra não cita ferramenta nenhuma.", "No corredor, vire na primeira à esquerda até as duas portas brancas e entre na da direita.", "O cofre fica no canto direito da sala. Digite 7869 e pegue a carta e o dinheiro."]$s$::jsonb, body_md = $s$## Códigos

- **7869**: Cofre da sala dos fundos da Uncle Jack's Liquor de Bayside

Os códigos valem o que vale o selo desta ficha: confira o selo antes de atravessar o mapa.

## Bom saber

- O código 7869 é o mesmo na PowerPyx, na ActuGaming, na GamingDeputy, na LibertyCity e na PatchCrazy.
- Pistas do código, segundo a GamingDeputy: o 7 está num banquinho, junto de um par de saltos azuis, e os outros três números vêm de pistas na parede direita da sala.
- A Vanessa tem três cartas: bronze (nº 28), prata (nº 29) e ouro (nº 30). A prateada fica no alto de um prédio de Salton, e as fontes divergem sobre qual.
- A coleção tem 36 cartas: 12 dançarinas, com 3 cartas cada.
- Nenhuma fonte diz por quanto a carta é vendida.
- Veja a [coleção completa do Jack of Hearts](/gta-6/armas-e-itens/cartas-jack-of-hearts/).$s$, seo_description = $s$A carta dourada da Vanessa fica no cofre da Uncle Jack's Liquor, em Bayside. Código 7869, o caminho pela porta dos fundos e a coleção Jack of Hearts.$s$, sources = $s$[{"nome": "KeenGamer: todas as cartas colecionáveis", "url": "https://www.keengamer.com/articles/guides/all-collectible-cards-in-gta-6-locations-sets-prices-and-rewards/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "The Click: cartas do Jack of Hearts", "url": "https://www.theclick.gg/?p=126419", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GTABoss: cartas colecionáveis", "url": "https://www.gtaboss.gg/gta-6/collectibles/collectible-cards", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "LibertyCity: caixa com carta na loja", "url": "https://libertycity.net/map/gta6/3653-lockbox-may-hold-a-card.html", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GTABoss: Uncle Jack's Liquor, Bayside", "url": "https://www.gtaboss.gg/gta-6/map/liquor-stores-uncle-jack-s-liquor-bayside", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GTA 6 - All 36 Jack of Hearts Dancers Card Locations", "url": "https://www.youtube.com/watch?v=LTbw8B0DQHA", "tipo": "video", "data": null, "nota": "Em inglês"}, {"nome": "PowerPyx: cartas das dançarinas do Jack of Hearts", "url": "https://powerpyx.com/gta-6-jack-of-hearts-dancers-collectible-card-set-locations", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "ActuGaming: cartas do Jack of Hearts (em francês)", "url": "https://www.actugaming.net/?p=833993", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GamingDeputy: código do cofre da Uncle Jack's Liquor (em francês)", "url": "https://www.gamingdeputy.com/france/gta-6-code-coffre-uncle-jacks-liquor-bayside/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "LibertyCity: cofre 'Stormy' (7869) no mapa", "url": "https://libertycity.net/map/gta6/4592-safe-stormy.html", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "PatchCrazy: cofre da Uncle Jack's Liquor de Bayside", "url": "https://patchcrazy.co.uk/uncle-jacks-liquor-bayside-safe-code-location-gta-6/", "tipo": "imprensa", "data": null, "nota": null}]$s$::jsonb, last_verified_on = $s$2026-12-30$s$, updated_at = now() where id = 'gta6-carta-vanessa-dourada';
      update entries set direct_answer = $s$Joalheria pequena e de alto padrão no Decor District, em Vice-Dale: é a mais ao norte do grupo, em frente ao Leaf Links, perto da Blanc & Giroux e da Roval. O código do cofre é 0502 só na dica do Yasmani, Steal the Crowex Watch; no roubo livre ele muda a cada vez. O jogo estima de US$ 14 mil a 25 mil em joias.$s$, location_text = $s$Covgari, na Decor Plaza, Decor District (Vice-Dale): a mais ao norte das três joalherias, em frente ao Leaf Links, entre a Robinsons Bakery e a Sipster$s$, steps = $s$["Estacione na via principal, perto da entrada, e cubra o rosto antes de entrar pela porta da frente.", "Contenha os guardas (dois na frente; uma fonte viu um terceiro ao lado da porta branca) e renda os funcionários.", "Abra a porta branca atrás do balcão com a Snap Gun ou arrombando. Logo na entrada da sala dos fundos, desligue o alarme.", "No cofre, digite 0502 se estiver na dica Steal the Crowex Watch, do Yasmani. No roubo livre o código muda: ameace o atendente ou procure o código anotado na loja.", "Quebre as vitrines, pegue as joias, fuja da polícia e venda num receptador."]$s$::jsonb, body_md = $s$## Códigos

- **0502**: Cofre da sala dos fundos, só na dica do Yasmani (Steal the Crowex Watch). No roubo livre o código muda a cada vez

Os códigos valem o que vale o selo desta ficha: confira o selo antes de atravessar o mapa.

## Bom saber

- O 0502 foi digitado no jogo pela GTA BOOM e pela MetaForge, e aparece nas Notas do celular durante a dica. O 5200 que circula não tem apoio em outra fonte.
- O relógio Crowex cai numa das três joalherias do distrito: a GTA BOOM achou aqui, a MetaForge não.
- O valor de US$ 14 mil a 25 mil é a estimativa do cartão do mapa, não uma venda testada.
- Depois do roubo a loja paga bem menos e se recompõe em alguns dias de jogo.
- Marcador verde-escuro no mapa quer dizer que falta terminar a sala dos fundos.
- Veja as vizinhas [Blanc & Giroux e Roval](/gta-6/dinheiro/joalherias-blanc-giroux-e-roval/).

## Risco

Médio: guardas armados e polícia se o alarme tocar.$s$, seo_description = $s$Covgari, no Decor District: código 0502 na dica do Yasmani, como abrir o cofre no roubo livre e quanto rende (US$ 14 mil a 25 mil em joias).$s$, sources = $s$[{"nome": "GTABase: mapa de roubos de joalheria", "url": "https://www.gtabase.com/gta-6/map/?feature=smash-n-grab", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GAMES.GG: guia das joalherias", "url": "https://games.gg/grand-theft-auto-vi/guides/grand-theft-auto-6-jewelry-stores-guide-locations-codes/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "MeowDB: roubos de GTA 6", "url": "https://meowdb.com/gta6/robberies", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "MetaForge: guia de roubos", "url": "https://metaforge.app/gta-6/gta-6-robberies-heists-guide", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GTA 6: Covgari Jewelry Robbery Safe Location & Loot", "url": "https://www.youtube.com/watch?v=InzO8DdeUf4", "tipo": "video", "data": null, "nota": "Em inglês"}, {"nome": "KeenGamer: as 20 joalherias", "url": "https://www.keengamer.com/articles/guides/all-20-jewelry-store-locations-in-gta-6/", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GTA BOOM: Steal the Crowex Watch (testado)", "url": "https://www.gtaboom.com/gta-6-steal-the-crowex-watch-yasmani-robbery-acd4", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "MetaForge: Steal the Crowex Watch (testado)", "url": "https://metaforge.app/gta-6/gta-6-steal-the-crowex-watch", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "GTA Boss: códigos de cofre", "url": "https://www.gtaboss.gg/gta-6/guides/gta-6-safe-codes", "tipo": "imprensa", "data": null, "nota": null}, {"nome": "Magic Game World: Covgari, Roval e Blanc & Giroux", "url": "https://www.magicgameworld.com/gta-6-how-to-tell-covgari-roval-and-blanc-giroux-apart-in-the-decor-district/", "tipo": "imprensa", "data": null, "nota": null}]$s$::jsonb, last_verified_on = $s$2026-12-30$s$, updated_at = now() where id = 'gta6-covgari';
    `,
  },
  {
    // Short do próprio canal nas fichas freddie e flusher: só o seed relê tip-videos.json.
    id: "192_shorts_proprios_freddie_e_flusher",
    sql: `select 1;`,
  },
  {
    // Ficha nova da Van Canarinho (pedido do dono em 30/12/2026) com o Short do canal: o seed relê os arquivos.
    id: "193_van_canarinho",
    sql: `select 1;`,
  },
  {
    // A Van Canarinho entrou no app (id van-canarinho) em 30/12/2026: liga as duas e o Short vira a capa "Assistir no app".
    id: "194_van_canarinho_app_ref",
    sql: `update entries set app_ref = 'van-canarinho' where id = 'gta6-van-canarinho' and app_ref is null;`,
  },
  {
    // Short do próprio canal na ficha bloodless-jugular: só o seed relê tip-videos.json.
    id: "195_short_proprio_bloodless_jugular",
    sql: `select 1;`,
  },
  {
    // Artigos do fim do Capítulo 5 e do pós-jogo (31/12): o seed relê os arquivos; quatro páginas ganham os links.
    id: "196_artigos_capitulo_5_e_depois_de_zerar",
    sql: `update entries set body_md = replace(body_md, '## Os outros capítulos

', '## Os outros capítulos

O próximo ponto sem volta é o último: veja [o que fazer antes do fim do Capítulo 5](/gta-6/dicas/antes-do-fim-do-capitulo-5/).

'), updated_at = now() where id = 'gta6-antes-do-fim-do-capitulo-4' and body_md not like '%antes-do-fim-do-capitulo-5%';
update entries set body_md = replace(body_md, '## Onde as fontes divergem', '## Antes e depois do final

- [O que deixar pronto antes do fim do Capítulo 5](/gta-6/dicas/antes-do-fim-do-capitulo-5/)
- [O que fazer depois de zerar](/gta-6/dicas/depois-de-zerar/)

## Onde as fontes divergem'), updated_at = now() where id = 'gta6-finais' and body_md not like '%antes-do-fim-do-capitulo-5%';
update entries set body_md = replace(body_md, '## Leia também

', '## Leia também

- [O que fazer depois de zerar o jogo](/gta-6/dicas/depois-de-zerar/)
'), updated_at = now() where id = 'gta6-como-fazer-100' and body_md not like '%dicas/depois-de-zerar%';
update entries set body_md = replace(body_md, '## Os 21 cheats com sequência confirmada', 'Acabou a história agora? Veja [o que fazer depois de zerar](/gta-6/dicas/depois-de-zerar/).

## Os 21 cheats com sequência confirmada'), updated_at = now() where id = 'gta6-cheats-e-codigos' and body_md not like '%dicas/depois-de-zerar%';`,
  },
  {
    // Retrato do app de 31/12: 1 ficha nova (muckspreader-bandito) e as alteradas; só o seed relê os arquivos.
    id: "197_retrato_do_app_31_12",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha muckspreader-bandito: só o seed relê tip-videos.json.
    id: "198_short_proprio_muckspreader_bandito",
    sql: `select 1;`,
  },
  {
    // Retrato do app de 01/01/2027: 6 fichas novas e 9 alteradas; só o seed relê os arquivos.
    id: "199_retrato_do_app_01_01",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha fonte-juventude: só o seed relê tip-videos.json.
    id: "200_short_proprio_fonte_juventude",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha sneaker: só o seed relê tip-videos.json.
    id: "201_short_proprio_sneaker",
    sql: `select 1;`,
  },
  {
    // Artigos dos contêineres SCOOP e dos 22 bancos (01/01/2027): o seed relê os arquivos; quatro páginas ganham os links.
    id: "202_artigos_scoop_e_22_bancos",
    sql: `update entries set body_md = replace(body_md, 'com o trator que fica ali. Registro: US$ 2.600.', 'com o trator que fica ali. Registro: US$ 2.600. Há outras seis motos e quadriciclos assim nos [contêineres SCOOP](/gta-6/veiculos/carros-nos-conteineres-scoop/).'), updated_at = now() where id = 'gta6-melhores-motos' and body_md not like '%carros-nos-conteineres-scoop%';
update entries set body_md = replace(body_md, 'os 22 bancos,', 'os [22 bancos](/gta-6/dinheiro/22-bancos-onde-ficam/),'), updated_at = now() where id = 'gta6-como-fazer-100' and body_md not like '%22-bancos-onde-ficam%';
update entries set body_md = replace(body_md, 'O que mais paga é o [Lombank de Downtown](/gta-6/dinheiro/lombank-downtown/).', 'O que mais paga é o [Lombank de Downtown](/gta-6/dinheiro/lombank-downtown/). Veja [os 22 bancos e quanto pagam](/gta-6/dinheiro/22-bancos-onde-ficam/).'), updated_at = now() where id = 'gta6-antes-do-fim-do-capitulo-4' and body_md not like '%22-bancos-onde-ficam%';
update entries set body_md = replace(body_md, 'são os 22 dos 100%.', 'são os [22 bancos](/gta-6/dinheiro/22-bancos-onde-ficam/) dos 100%.'), updated_at = now() where id = 'gta6-depois-de-zerar' and body_md not like '%22-bancos-onde-ficam%';`,
  },
  {
    // Artigos das operações de gangue e das lojas de empréstimo (01/01/2027): o seed relê os arquivos. Corrige a conta de Ocean Beach nos 22 bancos (são 4) e liga três páginas.
    id: "203_artigos_gangues_e_emprestimo",
    sql: `update entries set body_md = replace(body_md, 'Cinco deles estão em Ocean Beach.', 'Quatro deles estão em Ocean Beach.'), updated_at = now() where id = 'gta6-22-bancos' and body_md not like '%Quatro deles estão em Ocean Beach%';
update entries set body_md = replace(body_md, 'depois que você rouba duas lojas de empréstimo.', 'depois que você rouba duas [lojas de empréstimo](/gta-6/dinheiro/lojas-de-emprestimo-e-carro-forte/).'), updated_at = now() where id = 'gta6-22-bancos' and body_md not like '%lojas-de-emprestimo-e-carro-forte%';
update entries set body_md = replace(body_md, '- as 39 operações de gangue, os', '- as [39 operações de gangue](/gta-6/dinheiro/operacoes-de-gangue/), os'), updated_at = now() where id = 'gta6-como-fazer-100' and body_md not like '%/operacoes-de-gangue/%';
update entries set body_md = replace(body_md, 'as 7 lojas de empréstimo e as 8', 'as 7 [lojas de empréstimo](/gta-6/dinheiro/lojas-de-emprestimo-e-carro-forte/) e as 8'), updated_at = now() where id = 'gta6-como-fazer-100' and body_md not like '%lojas-de-emprestimo-e-carro-forte%';
update entries set body_md = replace(body_md, '- **39 operações de gangue:** além', '- **[39 operações de gangue](/gta-6/dinheiro/operacoes-de-gangue/):** além'), updated_at = now() where id = 'gta6-depois-de-zerar' and body_md not like '%/operacoes-de-gangue/%';`,
  },
  {
    // Short do próprio canal na ficha chatfield: só o seed relê tip-videos.json.
    id: "204_short_proprio_chatfield",
    sql: `select 1;`,
  },
  {
    // Retrato do app de 01/01/2027, segunda rodada: 4 fichas novas e 28 alteradas; só o seed relê os arquivos.
    id: "205_retrato_do_app_01_01_b",
    sql: `select 1;`,
  },
  {
    // Lembrete de Pix vencido: guarda quando saiu, para cada pessoa receber uma vez só.
    id: "206_lembrete_pix",
    sql: `alter table orders add column if not exists pix_reminder_at timestamptz;`,
  },
  {
    // E-mail semanal para quem comprou: quem recebeu cada edição (com o link de saída) e quem saiu da lista.
    id: "207_email_semanal",
    sql: `
create table if not exists email_sends (
  edition text not null,
  email text not null,
  token text not null unique,
  sent_at timestamptz not null default now(),
  primary key (edition, email)
);
create table if not exists email_optouts (
  email text primary key,
  created_at timestamptz not null default now()
);
`,
  },
  {
    // Artigos das 35 joalherias e penhores e dos Estranhos e Doidos (01/01/2027): o seed relê os arquivos. Liga os 100% e o depois de zerar.
    id: "208_artigos_joalherias_e_estranhos",
    sql: `update entries set body_md = replace(body_md, '| Joalherias e penhores | 34 | 35 |', '| [Joalherias e penhores](/gta-6/dinheiro/joalherias-e-lojas-de-penhores/) | 34 | 35 |'), updated_at = now() where id = 'gta6-como-fazer-100' and body_md not like '%/joalherias-e-lojas-de-penhores/%';
update entries set body_md = replace(body_md, '| Tarefas opcionais | 100 | mais de 200 |', '| Tarefas opcionais, com os [Estranhos e Doidos](/gta-6/missoes-secretas/estranhos-e-doidos/) | 100 | mais de 200 |'), updated_at = now() where id = 'gta6-como-fazer-100' and body_md not like '%/estranhos-e-doidos/%';
update entries set body_md = replace(body_md, '- A corrida contra o Yago, se o tempo acabou', '- A corrida contra o Yago, se o tempo acabou. Veja [os Estranhos e Doidos](/gta-6/missoes-secretas/estranhos-e-doidos/)'), updated_at = now() where id = 'gta6-depois-de-zerar' and body_md not like '%/estranhos-e-doidos/%';
update entries set body_md = replace(body_md, 'Essa corrida também apresenta o Yago.', 'Essa corrida também apresenta o Yago, um dos [Estranhos e Doidos que contam para o troféu](/gta-6/missoes-secretas/estranhos-e-doidos/).'), updated_at = now() where id = 'gta6-corridas-de-rua' and body_md not like '%/estranhos-e-doidos/%';`,
  },
  {
    // Tabela dos Estranhos e Doidos mais estreita, para caber no celular (01/01/2027): o seed relê os arquivos.
    id: "209_tabela_estranhos_no_celular",
    sql: `select 1;`,
  },
  {
    // A 209 não bastou: o seed não troca o texto de artigo que já está no banco. Aqui vai a troca de verdade.
    id: "210_tabela_estranhos_no_celular",
    sql: `update entries set body_md = replace(body_md, '| História | Capítulo | Onde começa | Quem joga |', '| História | Cap. | Onde começa | Quem |'), updated_at = now() where id = 'gta6-estranhos-e-doidos';
update entries set body_md = replace(body_md, '| Qualquer um |', '| Os dois |'), updated_at = now() where id = 'gta6-estranhos-e-doidos';
update entries set body_md = replace(body_md, '| Os dois; a última, só Lucia |', '| Os dois; no fim, Lucia |'), updated_at = now() where id = 'gta6-estranhos-e-doidos';
update entries set body_md = replace(body_md, '| Os dois; as últimas, só Lucia |', '| Os dois; no fim, Lucia |'), updated_at = now() where id = 'gta6-estranhos-e-doidos';
update entries set body_md = replace(body_md, '| Jason; Lucia em verificação |', '| Jason |'), updated_at = now() where id = 'gta6-estranhos-e-doidos';
update entries set body_md = replace(body_md, '**A última da tabela é a dúvida.**', E'"No fim, Lucia" quer dizer que as últimas missões são só com ela. Em Capri, uma fonte diz que a Lucia também serve.\\n\\n**A última da tabela é a dúvida.**'), updated_at = now() where id = 'gta6-estranhos-e-doidos' and body_md not like '%No fim, Lucia" quer dizer%';`,
  },
  {
    // Artigos dos carros mais rápidos e das melhores armas (01/01/2027): o seed insere os novos; aqui vão os links nos já publicados.
    id: "211_artigos_carros_rapidos_e_melhores_armas",
    sql: `update entries set body_md = replace(body_md, 'Ponha a moto ao lado de qualquer carro no [comparador de veículos](/gta-6/comparar-veiculos/).', 'Ponha a moto ao lado de qualquer carro no [comparador de veículos](/gta-6/comparar-veiculos/), ou veja [os carros mais rápidos do GTA 6](/gta-6/veiculos/carros-mais-rapidos/).'), updated_at = now() where id = 'gta6-melhores-motos' and body_md not like '%/carros-mais-rapidos/%';
update entries set body_md = replace(body_md, 'no comparador de veículos. As notas do Honeycomb vêm de uma fonte só.', 'no comparador de veículos. As notas do Honeycomb vêm de uma fonte só. Eles estão entre [os dez carros mais rápidos do GTA 6](/gta-6/veiculos/carros-mais-rapidos/).'), updated_at = now() where id = 'gta6-emerus-os-cinco' and body_md not like '%/carros-mais-rapidos/%';
update entries set body_md = replace(body_md, 'ponha dois carros lado a lado no [comparador de veículos](/gta-6/comparar-veiculos/).', 'ponha dois carros lado a lado no [comparador de veículos](/gta-6/comparar-veiculos/) e veja [quais são os mais rápidos](/gta-6/veiculos/carros-mais-rapidos/).'), updated_at = now() where id = 'gta6-corridas-de-rua' and body_md not like '%/carros-mais-rapidos/%';
update entries set body_md = replace(body_md, 'Veja [todas as armas e o nome real](/gta-6/armas-da-vida-real/).', 'Veja [todas as armas e o nome real](/gta-6/armas-da-vida-real/) e [a melhor arma de cada tipo](/gta-6/armas-e-itens/melhores-armas/).'), updated_at = now() where id = 'gta6-operacoes-de-gangue' and body_md not like '%/melhores-armas/%';
update entries set body_md = replace(body_md, 'Nos dois, o termo de responsabilidade custa **US$ 5** e o aluguel de cada arma, **US$ 10**.', 'Nos dois, o termo de responsabilidade custa **US$ 5** e o aluguel de cada arma, **US$ 10**. Para levar a sua, veja [as melhores armas do GTA 6](/gta-6/armas-e-itens/melhores-armas/).'), updated_at = now() where id = 'gta6-estande-de-tiro' and body_md not like '%/melhores-armas/%';`,
  },
  {
    // Artigos de todos os animais e do Papa Audacity (01/01/2027): o seed insere os novos; aqui vão os links nos já publicados.
    id: "212_artigos_animais_e_papa_audacity",
    sql: `update entries set body_md = replace(body_md, '| Papa Audacity | 3 |', '| [Papa Audacity](/gta-6/missoes-secretas/papa-audacity/) | 3 |'), updated_at = now() where id = 'gta6-estranhos-e-doidos' and body_md not like '%/papa-audacity/%';
update entries set body_md = replace(body_md, '- **Papa Audacity:** seis. Na festa final,', '- **Papa Audacity:** seis, [passo a passo aqui](/gta-6/missoes-secretas/papa-audacity/). Na festa final,'), updated_at = now() where id = 'gta6-estranhos-e-doidos' and body_md not like '%passo a passo aqui%';
update entries set body_md = replace(body_md, '- Para o animal, basta o binóculo. Não precisa caçar.', '- Para o animal, basta o binóculo. Não precisa caçar. Veja [a lista dos 255 e onde achar](/gta-6/dicas/todos-os-animais/).'), updated_at = now() where id = 'gta6-como-fazer-100' and body_md not like '%/todos-os-animais/%';
update entries set body_md = replace(body_md, '- [Como pescar no GTA 6](/gta-6/dicas/pesca/)', E'- [Todos os animais do GTA 6](/gta-6/dicas/todos-os-animais/)\\n- [Como pescar no GTA 6](/gta-6/dicas/pesca/)'), updated_at = now() where id = 'gta6-animais-do-snapmatic' and body_md not like '%/todos-os-animais/%';`,
  },
  {
    // Artigos da balaclava e do zoológico com o aquário (01/01/2027): o seed insere os novos; aqui vão os links nos já publicados.
    id: "213_artigos_balaclava_e_zoologico",
    sql: `update entries set body_md = replace(body_md, 'Máscaras de loja e preços ficam na ficha [onde pegar cada máscara](/gta-6/easter-eggs/mascaras-onde-pegar/).', 'Para as de loja, veja [onde comprar balaclava e o preço de cada máscara](/gta-6/dicas/onde-comprar-balaclava/) e a ficha [onde pegar cada máscara](/gta-6/easter-eggs/mascaras-onde-pegar/).'), updated_at = now() where id = 'gta6-roupas-secretas' and body_md not like '%/onde-comprar-balaclava/%';
update entries set body_md = replace(body_md, '- **Tigre-de-Bengala:** preso no Wildland Zoo, em Waxman Island.', '- **Tigre-de-Bengala:** preso no Wildland Zoo, em Waxman Island. Veja [onde ficam o zoológico e o aquário](/gta-6/dicas/zoologico-e-aquario/).'), updated_at = now() where id = 'gta6-todos-os-animais' and body_md not like '%/zoologico-e-aquario/%';
update entries set body_md = replace(body_md, '| Dodos Rising | 3 |', '| [Dodos Rising](/gta-6/dicas/zoologico-e-aquario/) | 3 |'), updated_at = now() where id = 'gta6-estranhos-e-doidos' and body_md not like '%/zoologico-e-aquario/%';`,
  },
  {
    // Artigos da Nicole e dos itens de roubo (01/01/2027): o seed insere os novos; aqui vão os links nos já publicados.
    id: "214_artigos_nicole_e_itens",
    sql: `update entries set body_md = replace(body_md, 'o que muda o destino de uma personagem.', 'o que muda o destino de uma personagem. Veja [como fazer o golpe perfeito](/gta-6/missoes-secretas/como-salvar-a-nicole/), com spoiler.'), updated_at = now() where id = 'gta6-hidden-charges' and body_md not like '%/como-salvar-a-nicole/%';
update entries set body_md = replace(body_md, 'Uma fonte diz que, se o golpe sai perfeito, o Felipe não foge e esta missão não aparece.', 'Se o [golpe sai perfeito](/gta-6/missoes-secretas/como-salvar-a-nicole/), o Felipe não foge e esta missão não aparece.'), updated_at = now() where id = 'gta6-bad-driver-felipe' and body_md not like '%/como-salvar-a-nicole/%';
update entries set body_md = replace(body_md, 'você derrubar, mais tempo tem no banco.', 'você derrubar, mais tempo tem no banco. Para tudo dar certo, veja o [golpe perfeito](/gta-6/missoes-secretas/como-salvar-a-nicole/), com spoiler.'), updated_at = now() where id = 'gta6-antes-do-fim-do-capitulo-3' and body_md not like '%/como-salvar-a-nicole/%';
update entries set body_md = replace(body_md, '1. **Compre bombas adesivas** na Ammu-Nation.', '1. **Compre [bombas adesivas](/gta-6/armas-e-itens/bomba-adesiva-adrenalina-clonador-de-chave/)** na Ammu-Nation, por US$ 185 cada, ou pegue de graça com o Yasmani.'), updated_at = now() where id = 'gta6-lojas-de-emprestimo-e-carro-forte' and body_md not like '%/bomba-adesiva-adrenalina%';
update entries set body_md = replace(body_md, 'Para usar o scanner numa fuga,', E'Veja também [onde conseguir as outras ferramentas de roubo](/gta-6/armas-e-itens/bomba-adesiva-adrenalina-clonador-de-chave/).\\n\\nPara usar o scanner numa fuga,'), updated_at = now() where id = 'gta6-plug-ins-do-celular' and body_md not like '%/bomba-adesiva-adrenalina%';
update entries set body_md = replace(body_md, 'Adrenalina enche a barra e reduz o gasto.', '[Adrenalina](/gta-6/armas-e-itens/bomba-adesiva-adrenalina-clonador-de-chave/) enche a barra e reduz o gasto.'), updated_at = now() where id = 'gta6-modo-foco' and body_md not like '%/bomba-adesiva-adrenalina%';`,
  },
  {
    // Artigos do nitro e dos animais perdíveis (02/01/2027): o seed insere os novos; aqui vão os links e as correções nos já publicados.
    id: "215_artigos_nitro_e_animais",
    sql: `update entries set body_md = replace(body_md, 'Se cruzar com o caminhão, pare e estude.', 'Se cruzar com o caminhão, pare e estude. É um dos [três animais que dá para perder de vez](/gta-6/dicas/animais-que-da-para-perder/).'), updated_at = now() where id = 'gta6-todos-os-animais' and body_md not like '%/animais-que-da-para-perder/%';
update entries set body_md = replace(body_md, '- **Ainda sem lugar confirmado:** Poodle da polícia, Maltês de corte chanel, Guaxinim estrelado e Guaxinim turista.', E'- **Guaxinim estrelado:** com uma mulher, na coleira, na Spruce Lane, no oeste de Ambrosia. É ao acaso. (Pizza Fria e Critical Hits)\\n- **Guaxinim turista:** com uma mulher, na coleira, em Key Lento, perto da Key Lento Kahuna. É ao acaso; tente à noite. (só Critical Hits)\\n- **Poodle da polícia:** Shore Drive, em Ocean Beach. (só Pizza Fria)\\n- **Ainda sem lugar confirmado:** Maltês de corte chanel.'), updated_at = now() where id = 'gta6-todos-os-animais' and body_md not like '%Guaxinim estrelado:**%';
update entries set body_md = replace(body_md, '- **Orca e Chimpanzé:** os dois têm missão própria na história Dodos Rising. Leve o binóculo.', E'- **Orca:** só existe uma, no Oceanarium. [Estude antes de falar com a Rosebud](/gta-6/dicas/animais-que-da-para-perder/).\\n- **Chimpanzé:** tem missão própria na história Dodos Rising. Leve o binóculo.'), updated_at = now() where id = 'gta6-todos-os-animais' and body_md not like '%só existe uma, no Oceanarium%';
update entries set body_md = replace(body_md, 'Não paga em dinheiro. Aproveite para estudar a orca e o peixe-boi com o binóculo.', 'Não paga em dinheiro. **Estude a orca antes de falar com a Rosebud:** depois de solta, ela [não volta mais](/gta-6/dicas/animais-que-da-para-perder/).'), updated_at = now() where id = 'gta6-zoologico-e-aquario' and body_md not like '%/animais-que-da-para-perder/%';
update entries set body_md = replace(body_md, E'depois Twin Flames e Dodo, Rise!\\n', E'depois Twin Flames e Dodo, Rise! Antes de começar, [estude a orca](/gta-6/dicas/animais-que-da-para-perder/): ela some.\\n'), updated_at = now() where id = 'gta6-estranhos-e-doidos' and body_md not like '%/animais-que-da-para-perder/%';
update entries set body_md = replace(body_md, 'use o nitro na largada e empurre as motos.', 'use o [nitro](/gta-6/veiculos/como-usar-nitro/) na largada e empurre as motos.'), updated_at = now() where id = 'gta6-corridas-de-rua' and body_md not like '%/como-usar-nitro/%';
update entries set body_md = replace(body_md, E'## O que ganha de todos na oficina\\n\\n', E'## O que ganha de todos na oficina\\n\\nPara um empurrão a mais em qualquer carro, veja [como instalar e usar o nitro](/gta-6/veiculos/como-usar-nitro/).\\n\\n'), updated_at = now() where id = 'gta6-carros-mais-rapidos' and body_md not like '%/como-usar-nitro/%';`,
  },
  {
    // Carros do Y Hotel (02/01/2027): o Furia do dragão é a exceção, só aparece no Capítulo 4 (GTABase).
    id: "216_y_hotel_furia",
    sql: `update entries set body_md = replace(body_md, '- **Carros da porta do Y Hotel:** roube agora os que quiser. No Capítulo 4, isso deixa de ser possível.', '- **Carros da porta do Y Hotel:** roube agora os que quiser. No Capítulo 4, quando o hotel vira a sua casa, isso deixa de ser possível. A exceção é o [Furia do dragão](/gta-6/veiculos/furia-dragon-gate/): ele só aparece no Capítulo 4, então você não perdeu nada.'), updated_at = now() where id = 'gta6-antes-do-fim-do-capitulo-3' and body_md not like '%/furia-dragon-gate/%';`,
  },
  {
    // Retrato do app de 02/01/2027: 1 ficha nova e 8 alteradas; só o seed relê os arquivos.
    id: "217_retrato_do_app_02_01",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha penumbra: só o seed relê tip-videos.json.
    id: "218_short_proprio_penumbra",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha weed-big-pine: só o seed relê tip-videos.json.
    id: "219_short_proprio_weed_big_pine",
    sql: `select 1;`,
  },
  {
    // Short do próprio canal na ficha fogos-kalaga: só o seed relê tip-videos.json.
    id: "220_short_proprio_fogos_kalaga",
    sql: `select 1;`,
  },
  {
    // O galpão de Big Pine ganhou o Short completo: o antigo volta a "Para revisar", sem apagar.
    id: "221_short_antigo_big_pine",
    sql: `update tip_videos set status = 'rascunho', note = 'Trocado em 02/01/2027 pelo Short completo x2t1oN5_chg, como no app. Não foi apagado.' where platform = 'youtube' and video_id = 'Jxt8ICsyw2Q';`,
  },
  {
    // Short do próprio canal na ficha bubblegum-growler: só o seed relê tip-videos.json.
    id: "222_short_proprio_bubblegum_growler",
    sql: `select 1;`,
  },
  {
    // Short do cofre de Ocean Beach na página dos 22 bancos, com o aviso de falha (ok do dono em 02/01/2027).
    id: "223_short_cofre_ocean_beach",
    sql: `update entries set body_md = replace(body_md, E'## O código do cofre muda\\n\\n', E'## Cofre aberto no tiro: a falha de Ocean Beach\\n\\nO nosso Short, no vídeo desta página, mostra uma **falha do jogo**: no Fleeca de Ocean Beach, a porta do cofre abre a tiro, sem carro-forte. Antes de tentar:\\n\\n- **Precisa do Capítulo 3.** A entrada é pelos fundos, com a pistola de arrombamento que o Yasmani dá.\\n- **São dois Fleeca em Ocean Beach.** Ainda não confirmamos em qual deles funciona.\\n- **Pode parar de funcionar.** Por ser falha, a Rockstar pode corrigir a qualquer momento.\\n- **É visto em vídeo.** Nós testamos e funcionou, mas ainda não achamos fonte escrita. Também não sabemos se o banco conta para os 100% desse jeito.\\n\\n## O código do cofre muda\\n\\n'), updated_at = now() where id = 'gta6-22-bancos' and body_md not like '%a falha de Ocean Beach%';`,
  },
  {
    // Contador de acessos do site todo, pedido do dono em 02/01/2027 (tela Relatórios). Só números por dia, página e origem.
    id: "224_acessos_do_site",
    sql: `
create table if not exists acessos_site (
  dia date not null,
  pagina text not null,
  source text not null default '',
  medium text not null default '',
  visitas int not null default 0,
  paginas int not null default 0,
  criado_em timestamptz not null default now(),
  primary key (dia, pagina, source, medium)
);
`,
  },
  {
    // Short do próprio canal na ficha garagens-rialto: só o seed relê tip-videos.json.
    id: "225_short_proprio_garagens_rialto",
    sql: `select 1;`,
  },
  {
    // Artigo novo dos looks da Lucia: só o seed relê radar-entries.json.
    id: "226_artigo_looks_da_lucia",
    sql: `select 1;`,
  },
  {
    // Artigo novo dos looks do Jason: só o seed relê radar-entries.json.
    id: "227_artigo_looks_do_jason",
    sql: `select 1;`,
  },
];
