-- Onda 6B: turmas, atividades com entrega e correção, equipes no mesmo projeto e link de leitura.
-- Turmas e entregas só são alcançadas pelas funções daqui, que conferem o papel da pessoa.

-- Quem pode criar turma:
--   insert into private.invites (email, teacher) values ('prof@exemplo.org', true);
alter table private.invites add column teacher boolean not null default false;

-- Nome que professor e equipe veem.
alter table public.profiles
  add column display_name text not null default '' check (char_length(display_name) <= 60);

-- Apoio ------------------------------------------------------------------------
create function private.me() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then
    raise exception 'no_profile' using errcode = '42501';
  end if;
  return auth.uid();
end $$;

create function private.can_teach(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join private.invites i on i.email = lower(u.email)
     where u.id = p_user and i.teacher
  )
$$;

create function private.clean_name(p_name text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  v text := btrim(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]\s]+', ' ', 'g'));
begin
  if char_length(v) not between 2 and 60 then
    raise exception 'bad_name' using errcode = 'P0001';
  end if;
  return v;
end $$;

-- 8 sorteios de 32 símbolos sem letras que se confundem (I, O, 0, 1).
create function private.new_code() returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', get_byte(b, i) % 32 + 1, 1), '')
    from (select uuid_send(gen_random_uuid()) as b) r, unnest(array[0, 1, 2, 3, 4, 5, 10, 11]) i
$$;

create function private.is_project(p_doc jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(p_doc) = 'object'
     and p_doc ->> 'schemaVersion' is not distinct from '2.0'
     and octet_length(p_doc::text) <= 5 * 1024 * 1024
$$;

-- Códigos errados, para travar quem fica chutando.
create table private.code_misses (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  at timestamptz not null default now()
);
create index on private.code_misses (user_id, at);
alter table private.code_misses enable row level security;

-- Equipes ----------------------------------------------------------------------
create table public.project_members (
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  project_id text not null,
  owner_id uuid not null,
  joined_at timestamptz not null default now(),
  primary key (user_id, project_id),
  foreign key (owner_id, project_id) references public.projects (user_id, project_id) on delete cascade,
  check (owner_id <> user_id)
);
create index on public.project_members (owner_id, project_id);
alter table public.project_members enable row level security;
revoke all on public.project_members from public, anon, authenticated;
grant select, delete on public.project_members to authenticated;
create policy "ver as próprias equipes" on public.project_members
  for select to authenticated using ((select auth.uid()) in (user_id, owner_id));
create policy "sair da equipe" on public.project_members
  for delete to authenticated using (user_id = (select auth.uid()));

create table private.project_shares (
  owner_id uuid not null,
  project_id text not null,
  team_code text unique,
  view_token text unique,
  primary key (owner_id, project_id),
  foreign key (owner_id, project_id) references public.projects (user_id, project_id) on delete cascade
);
alter table private.project_shares enable row level security;

-- A equipe lê e grava; só o dono cria e exclui. As colunas liberadas impedem trocar o dono.
drop policy "só os próprios projetos" on public.projects;
create policy "ver os próprios e os da equipe" on public.projects
  for select to authenticated using (
    user_id = (select auth.uid()) or exists (
      select 1 from public.project_members m
       where m.owner_id = projects.user_id and m.project_id = projects.project_id
         and m.user_id = (select auth.uid())
    )
  );
create policy "gravar nos próprios e nos da equipe" on public.projects
  for update to authenticated using (
    user_id = (select auth.uid()) or exists (
      select 1 from public.project_members m
       where m.owner_id = projects.user_id and m.project_id = projects.project_id
         and m.user_id = (select auth.uid())
    )
  );
create policy "criar para si" on public.projects
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "excluir os próprios" on public.projects
  for delete to authenticated using (user_id = (select auth.uid()));
revoke insert, update on public.projects from authenticated;
grant insert (user_id, project_id, doc), update (doc) on public.projects to authenticated;

create or replace function private.enforce_project_limits() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  others_count integer;
  others_bytes bigint;
begin
  new.rev := case when tg_op = 'UPDATE' then old.rev + 1 else 1 end;
  new.size_bytes := octet_length(new.doc::text);
  new.updated_at := now();
  if new.size_bytes > 5 * 1024 * 1024 then
    raise exception 'project_too_large' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 0));
  select count(*), coalesce(sum(size_bytes), 0) into others_count, others_bytes
    from public.projects
   where user_id = new.user_id and project_id <> new.project_id;
  if others_count >= 200 or others_bytes + new.size_bytes > 50 * 1024 * 1024 then
    raise exception 'account_full' using errcode = 'P0001';
  end if;
  return new;
end $$;

create or replace function public.list_projects() returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where user_id = auth.uid()) then
    raise exception 'no_profile' using errcode = '42501';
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

