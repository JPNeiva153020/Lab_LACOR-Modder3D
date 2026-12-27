-- Painel de quem administra o laboratório e contagem de uso.
--
-- Para dar acesso ao painel (a pessoa precisa ter conta):
--   insert into private.site_admins (email) values ('pessoa@exemplo.org');

create table private.site_admins (
  email text primary key check (email = lower(btrim(email)) and private.is_email(email)),
  added_at timestamptz not null default now()
);

create function private.is_site_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.state_of(auth.uid()) = 'ok'
     and exists (select 1 from private.site_admins where email = private.my_email())
$$;

create function private.require_site_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.me();
  if not private.is_site_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
end $$;

-- Uso --------------------------------------------------------------------------
-- Minutos por dia, pessoa e área. Quem não entrou é um número sorteado que muda todo dia.
create table private.usage_daily (
  day date not null,
  who uuid not null,
  user_id uuid references public.profiles (user_id) on delete cascade,
  area text not null check (area in ('inicio', 'eletronica', 'cad', 'montagem', 'arena', 'lego', 'sumo')),
  device text not null check (device in ('computador', 'tablet', 'celular')),
  minutes integer not null default 1,
  last_at timestamptz not null default now(),
  primary key (day, who, area)
);
create index on private.usage_daily (user_id);
create index on private.usage_daily (last_at);

create function private.today() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;

-- O navegador chama uma vez por minuto enquanto a pessoa mexe no sistema.
create function public.record_use(p_visitor uuid, p_area text, p_device text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := case when private.state_of(auth.uid()) = 'ok' then auth.uid() end;
  hoje date := private.today();
begin
  if p_visitor is null then return; end if;
  if not exists (select 1 from private.usage_daily where day = hoje and who = coalesce(uid, p_visitor)) then
    -- Sem conta qualquer um chama esta função: o dia tem um teto, para ninguém encher o banco.
    if uid is null and (select count(*) from private.usage_daily where day = hoje and user_id is null) >= 20000 then
      return;
    end if;
    delete from private.usage_daily where day < hoje - 90;
  end if;
  insert into private.usage_daily as u (day, who, user_id, area, device)
  values (hoje, coalesce(uid, p_visitor), uid, p_area, p_device)
  on conflict (day, who, area) do update
    set minutes = u.minutes + 1, last_at = now(), device = excluded.device
    where u.last_at < now() - interval '50 seconds';
end $$;

-- Painel -----------------------------------------------------------------------
create table private.admin_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  admin_email text not null,
  action text not null,
  target text not null
);

create function private.log_admin(p_action text, p_target text) returns void
language sql security definer set search_path = '' as $$
  insert into private.admin_log (admin_email, action, target) values (private.my_email(), p_action, p_target)
$$;

