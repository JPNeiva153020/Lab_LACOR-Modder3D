-- As matérias passaram de 3 para 10 a 13 aulas: o certificado da matéria pede 10.
-- Quem já tem o certificado continua com ele, porque a emissão guarda o registro.
create or replace function private.earned(p_user uuid, p_track text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    -- Prova da matéria: pelo menos 10 questões e 70% de acerto, com 10 aulas terminadas.
    when p_track like 'materia:%' then
      exists (select 1 from private.study_exams where user_id = p_user and kind = 'materia' and subject = pg_catalog.substr(p_track, 9) and total >= 10 and hits * 10 >= total * 7)
      and (select count(*) from private.study_done where user_id = p_user and kind = 'aula' and item ~ ('^' || pg_catalog.substr(p_track, 9) || ':[0-9]{1,2}$')) >= 10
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