-- join_with_code não deixa a pessoa ter o próprio projeto e o da equipe com o mesmo id.
create or replace function public.get_project(p_id text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('rev', rev, 'doc', doc) from public.projects where project_id = p_id
$$;

create or replace function public.put_project(p_id text, p_doc jsonb, p_expected_rev bigint) returns bigint
language plpgsql security invoker set search_path = '' as $$
declare
  new_rev bigint;
begin
  if p_expected_rev = 0 then
    if exists (select 1 from public.project_members where user_id = auth.uid() and project_id = p_id) then
      return null;
    end if;
    insert into public.projects (user_id, project_id, doc) values (auth.uid(), p_id, p_doc)
    on conflict do nothing returning rev into new_rev;
  else
    update public.projects set doc = p_doc where project_id = p_id and rev = p_expected_rev
    returning rev into new_rev;
  end if;
  return new_rev;
end $$;

-- Para quem é da equipe, excluir é sair dela: o projeto continua com os outros.
create or replace function public.delete_project(p_id text, p_expected_rev bigint) returns boolean
language plpgsql security invoker set search_path = '' as $$
begin
  delete from public.project_members where user_id = auth.uid() and project_id = p_id;
  delete from public.projects
   where user_id = auth.uid() and project_id = p_id and rev = p_expected_rev;
  return not exists (select 1 from public.projects where project_id = p_id);
end $$;

-- Só o dono vê e muda o compartilhamento. null mantém como está.
create function public.share_project(p_id text, p_team boolean, p_view boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  s private.project_shares;
begin
  if not exists (select 1 from public.projects where user_id = uid and project_id = p_id) then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  insert into private.project_shares (owner_id, project_id) values (uid, p_id) on conflict do nothing;
  update private.project_shares set
    team_code = case p_team when true then private.new_code() when false then null else team_code end,
    view_token = case p_view when true then replace(gen_random_uuid()::text, '-', '') when false then null else view_token end
  where owner_id = uid and project_id = p_id returning * into s;
  return jsonb_build_object(
    'teamCode', s.team_code,
    'viewToken', s.view_token,
    'members', (
      select coalesce(jsonb_agg(jsonb_build_object('id', m.user_id, 'name', p.display_name) order by m.joined_at), '[]'::jsonb)
        from public.project_members m join public.profiles p on p.user_id = m.user_id
       where m.owner_id = uid and m.project_id = p_id
    )
  );
end $$;

create function public.remove_teammate(p_id text, p_user uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.project_members
   where owner_id = private.me() and project_id = p_id and user_id = p_user
$$;

-- Única função aberta a quem não entrou. O endereço tem 122 bits sorteados e o dono pode desligar.
create function public.view_project(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select p.doc from private.project_shares s
    join public.projects p on p.user_id = s.owner_id and p.project_id = s.project_id
   where s.view_token = p_token
$$;

-- Turmas -----------------------------------------------------------------------
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles (user_id) on delete cascade,
  name text not null,
  code text not null unique,
  created_at timestamptz not null default now()
);
create index on public.classes (teacher_id);

create table public.class_members (
  class_id uuid not null references public.classes (id) on delete cascade,
  user_id uuid not null references public.profiles (user_id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, user_id)
);
create index on public.class_members (user_id);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  title text not null,
  instructions text not null default '' check (char_length(instructions) <= 4000),
  due_at timestamptz,
  template jsonb check (template is null or private.is_project(template)),
  created_at timestamptz not null default now(),
  unique (id, class_id)
);
create index on public.activities (class_id);

create table public.submissions (
  activity_id uuid not null,
  class_id uuid not null,
  user_id uuid not null,
  doc jsonb not null check (private.is_project(doc)),
  size_bytes integer not null,
  status text not null default 'sent' check (status in ('sent', 'returned', 'approved')),
  feedback text not null default '' check (char_length(feedback) <= 4000),
  submitted_at timestamptz not null default now(),
  primary key (activity_id, user_id),
  foreign key (activity_id, class_id) references public.activities (id, class_id) on delete cascade,
  -- Sair da turma leva as entregas junto.
  foreign key (class_id, user_id) references public.class_members (class_id, user_id) on delete cascade
);
create index on public.submissions (class_id, user_id);

alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.activities enable row level security;
alter table public.submissions enable row level security;
revoke all on public.classes, public.class_members, public.activities, public.submissions
  from public, anon, authenticated;

create function private.require_teacher(p_class uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.classes where id = p_class and teacher_id = private.me()) then
    raise exception 'not_teacher' using errcode = '42501';
  end if;
end $$;

create function public.create_class(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  new_id uuid;
begin
  if not private.can_teach(uid) then
    raise exception 'not_teacher' using errcode = '42501';
  end if;
  if (select count(*) from public.classes where teacher_id = uid) >= 30 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;
  insert into public.classes (teacher_id, name, code)
  values (uid, private.clean_name(p_name), private.new_code()) returning id into new_id;
  return new_id;
end $$;

create function public.renew_class_code(p_class uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v text := private.new_code();
begin
  perform private.require_teacher(p_class);
  update public.classes set code = v where id = p_class;
  return v;
end $$;

create function public.delete_class(p_class uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_teacher(p_class);
  delete from public.classes where id = p_class;
end $$;

-- O professor tira alguém; o aluno tira a si mesmo.
create function public.leave_class(p_class uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_user is distinct from private.me() then
    perform private.require_teacher(p_class);
  end if;
  delete from public.class_members where class_id = p_class and user_id = p_user;
end $$;

create function public.my_classes() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id, 'name', c.name, 'teaching', c.teacher_id = uid.id, 'teacher', t.display_name
  ) order by c.created_at desc), '[]'::jsonb)
  from (select private.me() as id) uid
  join public.classes c on c.teacher_id = uid.id
    or exists (select 1 from public.class_members m where m.class_id = c.id and m.user_id = uid.id)
  join public.profiles t on t.user_id = c.teacher_id
$$;

-- O professor recebe a turma toda. O aluno recebe só as próprias entregas, sem ver os colegas.
create function public.class_detail(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  c public.classes;
  teaching boolean;
begin
  select * into c from public.classes where id = p_class;
  teaching := c.teacher_id = uid;
  if c.id is null or not (
    teaching or exists (select 1 from public.class_members where class_id = p_class and user_id = uid)
  ) then
    raise exception 'not_in_class' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'id', c.id,
    'name', c.name,
    'teaching', teaching,
    'code', case when teaching then c.code end,
    'students', case when teaching then (
      select coalesce(jsonb_agg(jsonb_build_object('id', m.user_id, 'name', p.display_name) order by p.display_name), '[]'::jsonb)
        from public.class_members m join public.profiles p on p.user_id = m.user_id where m.class_id = p_class
    ) else '[]'::jsonb end,
    'activities', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', a.id, 'title', a.title, 'instructions', a.instructions, 'dueAt', a.due_at,
        'hasTemplate', a.template is not null,
        'submissions', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'userId', s.user_id, 'status', s.status, 'feedback', s.feedback, 'submittedAt', s.submitted_at
          )), '[]'::jsonb)
          from public.submissions s where s.activity_id = a.id and (teaching or s.user_id = uid)
        )
      ) order by a.created_at desc), '[]'::jsonb)
      from public.activities a where a.class_id = p_class
    )
  );
