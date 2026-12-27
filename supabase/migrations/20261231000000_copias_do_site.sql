-- Aviso de cópia: quando o sistema abre num endereço que não é o do laboratório, ele não funciona e
-- manda para cá só o endereço do site. Nada sobre a pessoa que abriu.
create table private.site_copies (
  host text primary key check (length(host) <= 200 and host ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$'),
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  times integer not null default 1
);

-- Qualquer um chama esta função: endereço inválido é ignorado e a lista tem tamanho fixo.
create function public.report_copy(p_host text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  site text := lower(btrim(p_host));
begin
  perform pg_advisory_xact_lock(7312025);
  insert into private.site_copies as c (host) values (site)
  on conflict (host) do update set times = c.times + 1, last_at = now()
    where c.last_at < now() - interval '1 minute';
  delete from private.site_copies where host in (select host from private.site_copies order by last_at desc offset 200);
exception when check_violation or not_null_violation then
  return;
end $$;

create function public.admin_copies() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_site_admin();
  return (
    select coalesce(jsonb_agg(jsonb_build_object('host', host, 'firstAt', first_at, 'lastAt', last_at, 'times', times) order by last_at desc), '[]'::jsonb)
      from private.site_copies
  );
end $$;

alter table private.site_copies enable row level security;
revoke all on private.site_copies from public, anon, authenticated;
revoke all on function public.report_copy(text), public.admin_copies() from public, anon, authenticated;
grant execute on function public.report_copy(text) to anon, authenticated;
grant execute on function public.admin_copies() to authenticated;
