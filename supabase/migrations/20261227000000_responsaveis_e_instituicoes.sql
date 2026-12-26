-- Onda 6C: responsável autoriza a conta do aluno, instituições com seus professores e turmas,
-- lixeira de 30 dias e versões anteriores.
--
-- Para criar uma instituição, com quem vai cuidar dela:
--   select private.create_institution('Escola Exemplo', 'direcao@exemplo.org');

-- Instituições -----------------------------------------------------------------
create table private.institutions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);
-- Por e-mail, porque a pessoa pode ainda não ter conta. Quem já tem conta precisa aceitar.
create table private.institution_people (
  institution_id uuid not null references private.institutions (id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin', 'teacher', 'student')),
  added_at timestamptz not null default now(),
  accepted_at timestamptz,
  primary key (institution_id, email)
);
create index on private.institution_people (email);
alter table private.institutions enable row level security;
alter table private.institution_people enable row level security;

alter table public.classes add column institution_id uuid references private.institutions (id) on delete set null;
create index on public.classes (institution_id);

-- Responsável ------------------------------------------------------------------
-- Convite com responsável é de quem tem menos de 17 anos: não pedimos data de nascimento.
alter table private.invites
  add column guardian_email text check (guardian_email = lower(btrim(guardian_email)) and guardian_email <> email),
  add column set_by uuid references private.institutions (id) on delete set null;

alter table public.profiles add column guardian_email text;
alter table public.profiles alter column adult_declared_at drop not null, alter column adult_declared_at drop default;
create index on public.profiles (guardian_email) where guardian_email is not null;

create table private.guardian_consents (
  minor_id uuid primary key references public.profiles (user_id) on delete cascade,
  guardian_id uuid not null references public.profiles (user_id) on delete cascade,
  terms_version text not null,
  authorized_at timestamptz not null default now(),
  revoked_at timestamptz
);
create index on private.guardian_consents (guardian_id);
alter table private.guardian_consents enable row level security;

create function private.state_of(p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case
      when p.guardian_email is null then case when p.adult_declared_at is null then 'no_profile' else 'ok' end
      when exists (
        select 1 from private.guardian_consents c join auth.users g on g.id = c.guardian_id
         where c.minor_id = p.user_id and c.revoked_at is null and lower(g.email) = p.guardian_email
      ) then 'ok'
      else 'guardian_pending'
    end
    from public.profiles p where p.user_id = p_user
  ), 'no_profile')
$$;

create function public.account_state() returns text
language sql stable security definer set search_path = '' as $$ select private.state_of(auth.uid()) $$;

create function private.my_email() returns text
language sql stable security definer set search_path = '' as $$
  select lower(email) from auth.users where id = auth.uid()
$$;

-- Todas as funções passam por aqui: conta sem autorização do responsável não faz nada.
create or replace function private.me() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  v text := private.state_of(auth.uid());
begin
  if v <> 'ok' then
    raise exception '%', v using errcode = '42501';
  end if;
  return auth.uid();
end $$;

-- A mesma trava para quem tentar as tabelas direto.
create policy "só conta liberada" on public.projects as restrictive
  for all to authenticated using ((select public.account_state()) = 'ok');
create policy "só conta liberada" on public.project_members as restrictive
  for all to authenticated using ((select public.account_state()) = 'ok');

create or replace function public.list_projects() returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
declare
  v text := public.account_state();
begin
  if v <> 'ok' then
    raise exception '%', v using errcode = '42501';
  end if;
  return (
    select coalesce(
      jsonb_agg(jsonb_build_object('projectId', project_id, 'rev', rev, 'team', case
        when user_id <> auth.uid() then 'member'
        when exists (
          select 1 from public.project_members m where m.owner_id = projects.user_id and m.project_id = projects.project_id
        ) then 'owner'
      end)),
      '[]'::jsonb
    ) from public.projects
  );
end $$;

-- Papel de quem chamou naquela instituição; null se não é de lá ou ainda não aceitou.
create function private.role_in(p_institution uuid, p_email text) returns text
language sql stable security definer set search_path = '' as $$
  select role from private.institution_people
   where institution_id = p_institution and email = p_email and accepted_at is not null