end $$;

-- p_id null cria. Ao editar, o projeto de partida continua o mesmo.
create function public.save_activity(
  p_class uuid, p_id uuid, p_title text, p_instructions text, p_due timestamptz, p_template jsonb
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v uuid := p_id;
begin
  perform private.require_teacher(p_class);
  if p_id is null then
    perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 2));
    if (select count(*) from public.activities where class_id = p_class) >= 60 then
      raise exception 'too_many' using errcode = 'P0001';
    end if;
    if p_template is not null and octet_length(p_template::text) + (
      select coalesce(sum(octet_length(a.template::text)), 0)
        from public.activities a join public.classes c on c.id = a.class_id where c.teacher_id = auth.uid()
    ) > 50 * 1024 * 1024 then
      raise exception 'account_full' using errcode = 'P0001';
    end if;
    insert into public.activities (class_id, title, instructions, due_at, template)
    values (p_class, private.clean_name(p_title), p_instructions, p_due, p_template) returning id into v;
  else
    update public.activities
       set title = private.clean_name(p_title), instructions = p_instructions, due_at = p_due
     where id = p_id and class_id = p_class;
  end if;
  return v;
end $$;

create function public.delete_activity(p_class uuid, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_teacher(p_class);
  delete from public.activities where id = p_id and class_id = p_class;
end $$;

create function public.activity_template(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select a.template from public.activities a join public.classes c on c.id = a.class_id
   where a.id = p_id and (c.teacher_id = private.me() or exists (
     select 1 from public.class_members m where m.class_id = c.id and m.user_id = auth.uid()
   ))
$$;

create function public.submit_activity(p_id uuid, p_doc jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.me();
  c uuid;
  bytes integer := octet_length(p_doc::text);
begin
  select a.class_id into c from public.activities a
    join public.class_members m on m.class_id = a.class_id and m.user_id = uid
   where a.id = p_id;
  if c is null then
    raise exception 'not_in_class' using errcode = '42501';
  end if;
  if bytes > 5 * 1024 * 1024 then
    raise exception 'project_too_large' using errcode = 'P0001';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
  if (select coalesce(sum(size_bytes), 0) from public.submissions where user_id = uid and activity_id <> p_id)
     + bytes > 50 * 1024 * 1024 then
    raise exception 'account_full' using errcode = 'P0001';
  end if;
  insert into public.submissions as s (activity_id, class_id, user_id, doc, size_bytes)
  values (p_id, c, uid, p_doc, bytes)
  on conflict (activity_id, user_id) do update
    set doc = excluded.doc, size_bytes = excluded.size_bytes, status = 'sent', submitted_at = clock_timestamp()
    where s.status <> 'approved';
  if not found then
    raise exception 'already_approved' using errcode = 'P0001';
  end if;
end $$;

create function public.get_submission(p_id uuid, p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select s.doc from public.submissions s join public.classes c on c.id = s.class_id
   where s.activity_id = p_id and s.user_id = p_user and private.me() in (s.user_id, c.teacher_id)
$$;

-- false quando o aluno mandou outra versão depois que o professor abriu esta.
create function public.review_submission(
  p_id uuid, p_user uuid, p_submitted_at timestamptz, p_status text, p_feedback text
) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if p_status is null or p_status not in ('returned', 'approved') then
    raise exception 'bad_status' using errcode = 'P0001';
  end if;
  update public.submissions s set status = p_status, feedback = coalesce(p_feedback, '')
    from public.classes c
   where s.activity_id = p_id and s.user_id = p_user and s.submitted_at = p_submitted_at
     and c.id = s.class_id and c.teacher_id = private.me();
  return found;
end $$;

-- Um campo só para os dois códigos. Devolve em vez de falhar para o erro ficar contado.
create function public.join_with_code(p_code text) returns jsonb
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

-- Perfil e dados ---------------------------------------------------------------
drop function public.accept_terms(text, boolean);
create function public.accept_terms(p_terms_version text, p_adult boolean, p_name text) returns jsonb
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
  insert into public.profiles (user_id, terms_version, display_name)
  values (uid, p_terms_version, private.clean_name(p_name))
  on conflict (user_id) do update
    set terms_version = excluded.terms_version, terms_accepted_at = now(), display_name = excluded.display_name;
  return public.my_profile();
end $$;

create or replace function public.my_profile() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'termsVersion', terms_version,
    'termsAcceptedAt', terms_accepted_at,
    'adultDeclaredAt', adult_declared_at,
    'name', display_name,
    'canTeach', private.can_teach(user_id)
  ) from public.profiles where user_id = auth.uid()
$$;

-- Tudo o que não é projeto; os projetos o navegador já baixa um a um.
create function public.export_my_data() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'teamProjects', (select coalesce(jsonb_agg(project_id), '[]'::jsonb) from public.project_members where user_id = uid.id),
    'classesTaught', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'createdAt', created_at)), '[]'::jsonb)
                        from public.classes where teacher_id = uid.id),
    'classes', (select coalesce(jsonb_agg(jsonb_build_object('name', c.name, 'joinedAt', m.joined_at)), '[]'::jsonb)
                  from public.class_members m join public.classes c on c.id = m.class_id where m.user_id = uid.id),
    'submissions', (select coalesce(jsonb_agg(jsonb_build_object(
                      'activity', a.title, 'status', s.status, 'feedback', s.feedback,
                      'submittedAt', s.submitted_at, 'project', s.doc)), '[]'::jsonb)
                      from public.submissions s join public.activities a on a.id = s.activity_id where s.user_id = uid.id)
  ) from (select private.me() as id) uid
$$;

-- Permissões: fecha tudo o que nasceu agora e abre só o necessário ---------------
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function public.hook_only_invited(jsonb) to supabase_auth_admin;
grant execute on function public.view_project(text) to anon, authenticated;
grant execute on function
  public.accept_terms(text, boolean, text),
  public.my_profile(),
  public.export_my_data(),
  public.delete_my_account(),
  public.list_projects(),
  public.get_project(text),
  public.put_project(text, jsonb, bigint),
  public.delete_project(text, bigint),
  public.share_project(text, boolean, boolean),
  public.remove_teammate(text, uuid),
  public.join_with_code(text),
  public.my_classes(),
  public.class_detail(uuid),
  public.create_class(text),
  public.renew_class_code(uuid),
  public.delete_class(uuid),
  public.leave_class(uuid, uuid),
  public.save_activity(uuid, uuid, text, text, timestamptz, jsonb),
  public.delete_activity(uuid, uuid),
  public.activity_template(uuid),
  public.submit_activity(uuid, jsonb),
  public.get_submission(uuid, uuid),
  public.review_submission(uuid, uuid, timestamptz, text, text)
to authenticated;
