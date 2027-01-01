-- Robôs EV3 e SPIKE na conta, corrida entre duas pessoas e desafios da liga.
-- As tabelas não têm acesso direto: cada função confere a pessoa por private.me().

-- Robôs na conta ---------------------------------------------------------------
create table private.lego_robots (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  robot_id text not null check (robot_id ~ '^[A-Za-z0-9_-]{1,80}$'),
  rev bigint not null default 1,
  doc jsonb not null check (
    jsonb_typeof(doc) = 'object'
    and doc ->> 'id' is not distinct from robot_id
    and octet_length(doc::text) <= 300000
  ),
  updated_at timestamptz not null default now(),
  primary key (user_id, robot_id)
);
alter table private.lego_robots enable row level security;

create function public.list_lego_robots() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  return (select coalesce(jsonb_agg(jsonb_build_object('id', robot_id, 'rev', rev)), '[]'::jsonb)
            from private.lego_robots where user_id = uid);
end $$;

create function public.get_lego_robot(p_id text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  return (select jsonb_build_object('rev', rev, 'doc', doc)
            from private.lego_robots where user_id = uid and robot_id = p_id);
end $$;

-- Como put_sumo_robot: p_expected_rev = 0 cria; null se outro aparelho gravou antes.
create function public.put_lego_robot(p_id text, p_doc jsonb, p_expected_rev bigint) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  new_rev bigint;
begin
  if p_expected_rev = 0 then
    perform pg_advisory_xact_lock(hashtextextended(uid::text, 9));
    if exists (select 1 from private.lego_robots where user_id = uid and robot_id = p_id) then
      return null;
    end if;
    if (select count(*) from private.lego_robots where user_id = uid) >= 24 then
      raise exception 'garage_full' using errcode = 'P0001';
    end if;
    insert into private.lego_robots (user_id, robot_id, doc) values (uid, p_id, p_doc) returning rev into new_rev;
  else
    update private.lego_robots set doc = p_doc, rev = rev + 1, updated_at = now()
     where user_id = uid and robot_id = p_id and rev = p_expected_rev
    returning rev into new_rev;
  end if;
  return new_rev;
end $$;

create function public.delete_lego_robot(p_id text, p_expected_rev bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  delete from private.lego_robots where user_id = uid and robot_id = p_id and rev = p_expected_rev;
  return not exists (select 1 from private.lego_robots where user_id = uid and robot_id = p_id);
end $$;

-- Corrida entre duas pessoas ---------------------------------------------------
-- Cada navegador roda o próprio robô e manda o tempo e o caminho. O banco guarda a sala e decide.
create table private.races (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  track text not null check (char_length(track) between 1 and 2000),
  host_id uuid not null references public.profiles (user_id) on delete cascade,
  guest_id uuid references public.profiles (user_id) on delete cascade,
  round integer not null default 0,
  host_next jsonb,
  guest_next jsonb,
  host_run jsonb,
  guest_run jsonb,
  winner text,
  host_wins integer not null default 0,
  guest_wins integer not null default 0,
  touched_at timestamptz not null default now()
);
create index on private.races (host_id);
create index on private.races (guest_id);
create index on private.races (touched_at);
alter table private.races enable row level security;

create table private.race_points (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  rival_id uuid references public.profiles (user_id) on delete set null,
  points integer not null,
  at timestamptz not null default now()
);
create index on private.race_points (user_id, at);
create index on private.race_points (rival_id);
alter table private.race_points enable row level security;

-- ms: tempo de quem completou a pista. progress: até onde chegou, em milésimos.
create function private.check_result(p_run jsonb) returns void
language plpgsql immutable set search_path = '' as $$
declare
  ms jsonb := p_run -> 'ms';
  progress jsonb := p_run -> 'progress';
begin
  if jsonb_typeof(p_run) is distinct from 'object' or octet_length(p_run::text) > 150000
     or jsonb_typeof(progress) is distinct from 'number'
     or coalesce(jsonb_typeof(ms), '') not in ('number', 'null') then
    raise exception 'bad_run' using errcode = 'P0001';
  end if;
  if progress::numeric not between 0 and 1000 or progress::numeric <> trunc(progress::numeric) then
    raise exception 'bad_run' using errcode = 'P0001';
  end if;
  if jsonb_typeof(ms) = 'number' and (
    ms::numeric not between 3000 and 300000 or ms::numeric <> trunc(ms::numeric) or progress::numeric <> 1000
  ) then
    raise exception 'bad_run' using errcode = 'P0001';
  end if;
end $$;

-- O caminho tem 6 pontos por segundo e precisa cobrir o tempo anunciado.
create function private.check_run(p_run jsonb) returns void
language plpgsql immutable set search_path = '' as $$
begin
  perform private.check_result(p_run);
  if jsonb_typeof(p_run -> 'look') is distinct from 'object' or jsonb_typeof(p_run -> 'trace') is distinct from 'array' then
    raise exception 'bad_run' using errcode = 'P0001';
  end if;
  if jsonb_array_length(p_run -> 'trace') not between 1 and 1900
     or (p_run ->> 'ms')::numeric > jsonb_array_length(p_run -> 'trace') * 1000 / 6 + 500 then
    raise exception 'bad_run' using errcode = 'P0001';
  end if;
end $$;

-- Com as duas corridas na mesa, sai o vencedor.
create function private.start_race(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r private.races;
  a_ms integer;
  b_ms integer;
  won text;
begin
  select * into r from private.races where id = p_id and host_next is not null and guest_next is not null for update;
  if r.id is null then return; end if;
  a_ms := (r.host_next ->> 'ms')::integer;
  b_ms := (r.guest_next ->> 'ms')::integer;
  won := case
    when a_ms is null and b_ms is null then
      case sign((r.host_next ->> 'progress')::integer - (r.guest_next ->> 'progress')::integer) when 1 then 'a' when -1 then 'b' else 'draw' end
    when b_ms is null or a_ms < b_ms then 'a'
    when a_ms is null or b_ms < a_ms then 'b'
    else 'draw' end;
  update private.races
     set host_run = host_next, guest_run = guest_next, host_next = null, guest_next = null, round = round + 1, winner = won,
         host_wins = host_wins + (won = 'a')::integer, guest_wins = guest_wins + (won = 'b')::integer, touched_at = now()
   where id = p_id;
  -- Só quem completa a pista pontua, e a mesma dupla vale até três corridas por dia.
  perform pg_advisory_xact_lock(hashtextextended(least(r.host_id, r.guest_id)::text || greatest(r.host_id, r.guest_id)::text, 10));
  if (select count(*) from private.race_points
       where user_id = r.host_id and rival_id = r.guest_id and (at at time zone 'America/Sao_Paulo')::date = private.today()) < 3
     and (a_ms is not null or b_ms is not null) then
    insert into private.race_points (user_id, rival_id, points) values
      (r.host_id, r.guest_id, case when a_ms is null then 0 when won = 'a' then 3 else 1 end),
      (r.guest_id, r.host_id, case when b_ms is null then 0 when won = 'b' then 3 else 1 end);
  end if;
end $$;

create function public.open_race(p_track text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 11));
  delete from private.races where touched_at < now() - interval '1 day';
  if (select count(*) from private.races where host_id = uid) >= 5 then
    delete from private.races where id = (select id from private.races where host_id = uid order by touched_at limit 1);
  end if;
  insert into private.races (code, track, host_id) values (private.new_code(), p_track, uid) returning id into new_id;
  return new_id;
end $$;

create function public.join_race(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  r private.races;
begin
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 1));
  if (select count(*) from private.code_misses where user_id = uid and at > now() - interval '1 hour') >= 20 then
    return jsonb_build_object('kind', 'blocked');
  end if;
  select * into r from private.races
   where code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')) and touched_at > now() - interval '1 day'
   for update;
  if r.id is null then
    insert into private.code_misses (user_id) values (uid);
    return jsonb_build_object('kind', 'none');
  end if;
  if r.host_id = uid then return jsonb_build_object('kind', 'own'); end if;
  if r.guest_id is not null and r.guest_id <> uid then return jsonb_build_object('kind', 'full'); end if;
  update private.races set guest_id = uid, touched_at = now() where id = r.id;
  return jsonb_build_object('kind', 'joined', 'id', r.id);
end $$;

-- Quem criou a sala troca a pista entre uma corrida e outra.
create function public.set_race_track(p_id uuid, p_track text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  update private.races set track = p_track, host_next = null, guest_next = null, touched_at = now()
   where id = p_id and host_id = uid;
  if not found then raise exception 'no_race' using errcode = 'P0001'; end if;
end $$;

-- p_track: a pista em que o robô correu; se ela mudou no meio, a corrida não vale.
create function public.send_race_run(p_id uuid, p_track text, p_run jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  r private.races;
begin
  perform private.check_run(p_run);
  select * into r from private.races where id = p_id and uid in (host_id, guest_id) for update;
  if r.id is null then raise exception 'no_race' using errcode = 'P0001'; end if;
  if r.track is distinct from p_track then raise exception 'track_changed' using errcode = 'P0001'; end if;
  update private.races set
    host_next = case when host_id = uid then p_run else host_next end,
    guest_next = case when guest_id = uid then p_run else guest_next end,
    touched_at = now()
  where id = p_id;
  perform private.start_race(p_id);
end $$;

-- p_round: a corrida que a tela já tem; os caminhos só voltam quando ela mudou.
create function public.race_state(p_id uuid, p_round integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  r private.races;
begin
  select * into r from private.races where id = p_id and uid in (host_id, guest_id);
  if r.id is null then raise exception 'no_race' using errcode = 'P0001'; end if;
  return jsonb_build_object(
    'code', r.code,
    'track', r.track,
    'side', case when r.host_id = uid then 'a' else 'b' end,
    'names', jsonb_build_object(
      'a', (select display_name from public.profiles where user_id = r.host_id),
      'b', (select display_name from public.profiles where user_id = r.guest_id)),
    'round', r.round,
    'runs', case when r.round > 0 and r.round is distinct from p_round then jsonb_build_object('a', r.host_run, 'b', r.guest_run) end,
    'winner', r.winner,
    'waiting', jsonb_build_object('a', r.host_next is not null, 'b', r.guest_next is not null),
    'wins', jsonb_build_object('a', r.host_wins, 'b', r.guest_wins)
  );
end $$;

create function public.leave_race(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from private.races r using (select private.me() as id) uid
   where r.id = p_id and uid.id in (r.host_id, r.guest_id)
$$;

-- Desafios da liga -------------------------------------------------------------
-- Sem turma, é para todo mundo com conta, e só quem administra o site lança.
create table private.race_challenges (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles (user_id) on delete set null,
  class_id uuid references public.classes (id) on delete cascade,
  title text not null,
  track text not null check (char_length(track) between 1 and 2000),
  due_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index on private.race_challenges (author_id);
create index on private.race_challenges (class_id);
alter table private.race_challenges enable row level security;

-- O robô vai junto, com o programa, para quem organiza poder repetir a corrida.
create table private.challenge_runs (
  challenge_id uuid not null references private.race_challenges (id) on delete cascade,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  ms integer,
  progress integer not null,
  robot jsonb not null check (jsonb_typeof(robot) = 'object' and octet_length(robot::text) <= 300000),
  tries integer not null default 1,
  sent_at timestamptz not null default now(),
  primary key (challenge_id, user_id)
);
create index on private.challenge_runs (user_id);
alter table private.challenge_runs enable row level security;

create function private.manages_challenge(c private.race_challenges, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case when c.class_id is null then private.is_site_admin()
              else exists (select 1 from public.classes where id = c.class_id and teacher_id = p_user) end
$$;
create function private.sees_challenge(c private.race_challenges, p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select c.class_id is null or private.manages_challenge(c, p_user)
      or exists (select 1 from public.class_members where class_id = c.class_id and user_id = p_user)
$$;
create function private.challenge_for(p_id uuid, p_user uuid, p_manage boolean) returns private.race_challenges
language plpgsql stable security definer set search_path = '' as $$
declare
  c private.race_challenges;
begin
  select * into c from private.race_challenges where id = p_id;
  if c.id is null or not private.sees_challenge(c, p_user) then
    raise exception 'no_challenge' using errcode = 'P0001';
  end if;
  if p_manage and not private.manages_challenge(c, p_user) then
    raise exception 'not_teacher' using errcode = '42501';
  end if;
  return c;
end $$;

-- Completou vale mais que não completou; depois o tempo; depois quem mandou antes.
create view private.challenge_places as
  select challenge_id, user_id, ms, progress, tries, sent_at, robot ->> 'name' as robot_name,
         row_number() over (partition by challenge_id order by ms nulls last, progress desc, sent_at, user_id) as place
    from private.challenge_runs;

create function public.create_race_challenge(p_title text, p_track text, p_due timestamptz, p_class uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  new_id uuid;
begin
  if p_class is null then perform private.require_site_admin(); else perform private.require_teacher(p_class); end if;
  if p_due is null or p_due < now() + interval '5 minutes' or p_due > now() + interval '120 days' then
    raise exception 'bad_due' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 12));
  if (select count(*) from private.race_challenges where author_id = uid) >= 100 then
    raise exception 'too_many_challenges' using errcode = 'P0001';
  end if;
  insert into private.race_challenges (author_id, class_id, title, track, due_at)
  values (uid, p_class, private.clean_name(p_title), p_track, p_due) returning id into new_id;
  return new_id;
end $$;

create function public.close_race_challenge(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.challenge_for(p_id, private.me(), true);
  update private.race_challenges set due_at = now() where id = p_id and due_at > now();
end $$;

create function public.delete_race_challenge(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.challenge_for(p_id, private.me(), true);
  delete from private.race_challenges where id = p_id;
end $$;

create function public.race_challenges() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', x.id, 'title', x.title, 'dueAt', x.due_at, 'open', x.due_at > now(), 'className', k.name,
      'runs', (select count(*) from private.challenge_runs r where r.challenge_id = x.id),
      'place', (select p.place from private.challenge_places p where p.challenge_id = x.id and p.user_id = uid)
    ) order by x.due_at > now() desc, x.due_at desc), '[]'::jsonb)
    from (select c.* from private.race_challenges c where private.sees_challenge(c, uid) order by c.due_at desc limit 60) x
    left join public.classes k on k.id = x.class_id
  );
end $$;

-- Quem organiza recebe também de quem é cada corrida, para conferir.
create function public.race_challenge(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  c private.race_challenges := private.challenge_for(p_id, uid, false);
  manages boolean := private.manages_challenge(c, uid);
begin
  return jsonb_build_object(
    'id', c.id, 'title', c.title, 'track', c.track, 'dueAt', c.due_at, 'open', c.due_at > now(), 'manages', manages,
    'className', (select name from public.classes where id = c.class_id),
    'ranking', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'place', r.place, 'name', f.display_name, 'me', r.user_id = uid, 'userId', case when manages then r.user_id end,
        'robot', r.robot_name, 'ms', r.ms, 'progress', r.progress, 'tries', r.tries
      ) order by r.place), '[]'::jsonb)
      from private.challenge_places r join public.profiles f on f.user_id = r.user_id
      where r.challenge_id = c.id and (r.place <= 200 or r.user_id = uid)
    )
  );
end $$;

-- Fica a melhor corrida. Volta true se esta é a melhor.
create function public.send_challenge_run(p_id uuid, p_run jsonb, p_robot jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  c private.race_challenges := private.challenge_for(p_id, uid, false);
  new_ms integer;
  new_progress integer;
  old private.challenge_runs;
begin
  if c.due_at <= now() then raise exception 'challenge_closed' using errcode = 'P0001'; end if;
  perform private.check_result(p_run);
  new_ms := (p_run ->> 'ms')::integer;
  new_progress := (p_run ->> 'progress')::integer;
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 13));
  select * into old from private.challenge_runs where challenge_id = p_id and user_id = uid;
  if old.user_id is null then
    insert into private.challenge_runs (challenge_id, user_id, ms, progress, robot) values (p_id, uid, new_ms, new_progress, p_robot);
    return true;
  end if;
  if coalesce(new_ms, 1000000) < coalesce(old.ms, 1000000) or (new_ms is null and old.ms is null and new_progress > old.progress) then
    update private.challenge_runs set ms = new_ms, progress = new_progress, robot = p_robot, tries = tries + 1, sent_at = now()
     where challenge_id = p_id and user_id = uid;
    return true;
  end if;
  update private.challenge_runs set tries = tries + 1 where challenge_id = p_id and user_id = uid;
  return false;
end $$;

create function public.challenge_robot(p_id uuid, p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.challenge_for(p_id, private.me(), true);
  return (select robot from private.challenge_runs where challenge_id = p_id and user_id = p_user);
end $$;

-- A própria pessoa, ou quem organiza.
create function public.remove_challenge_run(p_id uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  perform private.challenge_for(p_id, uid, p_user is distinct from uid);
  delete from private.challenge_runs where challenge_id = p_id and user_id = p_user;
end $$;

-- Tabela da liga: corridas entre duas pessoas mais os desafios abertos a todos que já terminaram.
-- Desafio de turma fica só na turma.
create function public.race_table(p_month boolean) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  since timestamptz := case when p_month then date_trunc('month', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo' else '-infinity' end;
begin
  return (
    with earned as (
      select user_id, points, (points = 3)::integer as win, 0 as podium from private.race_points where at >= since
      union all
      select p.user_id, case p.place when 1 then 10 when 2 then 7 when 3 then 5 when 4 then 3 else 1 end, 0, (p.place <= 3)::integer
        from private.challenge_places p join private.race_challenges c on c.id = p.challenge_id
       where c.class_id is null and c.due_at <= now() and c.due_at >= since and p.ms is not null
    ), total as (
      select user_id, sum(points) as points, sum(win) as wins, sum(podium) as podiums,
             rank() over (order by sum(points) desc) as place
        from earned group by user_id having sum(points) > 0
    )
    select coalesce(jsonb_agg(jsonb_build_object(
      'place', t.place, 'name', f.display_name, 'me', t.user_id = uid, 'points', t.points, 'wins', t.wins, 'podiums', t.podiums
    ) order by t.place, f.display_name), '[]'::jsonb)
    from total t join public.profiles f on f.user_id = t.user_id
    where t.place <= 50 or t.user_id = uid
  );
end $$;

-- Tudo isso entra em "Baixar meus dados" e no que o responsável baixa.
alter function private.data_of(uuid) rename to data_without_races;
create function private.data_of(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.data_without_races(p_user) || jsonb_build_object(
    'legoRobots', (select coalesce(jsonb_agg(doc order by updated_at desc), '[]'::jsonb) from private.lego_robots where user_id = p_user),
    'racePoints', (select coalesce(jsonb_agg(jsonb_build_object('at', at, 'points', points) order by at desc), '[]'::jsonb)
                     from private.race_points where user_id = p_user),
    'challengeRuns', (select coalesce(jsonb_agg(jsonb_build_object(
                        'challenge', c.title, 'ms', r.ms, 'progress', r.progress, 'tries', r.tries, 'sentAt', r.sent_at, 'robot', r.robot
                      ) order by r.sent_at desc), '[]'::jsonb)
                        from private.challenge_runs r join private.race_challenges c on c.id = r.challenge_id where r.user_id = p_user))
$$;

revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function
  public.list_lego_robots(), public.get_lego_robot(text), public.put_lego_robot(text, jsonb, bigint), public.delete_lego_robot(text, bigint),
  public.open_race(text), public.join_race(text), public.set_race_track(uuid, text), public.send_race_run(uuid, text, jsonb),
  public.race_state(uuid, integer), public.leave_race(uuid),
  public.create_race_challenge(text, text, timestamptz, uuid), public.close_race_challenge(uuid), public.delete_race_challenge(uuid),
  public.race_challenges(), public.race_challenge(uuid), public.send_challenge_run(uuid, jsonb, jsonb),
  public.challenge_robot(uuid, uuid), public.remove_challenge_run(uuid, uuid), public.race_table(boolean)
from public, anon, authenticated;
grant execute on function
  public.list_lego_robots(), public.get_lego_robot(text), public.put_lego_robot(text, jsonb, bigint), public.delete_lego_robot(text, bigint),
  public.open_race(text), public.join_race(text), public.set_race_track(uuid, text), public.send_race_run(uuid, text, jsonb),
  public.race_state(uuid, integer), public.leave_race(uuid),
  public.create_race_challenge(text, text, timestamptz, uuid), public.close_race_challenge(uuid), public.delete_race_challenge(uuid),
  public.race_challenges(), public.race_challenge(uuid), public.send_challenge_run(uuid, jsonb, jsonb),
  public.challenge_robot(uuid, uuid), public.remove_challenge_run(uuid, uuid), public.race_table(boolean)
to authenticated;
