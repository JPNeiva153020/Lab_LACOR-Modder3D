-- Robôs da oficina de sumô na conta. A tabela não tem acesso direto: cada função confere
-- a pessoa por private.me(), que também barra conta sem autorização do responsável.
create table private.sumo_robots (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  robot_id text not null check (robot_id ~ '^[A-Za-z0-9_-]{1,80}$'),
  rev bigint not null default 1,
  doc jsonb not null check (
    jsonb_typeof(doc) = 'object'
    and doc ->> 'id' is not distinct from robot_id
    and octet_length(doc::text) <= 100000
  ),
  updated_at timestamptz not null default now(),
  primary key (user_id, robot_id)
);
alter table private.sumo_robots enable row level security;

create function public.list_sumo_robots() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('id', robot_id, 'rev', rev)), '[]'::jsonb)
            from private.sumo_robots where user_id = uid);
end $$;

create function public.get_sumo_robot(p_id text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  return (select jsonb_build_object('rev', rev, 'doc', doc)
            from private.sumo_robots where user_id = uid and robot_id = p_id);
end $$;

-- Como put_project: p_expected_rev = 0 cria; null se outro aparelho gravou antes.
create function public.put_sumo_robot(p_id text, p_doc jsonb, p_expected_rev bigint) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  new_rev bigint;
begin
  if p_expected_rev = 0 then
    perform pg_advisory_xact_lock(hashtextextended(uid::text, 3));
    if exists (select 1 from private.sumo_robots where user_id = uid and robot_id = p_id) then
      return null;
    end if;
    if (select count(*) from private.sumo_robots where user_id = uid) >= 24 then
      raise exception 'garage_full' using errcode = 'P0001';
    end if;
    insert into private.sumo_robots (user_id, robot_id, doc) values (uid, p_id, p_doc) returning rev into new_rev;
  else
    update private.sumo_robots set doc = p_doc, rev = rev + 1, updated_at = now()
     where user_id = uid and robot_id = p_id and rev = p_expected_rev
    returning rev into new_rev;
  end if;
  return new_rev;
end $$;

-- true se o robô não existe mais; false se outro aparelho gravou uma versão mais nova.
create function public.delete_sumo_robot(p_id text, p_expected_rev bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  delete from private.sumo_robots where user_id = uid and robot_id = p_id and rev = p_expected_rev;
  return not exists (select 1 from private.sumo_robots where user_id = uid and robot_id = p_id);
end $$;

-- Os robôs entram em "Baixar meus dados" e no que o responsável baixa.
alter function private.data_of(uuid) rename to data_without_robots;
create function private.data_of(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.data_without_robots(p_user) || jsonb_build_object(
    'sumoRobots', (select coalesce(jsonb_agg(doc order by updated_at desc), '[]'::jsonb)
                     from private.sumo_robots where user_id = p_user))
$$;

revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function
  public.list_sumo_robots(),
  public.get_sumo_robot(text),
  public.put_sumo_robot(text, jsonb, bigint),
  public.delete_sumo_robot(text, bigint)
from public, anon, authenticated;
grant execute on function
  public.list_sumo_robots(),
  public.get_sumo_robot(text),
  public.put_sumo_robot(text, jsonb, bigint),
  public.delete_sumo_robot(text, bigint)
to authenticated;
