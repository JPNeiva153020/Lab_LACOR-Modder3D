-- Duelo de sumô entre duas contas. O banco só guarda a sala: cada navegador roda a luta e avisa
-- o resultado. O robô viaja compilado e só é entregue ao outro lado quando os dois já mandaram.
create table private.duels (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  host_id uuid not null references public.profiles (user_id) on delete cascade,
  guest_id uuid references public.profiles (user_id) on delete cascade,
  bout integer not null default 0,
  seed integer not null default 0,
  host_next jsonb,
  guest_next jsonb,
  host_robot jsonb,
  guest_robot jsonb,
  host_result text,
  guest_result text,
  host_wins integer not null default 0,
  guest_wins integer not null default 0,
  touched_at timestamptz not null default now()
);
create index on private.duels (host_id);
create index on private.duels (guest_id);
create index on private.duels (touched_at);
alter table private.duels enable row level security;

create function private.check_robot(p_robot jsonb) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(p_robot) is distinct from 'object' or octet_length(p_robot::text) > 60000 then
    raise exception 'bad_robot' using errcode = 'P0001';
  end if;
end $$;

-- Com os dois robôs na mesa, começa uma luta nova.
create function private.start_bout(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  update private.duels
     set host_robot = host_next, guest_robot = guest_next, host_next = null, guest_next = null,
         host_result = null, guest_result = null, bout = bout + 1,
         seed = floor(random() * 2147483647)::integer, touched_at = now()
   where id = p_id and host_next is not null and guest_next is not null
$$;

create function public.open_duel(p_robot jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  new_id uuid;
begin
  perform private.check_robot(p_robot);
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 2));
  delete from private.duels where touched_at < now() - interval '1 day';
  if (select count(*) from private.duels where host_id = uid) >= 5 then
    delete from private.duels where id = (select id from private.duels where host_id = uid order by touched_at limit 1);
  end if;
  insert into private.duels (code, host_id, host_next) values (private.new_code(), uid, p_robot) returning id into new_id;
  return new_id;
end $$;

create function public.join_duel(p_code text, p_robot jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  d private.duels;
begin
  perform private.check_robot(p_robot);
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 1));
  if (select count(*) from private.code_misses where user_id = uid and at > now() - interval '1 hour') >= 20 then
    return jsonb_build_object('kind', 'blocked');
  end if;
  select * into d from private.duels
   where code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) and touched_at > now() - interval '1 day'
   for update;
  if d.id is null then
    insert into private.code_misses (user_id) values (uid);
    return jsonb_build_object('kind', 'none');
  end if;
  if d.host_id = uid then return jsonb_build_object('kind', 'own'); end if;
  if d.guest_id is not null and d.guest_id <> uid then return jsonb_build_object('kind', 'full'); end if;
  update private.duels set guest_id = uid, guest_next = p_robot, touched_at = now() where id = d.id;
  perform private.start_bout(d.id);
  return jsonb_build_object('kind', 'joined', 'id', d.id);
end $$;

-- Revanche: cada um manda o robô de novo, igual ou melhorado.
create function public.send_duel_robot(p_id uuid, p_robot jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  perform private.check_robot(p_robot);
  update private.duels set
    host_next = case when host_id = uid then p_robot else host_next end,
    guest_next = case when guest_id = uid then p_robot else guest_next end,
    touched_at = now()
  where id = p_id and uid in (host_id, guest_id);
  if not found then raise exception 'no_duel' using errcode = 'P0001'; end if;
  perform private.start_bout(p_id);
end $$;

-- p_bout: a luta que a tela já tem; os robôs só voltam quando ela mudou.
create function public.duel_state(p_id uuid, p_bout integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  d private.duels;
begin
  select * into d from private.duels where id = p_id and uid in (host_id, guest_id);
  if d.id is null then raise exception 'no_duel' using errcode = 'P0001'; end if;
  return jsonb_build_object(
    'code', d.code,
    'side', case when d.host_id = uid then 'a' else 'b' end,
    'names', jsonb_build_object(
      'a', (select display_name from public.profiles where user_id = d.host_id),
      'b', (select display_name from public.profiles where user_id = d.guest_id)),
    'bout', d.bout,
    'seed', d.seed,
    'robots', case when d.bout > 0 and d.bout is distinct from p_bout
      then jsonb_build_object('a', d.host_robot, 'b', d.guest_robot) end,
    'waiting', jsonb_build_object('a', d.host_next is not null, 'b', d.guest_next is not null),
    'results', jsonb_build_object('a', d.host_result, 'b', d.guest_result),
    'wins', jsonb_build_object('a', d.host_wins, 'b', d.guest_wins)
  );
end $$;

-- O ponto só vale quando os dois computadores chegaram ao mesmo resultado.
create function public.report_duel(p_id uuid, p_bout integer, p_result text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  d private.duels;
begin
  if p_result is null or p_result not in ('a', 'b', 'draw') then
    raise exception 'bad_result' using errcode = 'P0001';
  end if;
  select * into d from private.duels where id = p_id and uid in (host_id, guest_id) for update;
  if d.id is null then raise exception 'no_duel' using errcode = 'P0001'; end if;
  if d.bout <> p_bout or (case when d.host_id = uid then d.host_result else d.guest_result end) is not null then
    return;
  end if;
  if d.host_id = uid then d.host_result := p_result; else d.guest_result := p_result; end if;
  update private.duels set
    host_result = d.host_result, guest_result = d.guest_result, touched_at = now(),
    host_wins = host_wins + case when d.host_result = 'a' and d.guest_result = 'a' then 1 else 0 end,
    guest_wins = guest_wins + case when d.host_result = 'b' and d.guest_result = 'b' then 1 else 0 end
  where id = p_id;
end $$;

create function public.leave_duel(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from private.duels d using (select private.me() as id) uid
   where d.id = p_id and uid.id in (d.host_id, d.guest_id)
$$;

revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function
  public.open_duel(jsonb),
  public.join_duel(text, jsonb),
  public.send_duel_robot(uuid, jsonb),
  public.duel_state(uuid, integer),
  public.report_duel(uuid, integer, text),
  public.leave_duel(uuid)
from public, anon, authenticated;
grant execute on function
  public.open_duel(jsonb),
  public.join_duel(text, jsonb),
  public.send_duel_robot(uuid, jsonb),
  public.duel_state(uuid, integer),
  public.report_duel(uuid, integer, text),
  public.leave_duel(uuid)
to authenticated;
