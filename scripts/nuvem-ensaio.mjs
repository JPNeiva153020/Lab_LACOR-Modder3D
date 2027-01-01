/**
 * Nuvem de ensaio: imita, neste computador, a parte do Supabase que o sistema usa.
 * Roda a migração de verdade em um Postgres embutido (PGlite) e guarda tudo só na memória.
 * Uso: npm run dev:nuvem abre o sistema em http://localhost:5174 com contas de mentira; o
 * código de entrada aparece neste terminal. Não serve para hospedar o site.
 */
import { createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const MIGRATIONS = join(import.meta.dirname, '../supabase/migrations');
const RPC = {
  accept_terms: ['p_terms_version', 'p_adult', 'p_name'],
  my_profile: [],
  list_projects: [],
  get_project: ['p_id'],
  put_project: ['p_id', 'p_doc', 'p_expected_rev'],
  delete_project: ['p_id', 'p_expected_rev'],
  delete_my_account: [],
  export_my_data: [],
  share_project: ['p_id', 'p_team', 'p_view'],
  remove_teammate: ['p_id', 'p_user'],
  view_project: ['p_token'],
  join_with_code: ['p_code'],
  my_classes: [],
  class_detail: ['p_class'],
  create_class: ['p_name', 'p_institution'],
  account_state: [],
  my_invite: [],
  answer_institution: ['p_id', 'p_accept'],
  add_people: ['p_id', 'p_people'],
  remove_person: ['p_id', 'p_email'],
  institution_detail: ['p_id'],
  transfer_class: ['p_class', 'p_to'],
  project_versions: ['p_id'],
  my_trash: [],
  history_doc: ['p_id'],
  empty_trash: ['p_id'],
  my_wards: [],
  answer_ward: ['p_user', 'p_allow'],
  release_ward: ['p_user'],
  ward_data: ['p_user'],
  ward_project: ['p_user', 'p_id'],
  delete_ward: ['p_user'],
  open_duel: ['p_robot'],
  join_duel: ['p_code', 'p_robot'],
  send_duel_robot: ['p_id', 'p_robot'],
  duel_state: ['p_id', 'p_bout'],
  report_duel: ['p_id', 'p_bout', 'p_result'],
  leave_duel: ['p_id'],
  list_sumo_robots: [],
  get_sumo_robot: ['p_id'],
  put_sumo_robot: ['p_id', 'p_doc', 'p_expected_rev'],
  delete_sumo_robot: ['p_id', 'p_expected_rev'],
  list_lego_robots: [],
  get_lego_robot: ['p_id'],
  put_lego_robot: ['p_id', 'p_doc', 'p_expected_rev'],
  delete_lego_robot: ['p_id', 'p_expected_rev'],
  open_race: ['p_track'],
  join_race: ['p_code'],
  set_race_track: ['p_id', 'p_track'],
  send_race_run: ['p_id', 'p_track', 'p_run'],
  race_state: ['p_id', 'p_round'],
  leave_race: ['p_id'],
  create_race_challenge: ['p_title', 'p_track', 'p_due', 'p_class'],
  close_race_challenge: ['p_id'],
  delete_race_challenge: ['p_id'],
  race_challenges: [],
  race_challenge: ['p_id'],
  send_challenge_run: ['p_id', 'p_run', 'p_robot'],
  challenge_robot: ['p_id', 'p_user'],
  remove_challenge_run: ['p_id', 'p_user'],
  race_table: ['p_month'],
  record_use: ['p_visitor', 'p_area', 'p_device'],
  report_copy: ['p_host'],
  admin_copies: [],
  my_study: [],
  save_study: ['p'],
  my_vault: [],
  save_vault: ['p'],
  issue_certificate: ['p_track'],
  check_certificate: ['p_code'],
  study_classes: [],
  class_study: ['p_class'],
  student_study: ['p_class', 'p_user'],
  admin_study: [],
  admin_person_study: ['p_user'],
  admin_overview: ['p_days'],
  admin_people: [],
  admin_invite: ['p_email', 'p_teacher'],
  admin_cancel_invite: ['p_email'],
  admin_create_institution: ['p_name', 'p_email'],
  renew_class_code: ['p_class'],
  delete_class: ['p_class'],
  leave_class: ['p_class', 'p_user'],
  save_activity: ['p_class', 'p_id', 'p_title', 'p_instructions', 'p_due', 'p_template'],
  delete_activity: ['p_class', 'p_id'],
  activity_template: ['p_id'],
  submit_activity: ['p_id', 'p_doc'],
  get_submission: ['p_id', 'p_user'],
  review_submission: ['p_id', 'p_user', 'p_submitted_at', 'p_status', 'p_feedback'],
};

/** O que o Supabase já traz pronto e a migração espera encontrar. */
const SUPABASE_BASE = `
  create role anon nologin;
  create role authenticated nologin;
  create role supabase_auth_admin nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text unique not null);
  create function auth.uid() returns uuid language sql stable as
    $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
  grant usage on schema auth, public to anon, authenticated, supabase_auth_admin;
  grant execute on function auth.uid() to anon, authenticated;
  -- O padrão antigo do Supabase abre tudo em public: a migração precisa fechar sozinha.
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;
`;

export async function createDatabase() {
  const db = new PGlite();
  await db.exec(SUPABASE_BASE);
  for (const file of readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(MIGRATIONS, file), 'utf8'));
  }
  return db;
}