$$;

create function private.require_admin(p_institution uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.me();
  if private.role_in(p_institution, private.my_email()) is distinct from 'admin' then
    raise exception 'not_admin' using errcode = '42501';
  end if;
end $$;

create or replace function private.can_teach(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join private.invites i on i.email = lower(u.email)
     where u.id = p_user and i.teacher
  ) or exists (
    select 1 from auth.users u join private.institution_people p on p.email = lower(u.email)
     where u.id = p_user and p.accepted_at is not null and p.role in ('admin', 'teacher')
  )
$$;

create function private.is_email(p text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(char_length(p) <= 254 and p ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$', false)
$$;

create function private.create_institution(p_name text, p_admin_email text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  mail text := lower(btrim(p_admin_email));
  new_id uuid;
begin
  if not private.is_email(mail) then raise exception 'bad_email'; end if;
  insert into private.institutions (name) values (private.clean_name(p_name)) returning id into new_id;
  insert into private.invites (email) values (mail) on conflict do nothing;
  insert into private.institution_people (institution_id, email, role) values (new_id, mail, 'admin');
  return new_id;
end $$;

-- Tira da instituição e das turmas dela. Quem dá aula precisa passar as turmas antes.
create function private.leave_institution(p_institution uuid, p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select id from auth.users where lower(email) = p_email);
begin
  if exists (select 1 from public.classes where institution_id = p_institution and teacher_id = uid) then
    raise exception 'has_classes' using errcode = 'P0001';
  end if;
  delete from public.class_members m using public.classes c
   where c.id = m.class_id and c.institution_id = p_institution and m.user_id = uid;
  delete from private.institution_people where institution_id = p_institution and email = p_email;
end $$;

create function public.answer_institution(p_id uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mail text;
begin
  perform private.me();
  mail := private.my_email();
  if p_accept then
    update private.institution_people set accepted_at = coalesce(accepted_at, now())
     where institution_id = p_id and email = mail;
    return;
  end if;
  if private.role_in(p_id, mail) = 'admin' and not exists (
    select 1 from private.institution_people
     where institution_id = p_id and email <> mail and role = 'admin' and accepted_at is not null
  ) then
    raise exception 'last_admin' using errcode = 'P0001';
  end if;
  perform private.leave_institution(p_id, mail);
end $$;

-- p_people: [{"email": "...", "role": "student", "guardian": "..." | null}]
-- Quem não puder entrar volta em "refused" com o motivo; os outros entram.
create function public.add_people(p_id uuid, p_people jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  item jsonb;
  mail text;
  guardian text;
  new_role text;
  inv private.invites;
  old private.institution_people;
  uid uuid;
  reason text;
  added integer := 0;
  refused jsonb := '[]'::jsonb;
begin
  perform private.require_admin(p_id);
  if jsonb_typeof(p_people) is distinct from 'array' or jsonb_array_length(p_people) > 200 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
  perform 1 from private.institutions where id = p_id for update;
  for item in select * from jsonb_array_elements(p_people) loop
    mail := lower(btrim(item ->> 'email'));
    guardian := nullif(lower(btrim(item ->> 'guardian')), '');
    new_role := item ->> 'role';
    inv := null; old := null; uid := null; reason := null;
    select * into inv from private.invites where email = mail;
    select * into old from private.institution_people where institution_id = p_id and email = mail;
    select id into uid from auth.users where lower(email) = mail;

    if not private.is_email(mail) or new_role is null or new_role not in ('admin', 'teacher', 'student') then
      reason := 'bad_email';
    elsif guardian is not null and (not private.is_email(guardian) or guardian = mail or new_role <> 'student') then
      reason := 'bad_guardian';
    elsif mail = private.my_email() then
      reason := 'yourself';
    elsif old.email is null and (select count(*) from private.institution_people where institution_id = p_id) >= 2000 then
      reason := 'full';
    elsif new_role <> 'student' and inv.guardian_email is not null then
      reason := 'has_guardian';
    elsif old.role <> new_role and exists (
      select 1 from public.classes where institution_id = p_id and teacher_id = uid
    ) then
      reason := 'has_classes';
    elsif guardian is not null and inv.email is not null and inv.guardian_email is distinct from guardian and (
      -- O responsável pode ver os projetos: a escola não o troca depois da primeira autorização,
      -- nem coloca um em conta de quem já se declarou maior ou foi convidado por outro.
      inv.set_by is distinct from p_id
      or exists (select 1 from public.profiles where user_id = uid and guardian_email is null)
      or exists (select 1 from private.guardian_consents where minor_id = uid)
    ) then
      reason := 'guardian_locked';
    end if;
    if reason is not null then
      refused := refused || jsonb_build_object('email', coalesce(mail, ''), 'reason', reason);
      continue;
    end if;

    if inv.email is null then
      insert into private.invites (email, guardian_email, set_by) values (
        mail, coalesce(guardian, (select guardian_email from public.profiles where user_id = uid)), p_id
      );
    elsif guardian is not null then
      update private.invites set guardian_email = guardian where email = mail;
      update public.profiles set guardian_email = guardian where user_id = uid;
    end if;
    if guardian is not null then
      insert into private.invites (email, set_by) values (guardian, p_id) on conflict do nothing;
    end if;
    insert into private.institution_people (institution_id, email, role) values (p_id, mail, new_role)
    on conflict (institution_id, email) do update set role = excluded.role;
    added := added + 1;
  end loop;
  return jsonb_build_object('added', added, 'refused', refused);
end $$;

create function public.remove_person(p_id uuid, p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mail text := lower(btrim(p_email));
  guardian text;
begin
  perform private.require_admin(p_id);
  if mail = private.my_email() then
    raise exception 'yourself' using errcode = 'P0001';
  end if;
  if not exists (select 1 from private.institution_people where institution_id = p_id and email = mail) then
    return;
  end if;
  perform private.leave_institution(p_id, mail);
  -- Convite que só esta instituição fez e ninguém usou deixa de valer. Conta que já existe continua.
  delete from private.invites i where i.email = mail and i.set_by = p_id
    and not exists (select 1 from auth.users u where lower(u.email) = i.email)
    and not exists (select 1 from private.institution_people x where x.email = i.email)
    and not exists (select 1 from private.invites w where w.guardian_email = i.email)
  returning guardian_email into guardian;
  delete from private.invites i where i.email = guardian and i.set_by = p_id
    and not exists (select 1 from auth.users u where lower(u.email) = i.email)
    and not exists (select 1 from private.institution_people x where x.email = i.email)
    and not exists (select 1 from private.invites w where w.guardian_email = i.email);
end $$;

-- Nome e situação só aparecem depois que a pessoa entrou e aceitou.
create function public.institution_detail(p_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_admin(p_id);
  return jsonb_build_object(
    'id', p_id,
    'name', (select name from private.institutions where id = p_id),
    'people', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'email', x.email, 'role', x.role,
        'userId', case when x.accepted_at is not null then p.user_id end,
        'name', case when x.accepted_at is not null then p.display_name end,
        'guardian', case when i.set_by = p_id then i.guardian_email end,
        'status', case
          when x.accepted_at is null or p.user_id is null then 'invited'
          when private.state_of(p.user_id) = 'guardian_pending' then 'waiting'
          else 'active' end
      ) order by x.role, coalesce(p.display_name, x.email)), '[]'::jsonb)
      from private.institution_people x
      left join private.invites i on i.email = x.email
      left join auth.users u on lower(u.email) = x.email
      left join public.profiles p on p.user_id = u.id
      where x.institution_id = p_id
    ),
    'classes', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'name', c.name, 'teacherId', c.teacher_id, 'teacher', t.display_name,
        'students', (select count(*) from public.class_members m where m.class_id = c.id)
      ) order by c.created_at desc), '[]'::jsonb)
      from public.classes c join public.profiles t on t.user_id = c.teacher_id where c.institution_id = p_id
    )
  );