create function public.admin_overview(p_days integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  hoje date := private.today();
  first_day date := hoje - (least(greatest(p_days, 1), 90) - 1);
begin
  perform private.require_site_admin();
  return jsonb_build_object(
    'onlineAccounts', (select count(distinct who) from private.usage_daily where last_at > now() - interval '3 minutes' and user_id is not null),
    'onlineVisitors', (select count(distinct who) from private.usage_daily where last_at > now() - interval '3 minutes' and user_id is null),
    'activeAccounts', (select count(distinct user_id) from private.usage_daily where day >= first_day),
    'days', (
      select jsonb_agg(jsonb_build_object('day', d.day, 'accounts', d.accounts, 'visitors', d.visitors, 'minutes', d.minutes) order by d.day)
        from (
          select g.day::date as day,
                 count(distinct u.who) filter (where u.user_id is not null) as accounts,
                 count(distinct u.who) filter (where u.user_id is null) as visitors,
                 coalesce(sum(u.minutes), 0) as minutes
            from generate_series(first_day::timestamp, hoje::timestamp, interval '1 day') g (day)
            left join private.usage_daily u on u.day = g.day::date
           group by g.day
        ) d
    ),
    'areas', (
      select coalesce(jsonb_agg(jsonb_build_object('id', a.area, 'minutes', a.minutes) order by a.minutes desc), '[]'::jsonb)
        from (select area, sum(minutes) as minutes from private.usage_daily where day >= first_day group by area) a
    ),
    'devices', (
      select coalesce(jsonb_agg(jsonb_build_object('id', a.device, 'minutes', a.minutes) order by a.minutes desc), '[]'::jsonb)
        from (select device, sum(minutes) as minutes from private.usage_daily where day >= first_day group by device) a
    ),
    'totals', jsonb_build_object(
      'accounts', (select count(*) from public.profiles),
      'projects', (select count(*) from public.projects),
      'robots', (select count(*) from private.sumo_robots),
      'classes', (select count(*) from public.classes),
      'submissions', (select count(*) from public.submissions),
      'institutions', (select count(*) from private.institutions),
      'databaseBytes', pg_catalog.pg_database_size(pg_catalog.current_database())
    ),
    'log', (
      select coalesce(jsonb_agg(jsonb_build_object('at', l.at, 'admin', l.admin_email, 'action', l.action, 'target', l.target) order by l.id desc), '[]'::jsonb)
        from (select * from private.admin_log order by id desc limit 20) l
    )
  );
end $$;

-- Convidados e contas. Nunca mostra o conteúdo dos projetos.
create function public.admin_people() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_site_admin();
  return (
    select coalesce(jsonb_agg(p.info order by p.moment desc, p.email), '[]'::jsonb) from (
      select i.email, coalesce(used.last_at, i.created_at) as moment, jsonb_build_object(
        'email', i.email,
        'name', f.display_name,
        'teacher', i.teacher or exists (
          select 1 from private.institution_people x where x.email = i.email and x.accepted_at is not null and x.role in ('admin', 'teacher')),
        'invitedAt', i.created_at,
        'state', case when f.user_id is null then 'invited' else private.state_of(f.user_id) end,
        'hasGuardian', i.guardian_email is not null,
        'siteAdmin', exists (select 1 from private.site_admins s where s.email = i.email),
        'projects', (select count(*) from public.projects r where r.user_id = f.user_id),
        'lastUse', used.last_at,
        'minutes', coalesce(used.minutes, 0),
        'days', coalesce(used.days, 0)
      ) as info
        from private.invites i
        left join auth.users u on lower(u.email) = i.email
        left join public.profiles f on f.user_id = u.id
        left join lateral (
          select max(d.last_at) as last_at, sum(d.minutes) as minutes, count(distinct d.day) as days
            from private.usage_daily d where d.user_id = f.user_id and d.day > private.today() - 30
        ) used on true
       order by moment desc
       limit 2000
    ) p
  );
end $$;

-- Aluno com menos de 17 anos continua entrando só pela instituição, com o responsável.
create function public.admin_invite(p_email text, p_teacher boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mail text := lower(btrim(p_email));
begin
  perform private.require_site_admin();
  if not private.is_email(mail) then
    raise exception 'bad_email' using errcode = 'P0001';
  end if;
  if exists (select 1 from private.invites where email = mail and guardian_email is not null) then
    raise exception 'has_guardian' using errcode = 'P0001';
  end if;
  insert into private.invites (email, teacher) values (mail, coalesce(p_teacher, false))
  on conflict (email) do update set teacher = excluded.teacher;
  perform private.log_admin(case when p_teacher then 'invite_teacher' else 'invite' end, mail);
end $$;

-- Só convite que ninguém usou: apagar conta é da própria pessoa ou do responsável.
create function public.admin_cancel_invite(p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mail text := lower(btrim(p_email));
begin
  perform private.require_site_admin();
  if exists (select 1 from auth.users where lower(email) = mail) then
    raise exception 'has_account' using errcode = 'P0001';
  end if;
  delete from private.institution_people where email = mail;
  delete from private.invites where email = mail;
  perform private.log_admin('cancel_invite', mail);
end $$;

create function public.admin_create_institution(p_name text, p_email text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  new_id uuid;
begin
  perform private.require_site_admin();
  if exists (select 1 from private.invites where email = lower(btrim(p_email)) and guardian_email is not null) then
    raise exception 'has_guardian' using errcode = 'P0001';
  end if;
  new_id := private.create_institution(p_name, p_email);
  perform private.log_admin('institution', private.clean_name(p_name));
  return new_id;
end $$;

-- Perfil e exportação ----------------------------------------------------------
alter function public.my_profile() rename to profile_without_admin;
alter function public.profile_without_admin() set schema private;
create function public.my_profile() returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.profile_without_admin() || jsonb_build_object('siteAdmin', private.is_site_admin())
$$;

alter function private.data_of(uuid) rename to data_without_usage;
create function private.data_of(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.data_without_usage(p_user) || jsonb_build_object(
    'usage', (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'area', area, 'device', device, 'minutes', minutes) order by day, area), '[]'::jsonb)
                from private.usage_daily where user_id = p_user))
$$;

alter table private.site_admins enable row level security;
alter table private.usage_daily enable row level security;
alter table private.admin_log enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function
  public.my_profile(),
  public.record_use(uuid, text, text),
  public.admin_overview(integer),
  public.admin_people(),
  public.admin_invite(text, boolean),
  public.admin_cancel_invite(text),
  public.admin_create_institution(text, text)
from public, anon, authenticated;
grant execute on function public.record_use(uuid, text, text) to anon, authenticated;
grant execute on function
  public.my_profile(),
  public.admin_overview(integer),
  public.admin_people(),
  public.admin_invite(text, boolean),
  public.admin_cancel_invite(text),
  public.admin_create_institution(text, text)
to authenticated;
