-- Área educacional: respostas, aulas, simulados e certificados de cada pessoa.
-- O professor vê o estudo de quem está na turma dele; quem administra o laboratório vê todos.

-- Quem administra pode tudo que um professor pode.
create or replace function private.can_teach(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join private.invites i on i.email = lower(u.email)
     where u.id = p_user and i.teacher
  ) or exists (
    select 1 from auth.users u join private.institution_people p on p.email = lower(u.email)
     where u.id = p_user and p.accepted_at is not null and p.role in ('admin', 'teacher')
  ) or exists (
    select 1 from auth.users u join private.site_admins a on a.email = lower(u.email)
     where u.id = p_user
  )
$$;

create or replace function public.create_class(p_name text, p_institution uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  mail text := private.my_email();
  new_id uuid;
begin
  if not (case when p_institution is null
    then private.is_site_admin() or exists (select 1 from private.invites where email = mail and teacher)
    else coalesce(private.role_in(p_institution, mail) in ('admin', 'teacher'), false) end)
  then
    raise exception 'not_teacher' using errcode = '42501';
  end if;
  if (select count(*) from public.classes where teacher_id = uid) >= 30 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
  insert into public.classes (teacher_id, name, code, institution_id)
  values (uid, private.clean_name(p_name), private.new_code(), p_institution) returning id into new_id;
  return new_id;
end $$;

create or replace function public.my_profile() returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.profile_without_admin() || jsonb_build_object('siteAdmin', private.is_site_admin())
    || case when private.is_site_admin() then jsonb_build_object('ownClasses', true) else '{}'::jsonb end
$$;

-- Tabelas ----------------------------------------------------------------------
-- Respostas somadas por dia, matéria e nível: o tamanho não cresce com o número de questões.
create table private.study_days (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  day date not null,
  subject text not null check (subject ~ '^[a-z0-9-]{2,30}$'),
  level smallint not null check (level between 1 and 3),
  hits integer not null default 0 check (hits >= 0),
  total integer not null default 0 check (total >= hits),
  primary key (user_id, day, subject, level)
);

-- Aulas lidas, códigos resolvidos e o que foi feito no laboratório.
create table private.study_done (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  kind text not null check (kind in ('aula', 'codigo', 'modulo', 'projeto', 'missao')),
  item text not null check (item ~ '^[A-Za-z0-9:_.-]{1,80}$'),
  score smallint check (score between 0 and 100),
  at timestamptz not null default now(),
  primary key (user_id, kind, item)
);

create table private.study_exams (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  id uuid not null,
  at timestamptz not null default now(),
  kind text not null check (kind in ('livre', 'completo', 'materia', 'pratico')),
  subject text check (subject ~ '^[a-z0-9-]{2,30}$'),
  hits integer not null check (hits >= 0),
  total integer not null check (total between 1 and 200 and total >= hits),
  seconds integer not null check (seconds between 0 and 86400),
  primary key (user_id, id)
);
create index on private.study_exams (user_id, at desc);

-- Último envio de cada aparelho: internet que cai no meio não conta a mesma resposta duas vezes.
create table private.study_batches (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  device uuid not null,
  batch uuid not null,
  at timestamptz not null default now(),
  primary key (user_id, device)
);

create table private.certificates (
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{10}$'),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  track text not null check (track ~ '^[a-z0-9:-]{2,50}$'),
  name text not null,
  at timestamptz not null default now(),
  unique (user_id, track)
);

-- Leitura ----------------------------------------------------------------------
create function private.study_of(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'answers', (select coalesce(jsonb_agg(jsonb_build_object('subject', s.subject, 'level', s.level, 'hits', s.hits, 'total', s.total)), '[]'::jsonb)
                  from (select subject, level, sum(hits) as hits, sum(total) as total
                          from private.study_days where user_id = p_user group by subject, level) s),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'hits', d.hits, 'total', d.total) order by d.day), '[]'::jsonb)
               from (select day, sum(hits) as hits, sum(total) as total
                       from private.study_days where user_id = p_user group by day order by day desc limit 400) d),
    'done', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'item', item, 'score', score, 'at', at) order by at), '[]'::jsonb)
               from private.study_done where user_id = p_user),
    'exams', (select coalesce(jsonb_agg(jsonb_build_object('id', e.id, 'at', e.at, 'kind', e.kind, 'subject', e.subject, 'hits', e.hits, 'total', e.total, 'seconds', e.seconds) order by e.at desc), '[]'::jsonb)
                from private.study_exams e where user_id = p_user),
    'certificates', (select coalesce(jsonb_agg(jsonb_build_object('code', code, 'track', track, 'name', name, 'at', at) order by at), '[]'::jsonb)
                       from private.certificates where user_id = p_user)
  )
$$;

create function public.my_study() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  return private.study_of(private.me());
end $$;