end $$;

-- Quem recebe a turma passa a ver as entregas dela.
create function public.transfer_class(p_class uuid, p_to uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  inst uuid := (select institution_id from public.classes where id = p_class);
begin
  perform private.require_admin(inst);
  if coalesce(private.role_in(inst, (select lower(email) from auth.users where id = p_to)), 'student') = 'student' then
    raise exception 'not_teacher' using errcode = '42501';
  end if;
  update public.classes set teacher_id = p_to where id = p_class;
  delete from public.class_members where class_id = p_class and user_id = p_to;
end $$;

-- Turmas da instituição --------------------------------------------------------
drop function public.create_class(text);
create function public.create_class(p_name text, p_institution uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  mail text := private.my_email();
  new_id uuid;
begin
  if not (case when p_institution is null
    then exists (select 1 from private.invites where email = mail and teacher)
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

create or replace function public.my_classes() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'name', c.name, 'teaching', c.teacher_id = uid.id, 'teacher', t.display_name, 'institution', i.name
  ) order by c.created_at desc), '[]'::jsonb)
  from (select private.me() as id) uid
  join public.classes c on c.teacher_id = uid.id
    or exists (select 1 from public.class_members m where m.class_id = c.id and m.user_id = uid.id)
  join public.profiles t on t.user_id = c.teacher_id
  left join private.institutions i on i.id = c.institution_id
