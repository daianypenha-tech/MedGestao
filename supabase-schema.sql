-- =====================================================
-- MedGestão - Schema Supabase (PostgreSQL)
-- Rode este arquivo no SQL Editor do seu projeto Supabase.
-- =====================================================

-- ---------- MEDICAMENTOS (estoque compartilhado) ----------
create table if not exists public.medicamentos (
  id            text primary key,
  nome          text not null,
  dosagem       text,
  categoria     text not null default 'Geral',
  indicacao     text,
  quantidade_atual integer not null default 0,
  unidade       text not null default 'comprimidos',
  tipo_uso      text not null default 'continuo' check (tipo_uso in ('continuo','sob_demanda')),
  consumo_diario numeric not null default 0,
  estoque_minimo integer not null default 0,
  horarios      text,
  validade      date,
  observacoes   text,
  sugestao_id   text,
  criado_em     timestamptz not null default now()
);

-- ---------- SUGESTÕES DE REMÉDIOS ----------
create table if not exists public.sugestoes (
  id            text primary key,
  nome          text not null,
  dosagem       text,
  categoria     text not null default 'Geral',
  indicacao     text not null,
  observacoes   text,
  sugestao_por_id uuid references auth.users(id) on delete set null,
  sugestao_por  text,
  status        text not null default 'pendente' check (status in ('pendente','aprovada','rejeitada')),
  criado_em     timestamptz not null default now(),
  decidido_em   timestamptz,
  decidido_por  text
);

-- ---------- TOMADAS (registro do remédio tomado) ----------
create table if not exists public.tomadas (
  id            text primary key,
  med_id        text references public.medicamentos(id) on delete set null,
  med_nome      text not null,
  quantidade    integer not null check (quantidade >= 1),
  unidade       text not null,
  data_hora     timestamptz not null,
  por_id        uuid references auth.users(id) on delete set null,
  por_nome      text,
  criado_em     timestamptz not null default now()
);

-- ---------- PERFIS (extensão de auth.users) ----------
create table if not exists public.perfis (
  id         uuid primary key references auth.users(id) on delete cascade,
  nome       text not null,
  usuario    text unique,
  perfil     text not null default 'visualizador' check (perfil in ('admin','visualizador')),
  ativo      boolean not null default true,
  criado_em  timestamptz not null default now()
);

-- Trigger: cria perfil automaticamente quando um usuário se cadastra
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfis (id, nome, usuario, perfil, ativo)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'usuario', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'perfil', 'visualizador'),
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================
alter table public.medicamentos enable row level security;
alter table public.sugestoes   enable row level security;
alter table public.tomadas      enable row level security;
alter table public.perfis      enable row level security;

-- Helper: é admin?
create or replace function public.eh_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.perfis
    where id = auth.uid() and perfil = 'admin' and ativo = true
  );
$$;

-- MEDICAMENTOS: todos autenticados leem; só admin escreve
drop policy if exists "medicamentos_select" on public.medicamentos;
drop policy if exists "medicamentos_insert" on public.medicamentos;
drop policy if exists "medicamentos_update" on public.medicamentos;
drop policy if exists "medicamentos_delete" on public.medicamentos;

create policy "medicamentos_select" on public.medicamentos
  for select to authenticated using (true);
create policy "medicamentos_insert" on public.medicamentos
  for insert to authenticated with check (public.eh_admin());
create policy "medicamentos_update" on public.medicamentos
  for update to authenticated using (public.eh_admin()) with check (public.eh_admin());
create policy "medicamentos_delete" on public.medicamentos
  for delete to authenticated using (public.eh_admin());

-- SUGESTÕES: cada um vê as suas; admin vê todas; qualquer autenticado cria
drop policy if exists "sugestoes_select" on public.sugestoes;
drop policy if exists "sugestoes_insert" on public.sugestoes;
drop policy if exists "sugestoes_update" on public.sugestoes;
drop policy if exists "sugestoes_delete" on public.sugestoes;

create policy "sugestoes_select" on public.sugestoes
  for select to authenticated
  using (sugestao_por_id = auth.uid() or public.eh_admin());
create policy "sugestoes_insert" on public.sugestoes
  for insert to authenticated with check (sugestao_por_id = auth.uid());
create policy "sugestoes_update" on public.sugestoes
  for update to authenticated
  using (public.eh_admin()) with check (public.eh_admin());
create policy "sugestoes_delete" on public.sugestoes
  for delete to authenticated
  using (sugestao_por_id = auth.uid() or public.eh_admin());

-- TOMADAS: cada um vê as suas; admin vê todas; qualquer autenticado cria
drop policy if exists "tomadas_select" on public.tomadas;
drop policy if exists "tomadas_insert" on public.tomadas;
drop policy if exists "tomadas_delete" on public.tomadas;

create policy "tomadas_select" on public.tomadas
  for select to authenticated
  using (por_id = auth.uid() or public.eh_admin());
create policy "tomadas_insert" on public.tomadas
  for insert to authenticated with check (por_id = auth.uid());
create policy "tomadas_delete" on public.tomadas
  for delete to authenticated
  using (por_id = auth.uid() or public.eh_admin());

-- PERFIS: cada um lê o próprio; admin lê todos; admin atualiza
drop policy if exists "perfis_select_own" on public.perfis;
drop policy if exists "perfis_update_admin" on public.perfis;

create policy "perfis_select_own" on public.perfis
  for select to authenticated using (id = auth.uid() or public.eh_admin());
create policy "perfis_update_admin" on public.perfis
  for update to authenticated using (public.eh_admin()) with check (public.eh_admin());

-- =====================================================
-- ÍNDICES
-- =====================================================
create index if not exists idx_sugestoes_por on public.sugestoes(sugestao_por_id);
create index if not exists idx_sugestoes_status on public.sugestoes(status);
create index if not exists idx_tomadas_por on public.tomadas(por_id);
create index if not exists idx_tomadas_data on public.tomadas(data_hora);
create index if not exists idx_tomadas_med on public.tomadas(med_id);

-- =====================================================
-- NOTAS DE USO
-- =====================================================
-- 1. O primeiro usuário admin deve ser criado manualmente:
--    - Crie o usuário em Authentication > Users (com email/senha)
--    - Depois rode: update public.perfis set perfil='admin' where id = '<uuid do usuário>';
--
-- 2. O login do app usa "usuario" (username). Com Supabase Auth, o login
--    passa a ser por e-mail. Adapte a tela de login para pedir e-mail
--    (ou mantenha um campo "usuario" mapeado para o e-mail).
--
-- 3. Para o frontend, use a chave "anon" (pública) em datastore.js.
--    NUNCA use a service_role key no frontend.
-- =====================================================