-- Gravação ---------------------------------------------------------------------
-- p = { device, batch, answers: [{subject, level, hits, total}], done: [{kind, item, score}], exams: [{id, kind, subject, hits, total, seconds}] }
create function public.save_study(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  hoje date := private.today();
begin
  if pg_catalog.length(p::text) > 200000 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
  -- Uma gravação por vez para cada pessoa.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text, 7));
  if exists (select 1 from private.study_batches where user_id = uid and device = (p->>'device')::uuid and batch = (p->>'batch')::uuid) then
    return private.study_of(uid);
  end if;
  insert into private.study_batches (user_id, device, batch) values (uid, (p->>'device')::uuid, (p->>'batch')::uuid)
  on conflict (user_id, device) do update set batch = excluded.batch, at = now();
  delete from private.study_batches where user_id = uid and device in (
    select device from private.study_batches where user_id = uid order by at desc offset 20);

  insert into private.study_days as d (user_id, day, subject, level, hits, total)
  select uid, hoje, a.subject, a.level, sum(a.hits), sum(a.total)
    from jsonb_to_recordset(coalesce(p->'answers', '[]'::jsonb)) as a (subject text, level smallint, hits integer, total integer)
   where a.total between 1 and 2000 and a.hits between 0 and a.total
   group by a.subject, a.level
  on conflict (user_id, day, subject, level) do update set hits = d.hits + excluded.hits, total = d.total + excluded.total;
  if (select count(*) from private.study_days where user_id = uid and day = hoje) > 150 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;

  insert into private.study_done as d (user_id, kind, item, score)
  select uid, x.kind, x.item, max(x.score)
    from jsonb_to_recordset(coalesce(p->'done', '[]'::jsonb)) as x (kind text, item text, score smallint)
   group by x.kind, x.item
  on conflict (user_id, kind, item) do update set score = excluded.score
    where excluded.score is not null and (d.score is null or excluded.score > d.score);
  if (select count(*) from private.study_done where user_id = uid) > 3000 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;

  insert into private.study_exams (user_id, id, kind, subject, hits, total, seconds)
  select uid, e.id, e.kind, e.subject, e.hits, e.total, least(greatest(e.seconds, 0), 86400)
    from jsonb_to_recordset(coalesce(p->'exams', '[]'::jsonb)) as e (id uuid, kind text, subject text, hits integer, total integer, seconds integer)
  on conflict do nothing;
  delete from private.study_exams where user_id = uid and id in (
    select id from private.study_exams where user_id = uid order by at desc offset 300);
  return private.study_of(uid);
end $$;