$$;

-- Igual à da 6B, mais uma regra: turma de instituição só recebe gente dela.
create or replace function public.join_with_code(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  code_in text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  c public.classes;
  s private.project_shares;
begin
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 1));
  if (select count(*) from private.code_misses where user_id = uid and at > now() - interval '1 hour') >= 20 then
    return jsonb_build_object('kind', 'blocked');
  end if;

  select * into c from public.classes where code = code_in;
  if c.id is not null then
    if c.teacher_id = uid then return jsonb_build_object('kind', 'own'); end if;
    if c.institution_id is not null and private.role_in(c.institution_id, private.my_email()) is null then
      return jsonb_build_object('kind', 'outside', 'name', (select name from private.institutions where id = c.institution_id));
    end if;
    perform 1 from public.classes where id = c.id for update;
    if (select count(*) from public.class_members where class_id = c.id) >= 100 then
      return jsonb_build_object('kind', 'full');
    end if;
    insert into public.class_members (class_id, user_id) values (c.id, uid) on conflict do nothing;
    return jsonb_build_object('kind', 'class', 'id', c.id, 'name', c.name);
  end if;

  select * into s from private.project_shares where team_code = code_in for update;
  if s.owner_id is not null then
    if exists (select 1 from public.projects where user_id = uid and project_id = s.project_id) then
      return jsonb_build_object('kind', 'own');
    end if;
    if (select count(*) from public.project_members where owner_id = s.owner_id and project_id = s.project_id) >= 10 then
      return jsonb_build_object('kind', 'full');
    end if;
    insert into public.project_members (user_id, project_id, owner_id)
    values (uid, s.project_id, s.owner_id) on conflict do nothing;
    return jsonb_build_object('kind', 'project', 'id', s.project_id, 'name', (
      select doc -> 'metadata' ->> 'name' from public.projects where user_id = s.owner_id and project_id = s.project_id
    ));
  end if;

  delete from private.code_misses where user_id = uid and at < now() - interval '1 day';
  insert into private.code_misses (user_id) values (uid);
  return jsonb_build_object('kind', 'none');
end $$;

-- Conta com responsável não publica projeto na internet.
create function private.no_minor_links() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.view_token is not null and exists (
    select 1 from public.profiles where user_id = new.owner_id and guardian_email is not null
  ) then
    raise exception 'minor_no_link' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger no_minor_links before insert or update on private.project_shares
  for each row execute function private.no_minor_links();

-- Lixeira e versões ------------------------------------------------------------
alter table public.projects add column updated_by uuid;

create table private.project_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  project_id text not null,
  name text not null,
  doc jsonb not null,
  size_bytes integer not null,
  saved_at timestamptz not null,
  saved_by uuid,
  -- Preenchido: está na lixeira. Vazio: é uma versão anterior.
  trashed_at timestamptz
);
create index on private.project_history (user_id, project_id, saved_at);
create index on private.project_history (trashed_at) where trashed_at is not null;
alter table private.project_history enable row level security;

