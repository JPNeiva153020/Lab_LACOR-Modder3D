-- Curso escolhido, plano, anotações e cartões de revisão: valem em qualquer aparelho da pessoa.
-- Só ela lê. Professor e administração não têm função que devolva estas linhas.
create table private.study_vault (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  key text not null check (key ~ '^[a-z]{2,10}(:[A-Za-z0-9:_.-]{1,80})?$'),
  -- Milissegundos do aparelho em que a mudança foi feita: a mais nova vence.
  at bigint not null check (at > 0),
  value jsonb not null check (pg_catalog.length(value::text) <= 20000),
  primary key (user_id, key)
);
alter table private.study_vault enable row level security;
revoke all on private.study_vault from public, anon, authenticated;

create function private.vault_of(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(key, jsonb_build_array(at, value)), '{}'::jsonb) from private.study_vault where user_id = p_user
$$;

create function public.my_vault() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  return private.vault_of(private.me());
end $$;

-- p = { chave: [instante, valor] }
create function public.save_vault(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  -- Relógio adiantado não pode travar a chave para os outros aparelhos.
  agora bigint := (extract(epoch from now()) * 1000)::bigint + 60000;
begin
  if pg_catalog.length(p::text) > 300000 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text, 8));
  insert into private.study_vault as v (user_id, key, at, value)
  select uid, e.key, least((e.value->>0)::bigint, agora), e.value->1 from jsonb_each(p) e
  on conflict (user_id, key) do update set at = excluded.at, value = excluded.value where excluded.at >= v.at;
  if (select count(*) from private.study_vault where user_id = uid) > 8000 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
end $$;

alter function private.data_of(uuid) rename to data_without_vault;
create function private.data_of(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.data_without_vault(p_user) || jsonb_build_object('studyNotes', private.vault_of(p_user))
$$;

revoke all on function private.vault_of(uuid), private.data_of(uuid), public.my_vault(), public.save_vault(jsonb) from public, anon, authenticated;
grant execute on function public.my_vault(), public.save_vault(jsonb) to authenticated;