-- Certificados -----------------------------------------------------------------
create function private.earned(p_user uuid, p_track text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    -- Prova da matéria: pelo menos 10 questões e 70% de acerto, com as três aulas lidas.
    when p_track like 'materia:%' then
      exists (select 1 from private.study_exams where user_id = p_user and kind = 'materia' and subject = pg_catalog.substr(p_track, 9) and total >= 10 and hits * 10 >= total * 7)
      and (select count(*) from private.study_done where user_id = p_user and kind = 'aula' and item like pg_catalog.substr(p_track, 9) || ':%') >= 3
    when p_track = 'computacao' then
      exists (select 1 from private.study_exams where user_id = p_user and kind = 'completo' and total >= 35 and hits * 10 >= total * 7)
    when p_track in ('codigo:python', 'codigo:javascript', 'codigo:c', 'codigo:java', 'codigo:sql') then
      (select count(*) from private.study_done where user_id = p_user and kind = 'codigo' and item like '%:' || pg_catalog.substr(p_track, 8)) >= case p_track when 'codigo:sql' then 10 else 15 end
    when p_track = 'robotica' then
      (select count(*) from private.study_done where user_id = p_user and kind = 'modulo' and score >= 4) >= 14
    when p_track in ('projetos-25', 'projetos-60', 'projetos-100') then
      (select count(*) from private.study_done where user_id = p_user and kind = 'projeto') >= pg_catalog.substr(p_track, 10)::integer
    else false
  end
$$;

create function public.issue_certificate(p_track text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  letters constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea := pg_catalog.uuid_send(pg_catalog.gen_random_uuid());
  new_code text := '';
begin
  if not coalesce(private.earned(uid, p_track), false) then
    raise exception 'not_earned' using errcode = 'P0001';
  end if;
  -- Os bytes 6 e 8 do uuid têm partes fixas; ficam de fora.
  for i in 0..11 loop
    continue when i in (6, 8);
    new_code := new_code || pg_catalog.substr(letters, 1 + pg_catalog.get_byte(bytes, i) % 32, 1);
  end loop;
  insert into private.certificates (code, user_id, track, name)
  select new_code, uid, p_track, display_name from public.profiles where user_id = uid
  on conflict (user_id, track) do nothing;
  return (select jsonb_build_object('code', code, 'track', track, 'name', name, 'at', at) from private.certificates where user_id = uid and track = p_track);
end $$;

-- Quem tem o código confere o certificado; precisa ter conta no laboratório.
create function public.check_certificate(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.me();
  return (select jsonb_build_object('code', code, 'track', track, 'name', name, 'at', at)
            from private.certificates where code = pg_catalog.upper(pg_catalog.regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')));
end $$;

-- Professor e administração ----------------------------------------------------
create function private.study_line(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', f.user_id,
    'name', f.display_name,
    'hits', coalesce(a.hits, 0),
    'total', coalesce(a.total, 0),
    'week', coalesce(a.week, 0),
    'activeDays', coalesce(a.days, 0),
    'lastDay', a.last_day,
    'subjects', (select coalesce(jsonb_object_agg(s.subject, jsonb_build_array(s.hits, s.total)), '{}'::jsonb)
                   from (select subject, sum(hits) as hits, sum(total) as total from private.study_days where user_id = p_user group by subject) s),
    'lessons', (select count(*) from private.study_done where user_id = p_user and kind = 'aula'),
    'codes', (select count(*) from private.study_done where user_id = p_user and kind = 'codigo'),
    'projects', (select count(*) from private.study_done where user_id = p_user and kind = 'projeto'),
    'exams', (select count(*) from private.study_exams where user_id = p_user),
    'examScore', (select pg_catalog.round(avg(hits * 100.0 / total)) from private.study_exams where user_id = p_user),
    'certificates', (select count(*) from private.certificates where user_id = p_user)
  )
    from public.profiles f
    left join lateral (
      select sum(hits) as hits, sum(total) as total, count(distinct day) as days, max(day) as last_day,
             sum(total) filter (where day > private.today() - 7) as week
        from private.study_days where user_id = p_user
    ) a on true
   where f.user_id = p_user
$$;

create function public.study_classes() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  todas boolean := private.is_site_admin();
begin
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', c.id, 'name', c.name, 'mine', c.teacher_id = uid, 'teacher', f.display_name,
             'students', (select count(*) from public.class_members m where m.class_id = c.id)
           ) order by c.teacher_id = uid desc, c.name), '[]'::jsonb)
      from public.classes c join public.profiles f on f.user_id = c.teacher_id
     where c.teacher_id = uid or todas
  );
end $$;

create function private.require_reader(p_class uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_site_admin() then
    perform private.require_teacher(p_class);
  end if;
end $$;

create function public.class_study(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_reader(p_class);
  return (select coalesce(jsonb_agg(private.study_line(m.user_id)), '[]'::jsonb) from public.class_members m where m.class_id = p_class);
end $$;

create function public.student_study(p_class uuid, p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_reader(p_class);
  if not exists (select 1 from public.class_members where class_id = p_class and user_id = p_user) then
    raise exception 'not_teacher' using errcode = '42501';
  end if;
  return private.study_of(p_user) || jsonb_build_object('name', (select display_name from public.profiles where user_id = p_user));
end $$;

create function public.admin_study() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_site_admin();
  return (
    select coalesce(jsonb_agg(private.study_line(x.user_id) || jsonb_build_object('email', x.email)), '[]'::jsonb)
      from (select f.user_id, lower(u.email) as email from public.profiles f join auth.users u on u.id = f.user_id
             order by f.terms_accepted_at desc limit 1000) x
  );
end $$;

-- Abrir o estudo de uma pessoa fica no registro da administração.
create function public.admin_person_study(p_user uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_site_admin();
  perform private.log_admin('study', (select lower(email) from auth.users where id = p_user));
  return private.study_of(p_user) || jsonb_build_object('name', (select display_name from public.profiles where user_id = p_user));
end $$;

-- Uso, exportação e permissões ---------------------------------------------------
alter table private.usage_daily drop constraint usage_daily_area_check;
alter table private.usage_daily add constraint usage_daily_area_check
  check (area in ('inicio', 'eletronica', 'cad', 'montagem', 'arena', 'lego', 'sumo', 'estudos'));

alter function private.data_of(uuid) rename to data_without_study;
create function private.data_of(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.data_without_study(p_user) || jsonb_build_object('study', private.study_of(p_user))
$$;

alter table private.study_days enable row level security;
alter table private.study_done enable row level security;
alter table private.study_exams enable row level security;
alter table private.study_batches enable row level security;
alter table private.certificates enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function
  public.my_study(), public.save_study(jsonb), public.issue_certificate(text), public.check_certificate(text),
  public.study_classes(), public.class_study(uuid), public.student_study(uuid, uuid), public.admin_study(), public.admin_person_study(uuid)
from public, anon, authenticated;
grant execute on function
  public.my_study(), public.save_study(jsonb), public.issue_certificate(text), public.check_certificate(text),
  public.study_classes(), public.class_study(uuid), public.student_study(uuid, uuid), public.admin_study(), public.admin_person_study(uuid)
to authenticated;