create function private.stamp_author() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.updated_by := auth.uid();
  return new;
end $$;
create trigger stamp_author before insert or update on public.projects
  for each row execute function private.stamp_author();

create function private.keep_history() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    -- Uma a cada 30 minutos de trabalho, e sempre que o projeto encolhe pela metade.
    if old.doc = new.doc or (new.size_bytes * 2 > old.size_bytes and exists (
      select 1 from private.project_history h
       where h.user_id = old.user_id and h.project_id = old.project_id and h.trashed_at is null
         and h.saved_at > old.updated_at - interval '30 minutes'
    )) then
      return null;
    end if;
  else
    -- Apagar a conta leva tudo: aí o perfil já não existe, e nada vai para a lixeira.
    if not exists (select 1 from public.profiles where user_id = old.user_id) then
      return null;
    end if;
    delete from private.project_history
     where user_id = old.user_id and project_id = old.project_id and trashed_at is null;
  end if;

  insert into private.project_history (user_id, project_id, name, doc, size_bytes, saved_at, saved_by, trashed_at)
  values (
    old.user_id, old.project_id, left(coalesce(old.doc -> 'metadata' ->> 'name', old.project_id), 200),
    old.doc, old.size_bytes, old.updated_at, old.updated_by, case when tg_op = 'DELETE' then now() end
  );

  delete from private.project_history where trashed_at < now() - interval '30 days';
  -- 20 versões por projeto; 50 MB por conta, tirando primeiro as versões mais antigas.
  delete from private.project_history where id in (
    select id from (
      select id, trashed_at, row_number() over (partition by project_id, trashed_at is null order by saved_at desc) as n,
             sum(size_bytes) over (order by trashed_at is null, coalesce(trashed_at, saved_at) desc, id) as total
        from private.project_history where user_id = old.user_id
    ) h where (h.trashed_at is null and h.n > 20) or h.total > 50 * 1024 * 1024
  );
  return null;
end $$;
create trigger keep_history after update or delete on public.projects
  for each row execute function private.keep_history();

create function public.project_versions(p_id text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'name', h.name, 'savedAt', h.saved_at, 'by', a.display_name)
                            order by h.saved_at desc), '[]'::jsonb)
    from (select private.me() as id) uid
    join private.project_history h on h.project_id = p_id and h.trashed_at is null and (
      h.user_id = uid.id or exists (
        select 1 from public.project_members m where m.owner_id = h.user_id and m.project_id = p_id and m.user_id = uid.id
      ))
    left join public.profiles a on a.user_id = h.saved_by
$$;

create function public.my_trash() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'trashedAt', trashed_at) order by trashed_at desc), '[]'::jsonb)
    from private.project_history
   where user_id = private.me() and trashed_at > now() - interval '30 days'
$$;