/** Roda `task` com o papel e a identidade que a API do Supabase usaria. */
export function asRole(db, role, userId, task) {
  return db.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true)", [
      userId ? JSON.stringify({ sub: userId, role }) : '',
    ]);
    await tx.exec(`set local role ${role}`);
    return task(tx);
  });
}

export function callRpc(db, role, userId, name, args = {}) {
  const names = RPC[name];
  const list = names.map((n, i) => `${n} => $${i + 1}`).join(', ');
  return asRole(db, role, userId, async (tx) => {
    const { rows } = await tx.query(`select public.${name}(${list}) as r`, names.map((n) => (Array.isArray(args[n]) ? JSON.stringify(args[n]) : args[n])));
    return rows[0].r === '' ? null : rows[0].r;
  });
}

export async function startCloud({ port = 54321, invites = [], onCode = () => {}, lifetime = 3600 } = {}) {
  const db = await createDatabase();
  for (const email of invites) {
    await db.query('insert into private.invites (email, teacher) values ($1, $2)', [email, email.startsWith('prof')]);
  }
  const secret = randomBytes(32);
  const codes = new Map();
  const refresh = new Map();

  const b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const signature = (text) => createHmac('sha256', secret).update(text).digest('base64url');
  const issue = (user) => {
    const now = Math.floor(Date.now() / 1000);
    const body = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: user.id, email: user.email, role: 'authenticated', aud: 'authenticated', iat: now, exp: now + lifetime })}`;
    const refreshToken = randomUUID();
    refresh.set(refreshToken, user);
    return {
      access_token: `${body}.${signature(body)}`,
      token_type: 'bearer',
      expires_in: lifetime,
      expires_at: now + lifetime,
      refresh_token: refreshToken,
      user: { ...user, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() },
    };
  };
  const readToken = (header) => {
    const [head, payload, sig] = (header ?? '').replace(/^Bearer /, '').split('.');
    if (!sig) return null;
    const good = Buffer.from(signature(`${head}.${payload}`));
    const given = Buffer.from(sig);
    if (good.length !== given.length || !timingSafeEqual(good, given)) return null;
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return claims.exp > Date.now() / 1000 ? claims : null;
  };
  const fail = (status, code, message = code) => ({ status, body: { code, error_code: code, message, msg: message } });

  const route = async (req, url, body) => {
    const path = url.pathname;
    if (path === '/auth/v1/otp') {
      const email = String(body.email ?? '').trim().toLowerCase();
      const known = await db.query('select 1 from auth.users where email = $1', [email]);
      if (known.rows.length === 0) {
        const hook = await asRole(db, 'supabase_auth_admin', null, (tx) =>
          tx.query('select public.hook_only_invited($1) as r', [{ user: { email } }]),
        );
        const denied = hook.rows[0].r.error;
        if (denied) return fail(denied.http_code, 'hook_error', denied.message);
      }
      const code = String(randomInt(1_000_000)).padStart(6, '0');
      codes.set(email, { code, until: Date.now() + 3_600_000 });
      onCode(email, code);
      return { status: 200, body: {} };
    }
    if (path === '/auth/v1/verify') {
      const email = String(body.email ?? '').trim().toLowerCase();
      const entry = codes.get(email);
      if (!entry || entry.code !== body.token || entry.until < Date.now()) {
        return fail(403, 'otp_expired', 'Token has expired or is invalid');
      }
      codes.delete(email);
      await db.query('insert into auth.users values ($1, $2) on conflict do nothing', [randomUUID(), email]);
      const { rows } = await db.query('select id, email from auth.users where email = $1', [email]);
      return { status: 200, body: issue(rows[0]) };
    }
    if (path === '/auth/v1/token') {
      const user = refresh.get(body.refresh_token);
      refresh.delete(body.refresh_token);
      const alive = user && (await db.query('select 1 from auth.users where id = $1', [user.id])).rows.length;
      return alive ? { status: 200, body: issue(user) } : fail(400, 'refresh_token_not_found');
    }
    if (path === '/auth/v1/logout') return { status: 204, body: null };

    const rpc = /^\/rest\/v1\/rpc\/(\w+)$/.exec(path)?.[1];
    if (req.method === 'POST' && rpc && Object.hasOwn(RPC, rpc)) {
      const claims = readToken(req.headers.authorization);
      // A chave pública também chega como Bearer quando não há sessão; aí o papel é anon.
      if (!claims && /\..+\./.test(req.headers.authorization ?? '')) return fail(401, 'PGRST303', 'JWT expired');
      try {
        return { status: 200, body: await callRpc(db, claims ? 'authenticated' : 'anon', claims?.sub ?? null, rpc, body) };
      } catch (err) {
        return fail(err.code === '42501' ? 403 : 400, err.code, err.message);
      }
    }
    return fail(404, 'not_found');
  };

  const server = createServer(async (req, res) => {
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': req.headers['access-control-request-headers'] ?? '*',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'content-type': 'application/json',
    };
    if (req.method === 'OPTIONS') return void res.writeHead(204, headers).end();
    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const text = Buffer.concat(chunks).toString();
      const out = await route(req, new URL(req.url, 'http://localhost'), text ? JSON.parse(text) : {});
      res.writeHead(out.status, headers).end(out.status === 204 ? undefined : JSON.stringify(out.body));
    } catch (err) {
      res.writeHead(500, headers).end(JSON.stringify({ message: String(err) }));
    }
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  return {
    db,
    url: `http://127.0.0.1:${server.address().port}`,
    close: async () => {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      await db.close();
    },
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const invites = ['aluno@ensaio.test', 'colega@ensaio.test', 'professor@ensaio.test', 'admin@ensaio.test'];
  const cloud = await startCloud({
    invites,
    onCode: (email, code) => console.log(`Código para ${email}: ${code}`),
  });
  await cloud.db.query("select private.create_institution('Escola de Ensaio', 'direcao@ensaio.test')");
  await cloud.db.query("insert into private.site_admins (email) values ('admin@ensaio.test')");
  const web = join(import.meta.dirname, '../apps/web');
  spawn(process.execPath, [join(import.meta.dirname, '../node_modules/vite/bin/vite.js'), '--port', '5174'], {
    cwd: web,
    stdio: 'inherit',
    env: { ...process.env, VITE_CLOUD_URL: cloud.url, VITE_CLOUD_KEY: 'sb_publishable_ensaio' },
  }).on('exit', (code) => process.exit(code ?? 0));
  console.log(`Nuvem de ensaio em ${cloud.url}. Convidados: ${invites.join(', ')} e direcao@ensaio.test (instituição). Tudo some ao fechar.`);
}
