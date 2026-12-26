-- Onda 6A: contas por convite e projetos na nuvem.
-- O navegador fala só com as funções no fim deste arquivo. As tabelas têm RLS e as
-- funções de projeto rodam com o papel da pessoa, então são duas travas, não uma.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Convites ---------------------------------------------------------------------
-- Para convidar: insert into private.invites (email) values ('pessoa@exemplo.org');
create table private.invites (
  email text primary key check (email = lower(btrim(email)) and email like '%_@_%'),
  created_at timestamptz not null default now()
);
alter table private.invites enable row level security;

-- Perfil: só o necessário para provar o aceite. Nome e data de nascimento não são pedidos.
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  terms_version text not null check (char_length(terms_version) between 1 and 20),
  terms_accepted_at timestamptz not null default now(),
  adult_declared_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;
create policy "ver o próprio perfil" on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));

-- Projetos ---------------------------------------------------------------------
create table public.projects (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  project_id text not null check (project_id ~ '^[A-Za-z0-9_-]{1,80}$'),
  rev bigint not null default 1,
  doc jsonb not null check (
    jsonb_typeof(doc) = 'object'
    and doc ->> 'schemaVersion' is not distinct from '2.0'
    and doc ->> 'projectId' is not distinct from project_id
  ),
  size_bytes integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, project_id)
);
alter table public.projects enable row level security;
revoke all on public.projects from public, anon, authenticated;
grant select, insert, update, delete on public.projects to authenticated;
create policy "só os próprios projetos" on public.projects
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Limites valem mesmo para quem gravar direto na tabela.
create function private.enforce_project_limits() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  others_count integer;
  others_bytes bigint;
begin
  new.size_bytes := octet_length(new.doc::text);
  new.updated_at := now();
  if new.size_bytes > 5 * 1024 * 1024 then
    raise exception 'project_too_large' using errcode = 'P0001';
  end if;
  -- Uma gravação por vez por pessoa: duas abas juntas não passam do limite.
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  select count(*), coalesce(sum(size_bytes), 0) into others_count, others_bytes
    from public.projects
   where user_id = new.user_id and project_id <> new.project_id;
  if others_count >= 200 or others_bytes + new.size_bytes > 50 * 1024 * 1024 then
    raise exception 'account_full' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function private.enforce_project_limits() from public;
create trigger project_limits before insert or update on public.projects
  for each row execute function private.enforce_project_limits();

-- Funções da API ---------------------------------------------------------------

-- Ligada em Authentication > Hooks > Before User Created: sem convite, a conta nem nasce.
create function public.hook_only_invited(event jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from private.invites where email = lower(btrim(event -> 'user' ->> 'email'))
  ) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object(
    'error', jsonb_build_object('http_code', 403, 'message', 'invite_required')
  );
end $$;

-- Segunda trava do convite, para o caso de o hook acima não estar ligado no painel.
create function public.accept_terms(p_terms_version text, p_adult boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  mail text;
begin
  select lower(email) into mail from auth.users where id = uid;
  if mail is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;
  if not exists (select 1 from private.invites where email = mail) then
    raise exception 'invite_required' using errcode = '42501';
  end if;
  if p_adult is not true then
    raise exception 'adult_required' using errcode = '42501';
  end if;
  insert into public.profiles (user_id, terms_version) values (uid, p_terms_version)
  on conflict (user_id) do update
    set terms_version = excluded.terms_version, terms_accepted_at = now();
  return public.my_profile();
end $$;

create function public.my_profile() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'termsVersion', terms_version,
    'termsAcceptedAt', terms_accepted_at,
    'adultDeclaredAt', adult_declared_at
  ) from public.profiles where user_id = auth.uid()
$$;

-- Falha em vez de devolver lista vazia: o navegador entende "sumiu da lista" como "excluído".
create function public.list_projects() returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then
    raise exception 'no_profile' using errcode = '42501';
  end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object('projectId', project_id, 'rev', rev)), '[]'::jsonb)
      from public.projects where user_id = auth.uid()
  );
end $$;

create function public.get_project(p_id text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('rev', rev, 'doc', doc)
    from public.projects where user_id = auth.uid() and project_id = p_id
$$;

-- p_expected_rev = 0 cria. Devolve a revisão nova, ou null se outro aparelho gravou antes.
create function public.put_project(p_id text, p_doc jsonb, p_expected_rev bigint) returns bigint
language plpgsql security invoker set search_path = '' as $$
declare
  new_rev bigint;
begin
  if p_expected_rev = 0 then
    insert into public.projects (user_id, project_id, doc) values (auth.uid(), p_id, p_doc)
    on conflict do nothing returning rev into new_rev;
  else
    update public.projects set doc = p_doc, rev = rev + 1
     where user_id = auth.uid() and project_id = p_id and rev = p_expected_rev
    returning rev into new_rev;
  end if;
  return new_rev;
end $$;

-- true se o projeto não existe mais; false se outro aparelho gravou uma versão mais nova.
create function public.delete_project(p_id text, p_expected_rev bigint) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.projects
   where user_id = auth.uid() and project_id = p_id and rev = p_expected_rev;
  return not exists (
    select 1 from public.projects where user_id = auth.uid() and project_id = p_id
  );
end $$;

-- Apaga a conta, o perfil e os projetos de quem chamou. Não recebe id de propósito.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

-- Permissões -------------------------------------------------------------------
revoke all on function
  public.hook_only_invited(jsonb),
  public.accept_terms(text, boolean),
  public.my_profile(),
  public.list_projects(),
  public.get_project(text),
  public.put_project(text, jsonb, bigint),
  public.delete_project(text, bigint),
  public.delete_my_account()
from public, anon, authenticated;

grant execute on function public.hook_only_invited(jsonb) to supabase_auth_admin;
grant execute on function
  public.accept_terms(text, boolean),
  public.my_profile(),
  public.list_projects(),
  public.get_project(text),
  public.put_project(text, jsonb, bigint),
  public.delete_project(text, bigint),
  public.delete_my_account()
to authenticated;