create function public.history_doc(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select h.doc from (select private.me() as id) uid
    join private.project_history h on h.id = p_id and (
      h.user_id = uid.id or (h.trashed_at is null and exists (
        select 1 from public.project_members m
         where m.owner_id = h.user_id and m.project_id = h.project_id and m.user_id = uid.id
      )))
$$;

-- null esvazia a lixeira inteira.
create function public.empty_trash(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from private.project_history
   where user_id = private.me() and trashed_at is not null and (p_id is null or id = p_id)
$$;

-- Conta ------------------------------------------------------------------------
-- O que a pessoa precisa saber antes de aceitar.
create function public.my_invite() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'guardian', i.guardian_email,
    'institutions', (
      select coalesce(jsonb_agg(n.name order by n.name), '[]'::jsonb)
        from private.institution_people x join private.institutions n on n.id = x.institution_id where x.email = i.email
    )
  ) from private.invites i where i.email = private.my_email()
$$;

create or replace function public.accept_terms(p_terms_version text, p_adult boolean, p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  mail text := private.my_email();
  inv private.invites;
  first_time boolean := not exists (select 1 from public.profiles where user_id = uid);
begin
  if mail is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;
  select * into inv from private.invites where email = mail;
  if inv.email is null then
    raise exception 'invite_required' using errcode = '42501';
  end if;
  if inv.guardian_email is null and p_adult is not true then
    raise exception 'adult_required' using errcode = '42501';
  end if;
  insert into public.profiles (user_id, terms_version, display_name, guardian_email, adult_declared_at)
  values (uid, p_terms_version, private.clean_name(p_name), inv.guardian_email,
          case when inv.guardian_email is null then now() end)
  on conflict (user_id) do update
    set terms_version = excluded.terms_version, terms_accepted_at = now(), display_name = excluded.display_name,
        guardian_email = excluded.guardian_email, adult_declared_at = excluded.adult_declared_at;
  if first_time then
    update private.institution_people set accepted_at = now() where email = mail and accepted_at is null;
  end if;
  return public.my_profile();
end $$;

create or replace function public.my_profile() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'termsVersion', terms_version,
    'termsAcceptedAt', terms_accepted_at,
    'adultDeclaredAt', adult_declared_at,
    'name', display_name,
    'canTeach', private.can_teach(user_id),
    'ownClasses', exists (select 1 from private.invites where email = private.my_email() and teacher),
    'state', private.state_of(user_id),
    'guardian', guardian_email,
    'wards', (select count(*) from public.profiles w where w.guardian_email = private.my_email()),
    'institutions', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', n.id, 'name', n.name, 'role', x.role, 'accepted', x.accepted_at is not null) order by n.name), '[]'::jsonb)
        from private.institution_people x join private.institutions n on n.id = x.institution_id
       where x.email = private.my_email()
    )
  ) from public.profiles where user_id = auth.uid()
$$;

create function private.data_of(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'teamProjects', (select coalesce(jsonb_agg(project_id), '[]'::jsonb) from public.project_members where user_id = p_user),
    'classesTaught', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'createdAt', created_at)), '[]'::jsonb)
                        from public.classes where teacher_id = p_user),
    'classes', (select coalesce(jsonb_agg(jsonb_build_object('name', c.name, 'joinedAt', m.joined_at)), '[]'::jsonb)
                  from public.class_members m join public.classes c on c.id = m.class_id where m.user_id = p_user),
    'submissions', (select coalesce(jsonb_agg(jsonb_build_object(
                      'activity', a.title, 'status', s.status, 'feedback', s.feedback,
                      'submittedAt', s.submitted_at, 'project', s.doc)), '[]'::jsonb)
                      from public.submissions s join public.activities a on a.id = s.activity_id where s.user_id = p_user),
    'trash', (select coalesce(jsonb_agg(jsonb_build_object('trashedAt', trashed_at, 'project', doc)), '[]'::jsonb)
                from private.project_history where user_id = p_user and trashed_at is not null),
    'guardianConsent', (select jsonb_build_object('termsVersion', terms_version, 'authorizedAt', authorized_at, 'revokedAt', revoked_at)
                          from private.guardian_consents where minor_id = p_user)
  )
$$;

create or replace function public.export_my_data() returns jsonb
language sql stable security definer set search_path = '' as $$ select private.data_of(private.me()) $$;

-- Turma de instituição não some com a conta do professor: vai para quem cuida da instituição.
create function private.erase_account(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.classes c set teacher_id = a.user_id
    from (
      select distinct on (x.institution_id) x.institution_id, p.user_id
        from private.institution_people x
        join auth.users u on lower(u.email) = x.email
        join public.profiles p on p.user_id = u.id
       where x.role = 'admin' and x.accepted_at is not null and p.user_id <> p_user
       order by x.institution_id, x.added_at
    ) a
   where c.teacher_id = p_user and c.institution_id = a.institution_id;
  delete from public.class_members m using public.classes c where c.id = m.class_id and c.teacher_id = m.user_id;
  update private.institution_people set accepted_at = null
   where email = (select lower(email) from auth.users where id = p_user);
  delete from auth.users where id = p_user;
end $$;

create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;
  perform private.erase_account(auth.uid());
end $$;

-- O que o responsável faz ------------------------------------------------------
create function private.require_ward(p_user uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.me();
begin
  -- Quem também depende de responsável não autoriza ninguém.
  if exists (select 1 from public.profiles where user_id = uid and guardian_email is not null)
     or not exists (select 1 from public.profiles where user_id = p_user and guardian_email = private.my_email()) then
    raise exception 'not_guardian' using errcode = '42501';
  end if;
end $$;

create function public.my_wards() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', p.user_id, 'name', p.display_name, 'email', u.email,
    'status', case when private.state_of(p.user_id) = 'ok' then 'active' when c.revoked_at is not null then 'paused' else 'waiting' end,
    'institutions', (
      select coalesce(jsonb_agg(n.name order by n.name), '[]'::jsonb)
        from private.institution_people x join private.institutions n on n.id = x.institution_id
       where x.email = lower(u.email) and x.accepted_at is not null
    )
  ) order by p.display_name), '[]'::jsonb)
  from (select private.me() as id) uid
  join public.profiles me on me.user_id = uid.id and me.guardian_email is null
  join public.profiles p on p.guardian_email = private.my_email()
  join auth.users u on u.id = p.user_id
  left join private.guardian_consents c on c.minor_id = p.user_id
$$;

create function public.answer_ward(p_user uuid, p_allow boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_ward(p_user);
  if p_allow then
    insert into private.guardian_consents (minor_id, guardian_id, terms_version)
    select p_user, auth.uid(), terms_version from public.profiles where user_id = auth.uid()
    on conflict (minor_id) do update
      set guardian_id = excluded.guardian_id, terms_version = excluded.terms_version, authorized_at = now(), revoked_at = null;
  else
    update private.guardian_consents set revoked_at = now() where minor_id = p_user and revoked_at is null;
  end if;
end $$;

-- Fez 17 anos: o vínculo acaba e a pessoa declara a própria idade na próxima entrada.
create function public.release_ward(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_ward(p_user);
  update private.invites set guardian_email = null where email = (select lower(email) from auth.users where id = p_user);
  update public.profiles set guardian_email = null, adult_declared_at = null where user_id = p_user;
  delete from private.guardian_consents where minor_id = p_user;
end $$;

create function public.ward_data(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_ward(p_user);
  return private.data_of(p_user) || jsonb_build_object('projectIds', (
    select coalesce(jsonb_agg(project_id), '[]'::jsonb) from public.projects where user_id = p_user
  ));
end $$;

create function public.ward_project(p_user uuid, p_id text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_ward(p_user);
  return (select doc from public.projects where user_id = p_user and project_id = p_id);
end $$;

create function public.delete_ward(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_ward(p_user);
  perform private.erase_account(p_user);
end $$;

-- Permissões -------------------------------------------------------------------
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function
  public.account_state(),
  public.my_invite(),
  public.answer_institution(uuid, boolean),
  public.add_people(uuid, jsonb),
  public.remove_person(uuid, text),
  public.institution_detail(uuid),
  public.transfer_class(uuid, uuid),
  public.create_class(text, uuid),
  public.project_versions(text),
  public.my_trash(),
  public.history_doc(uuid),
  public.empty_trash(uuid),
  public.my_wards(),
  public.answer_ward(uuid, boolean),
  public.release_ward(uuid),
  public.ward_data(uuid),
  public.ward_project(uuid, text),
  public.delete_ward(uuid)
from public, anon, authenticated;
grant execute on function
  public.account_state(),
  public.my_invite(),
  public.answer_institution(uuid, boolean),
  public.add_people(uuid, jsonb),
  public.remove_person(uuid, text),
  public.institution_detail(uuid),
  public.transfer_class(uuid, uuid),
  public.create_class(text, uuid),
  public.project_versions(text),
  public.my_trash(),
  public.history_doc(uuid),
  public.empty_trash(uuid),
  public.my_wards(),
  public.answer_ward(uuid, boolean),
  public.release_ward(uuid),
  public.ward_data(uuid),
  public.ward_project(uuid, text),
  public.delete_ward(uuid)
to authenticated;
