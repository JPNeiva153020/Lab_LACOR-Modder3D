import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { admin, peopleCsv, showMinutes, type AdminOverview, type AdminPerson, type SiteCopy, type UsageDay } from '../cloud/admin.js';
import { cloudErrorText } from '../cloud/classes.js';
import { ConfirmButton } from './ConfirmButton.js';

const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const PRIMARY = 'min-h-9 px-4 rounded bg-accent-solid text-white font-medium disabled:opacity-60';
const FIELD = 'h-9 min-w-0 px-2.5 rounded bg-input border border-line text-[13px]';
const REFRESH_MS = 30_000;
/** Limite do banco no plano grátis do Supabase. */
const FREE_DB_BYTES = 500 * 1024 * 1024;

const AREA: Record<string, string> = {
  inicio: 'Tela inicial',
  eletronica: 'Eletrônica',
  cad: 'CAD 3D',
  montagem: 'Montagem 3D',
  arena: 'Arena 3D',
  lego: 'EV3 e SPIKE',
  sumo: 'Sumô',
  estudos: 'Estudos',
};
const DEVICE: Record<string, string> = { computador: 'Computador', tablet: 'Tablet', celular: 'Celular' };
const STATE: Record<AdminPerson['state'], string> = {
  invited: 'Convite não usado',
  no_profile: 'Ainda não aceitou os termos',
  guardian_pending: 'Esperando o responsável',
  ok: 'Ativa',
};
const ACTION: Record<string, string> = {
  invite: 'convidou',
  invite_teacher: 'convidou como professor',
  cancel_invite: 'cancelou o convite de',
  institution: 'criou a instituição',
  study: 'abriu os estudos de',
};

const shortDay = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;
const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'Nunca';
const plural = (n: number, one: string, many: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`;

function Stat({ label, value, note, id }: { label: string; value: string; note: string; id: string }) {
  return (
    <div className="p-4 rounded-md bg-panel" data-testid={id}>
      <div className="text-ink-2">{label}</div>
      <div className="mt-1 text-[26px] leading-tight font-semibold">{value}</div>
      <div className="mt-1 text-[12px] text-ink-2">{note}</div>
    </div>
  );
}

function Panel({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="p-4 rounded-md bg-panel min-w-0">
      <h2 className="text-[14px] font-medium">{title}</h2>
      {note && <p className="text-[12px] text-ink-2">{note}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** Pessoas por dia. A coluna inteira responde ao mouse e ao teclado. */
function DaysChart({ days }: { days: UsageDay[] }) {
  const [at, setAt] = useState<number | null>(null);
  const people = days.map((d) => d.accounts + d.visitors);
  const top = Math.max(4, ...people);
  const shown = days[at ?? days.length - 1];
  const labelEvery = Math.ceil(days.length / 8);
  return (
    <div>
      <p className="text-[12px] text-ink-2 tabular-nums" role="status">
        <strong className="font-medium text-ink">{shortDay(shown.day)}</strong>: {plural(shown.accounts, 'conta', 'contas')} e{' '}
        {plural(shown.visitors, 'visitante', 'visitantes')}, {showMinutes(shown.minutes)} de uso
      </p>
      <div className="mt-3 flex gap-2">
        <div className="h-40 flex flex-col justify-between text-right text-[11px] text-ink-3 tabular-nums" aria-hidden>
          <span className="-translate-y-1/2">{top}</span>
          <span className="translate-y-1/2">0</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="h-40 flex items-stretch border-y border-line" onPointerLeave={() => setAt(null)}>
            {days.map((d, i) => (
              <button
                key={d.day}
                type="button"
                aria-label={`${shortDay(d.day)}: ${people[i]} pessoas`}
                onPointerEnter={() => setAt(i)}
                onFocus={() => setAt(i)}
                onBlur={() => setAt(null)}
                className={`flex-1 min-w-0 px-px flex items-end justify-center ${at === i ? 'bg-raised' : ''}`}
              >
                <span className="w-full max-w-6 rounded-t-[4px] bg-accent" style={{ height: `${(people[i] / top) * 100}%` }} />
              </button>
            ))}
          </div>
          <div className="mt-1 flex text-[11px] text-ink-3 tabular-nums" aria-hidden>
            {days.map((d, i) => (
              <span key={d.day} className="flex-1 min-w-0 flex justify-center whitespace-nowrap">
                {(days.length - 1 - i) % labelEvery === 0 ? shortDay(d.day) : ''}
              </span>
            ))}
          </div>
        </div>
      </div>
      <details className="mt-3 text-[12px]">
        <summary className="cursor-pointer text-ink-2">Ver em tabela</summary>
        <div className="max-h-60 overflow-y-auto">
          <table className="mt-2 w-full tabular-nums text-left">
            <thead className="text-ink-2">
              <tr>
                {['Dia', 'Contas', 'Visitantes', 'Tempo de uso'].map((h) => (
                  <th key={h} className="font-normal py-1">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.day} className="border-t border-line">
                  <td className="py-1">{shortDay(d.day)}</td>
                  <td>{d.accounts}</td>
                  <td>{d.visitors}</td>
                  <td>{showMinutes(d.minutes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

function Shares({ rows, names }: { rows: Array<{ id: string; minutes: number }>; names: Record<string, string> }) {
  const total = rows.reduce((sum, r) => sum + r.minutes, 0);
  const top = Math.max(1, ...rows.map((r) => r.minutes));
  if (total === 0) return <p className="text-ink-2">Nenhum uso contado neste período.</p>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.id}>
          <div className="flex justify-between gap-3">
            <span>{names[r.id] ?? r.id}</span>
            <span className="text-ink-2 tabular-nums">
              {showMinutes(r.minutes)} · {Math.round((r.minutes / total) * 100)}%
            </span>
          </div>
          <div className="mt-1 h-2 rounded-r-[4px] bg-accent" style={{ width: `${Math.max(0.5, (r.minutes / top) * 100)}%` }} />
        </li>
      ))}
    </ul>
  );
}

const inviteText = (email: string) =>
  `Você foi convidado para o Lab LACOR Modder3D.\n\n1. Abra ${location.origin}\n2. Escreva este e-mail: ${email}\n3. Digite o código que vai chegar nele.\n\nO acesso vale só para esse e-mail.`;

function CopyInvite({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={PLAIN}
      onClick={() =>
        void navigator.clipboard.writeText(inviteText(email)).then(
          () => setCopied(true),
          () => window.prompt('Copie o convite:', inviteText(email)),
        )
      }
    >
      {copied ? 'Copiado' : 'Copiar convite'}
    </button>
  );
}

type Act = (task: () => Promise<unknown>, done: string) => Promise<boolean>;

function Invites({ act }: { act: Act }) {
  const [email, setEmail] = useState('');
  const [teacher, setTeacher] = useState(false);
  const [school, setSchool] = useState('');
  const [owner, setOwner] = useState('');
  const [invited, setInvited] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (task: () => Promise<unknown>, done: string, clear: () => void) => {
    setBusy(true);
    if (await act(task, done)) clear();
    setBusy(false);
  };
  return (
    <div className="grid md:grid-cols-2 gap-3">
      <Panel title="Convidar uma pessoa" note="Para quem tem 17 anos ou mais. O site só abre para quem está convidado. O sistema não manda e-mail: copie o convite e envie.">
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(() => admin.invite(email, teacher), 'Convite feito.', () => {
              setInvited(email.trim().toLowerCase());
              setEmail('');
            });
          }}
        >
          <input type="email" required aria-label="E-mail da pessoa" placeholder="pessoa@email.com" value={email} onChange={(e) => setEmail(e.target.value)} className={`${FIELD} flex-1 basis-48`} />
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={teacher} onChange={(e) => setTeacher(e.target.checked)} />
            Professor
          </label>
          <button type="submit" disabled={busy} data-testid="admin-invite" className={PRIMARY}>
            Convidar
          </button>
        </form>
        {invited && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="flex-1 basis-40 break-all text-ink-2">{invited} já pode entrar.</span>
            <CopyInvite key={invited} email={invited} />
            <a href={`mailto:${encodeURIComponent(invited)}?subject=${encodeURIComponent('Convite para o Lab LACOR')}&body=${encodeURIComponent(inviteText(invited))}`} className={`${PLAIN} inline-flex items-center`}>
              Abrir no e-mail
            </a>
          </div>
        )}
      </Panel>
      <Panel title="Criar uma instituição" note="Quem cuida dela inclui professores, alunos e responsáveis pelo site.">
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(() => admin.createInstitution(school, owner), 'Instituição criada.', () => {
              setSchool('');
              setOwner('');
            });
          }}
        >
          <input required minLength={2} maxLength={60} aria-label="Nome da instituição" placeholder="Nome da escola" value={school} onChange={(e) => setSchool(e.target.value)} className={`${FIELD} flex-1 basis-36`} />
          <input type="email" required aria-label="E-mail de quem cuida" placeholder="direcao@escola.org" value={owner} onChange={(e) => setOwner(e.target.value)} className={`${FIELD} flex-1 basis-44`} />
          <button type="submit" disabled={busy} className={PRIMARY}>
            Criar
          </button>
        </form>
      </Panel>
    </div>
  );
}

function download(people: AdminPerson[]) {
  const url = URL.createObjectURL(new Blob([peopleCsv(people)], { type: 'text/csv' }));
  Object.assign(document.createElement('a'), { href: url, download: 'pessoas-lab-lacor.csv' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const PAGE = 15;

function People({ people, act }: { people: AdminPerson[]; act: Act }) {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const found = useMemo(() => {
    const q = query.trim().toLowerCase();
    return people.filter((p) => `${p.name ?? ''} ${p.email}`.toLowerCase().includes(q));
  }, [people, query]);
  return (
    <Panel title={`Pessoas (${people.length})`} note="Uso dos últimos 30 dias. Você não vê os projetos de ninguém por aqui.">
      <div className="flex flex-wrap gap-2 mb-3">
        <input type="search" aria-label="Procurar pessoa" placeholder="Procurar por nome ou e-mail" value={query} onChange={(e) => setQuery(e.target.value)} className={`${FIELD} flex-1 basis-56`} />
        <button type="button" className={PLAIN} onClick={() => download(people)}>
          Baixar planilha
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left tabular-nums" data-testid="admin-people">
          <thead className="text-[12px] text-ink-2">
            <tr>
              {['Pessoa', 'Situação', 'Último uso', 'Dias', 'Tempo', 'Projetos', ''].map((h) => (
                <th key={h} className="font-normal py-1.5 pr-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {found.slice(0, limit).map((p) => (
              <tr key={p.email} className="border-t border-line">
                <td className="py-2 pr-3 max-w-[260px]">
                  <span className="block truncate">
                    {p.name ?? p.email}
                    {p.siteAdmin ? ' · administra' : p.teacher ? ' · professor' : ''}
                  </span>
                  {p.name && <span className="block truncate text-[12px] text-ink-2">{p.email}</span>}
                </td>
                <td className="pr-3">{STATE[p.state]}</td>
                <td className="pr-3">{when(p.lastUse)}</td>
                <td className="pr-3">{p.days}</td>
                <td className="pr-3 whitespace-nowrap">{showMinutes(p.minutes)}</td>
                <td className="pr-3">{p.projects}</td>
                <td className="text-right">
                  {p.state === 'invited' && (
                    <span className="inline-flex gap-2">
                      <CopyInvite email={p.email} />
                      <ConfirmButton label="Cancelar convite" confirm="Cancelar mesmo" onConfirm={() => void act(() => admin.cancelInvite(p.email), 'Convite cancelado.')} />
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {found.length === 0 && <p className="py-3 text-ink-2">Ninguém encontrado.</p>}
      {found.length > limit && (
        <button type="button" className={`${PLAIN} mt-3`} onClick={() => setLimit(limit + PAGE)}>
          Mostrar mais
        </button>
      )}
    </Panel>
  );
}

const ERRORS: Record<string, string> = {
  bad_email: 'E-mail inválido.',
  bad_name: 'O nome precisa ter de 2 a 60 letras.',
  has_guardian: 'Essa conta tem responsável. Inclua a pessoa pela instituição.',
  has_account: 'Essa pessoa já criou a conta, então o convite não pode ser cancelado.',
  not_admin: 'Sua conta não tem acesso a este painel.',
};
const errorText = (err: unknown) => (err instanceof Error && ERRORS[err.message]) || cloudErrorText(err);

export function AdminArea() {
  const [range, setRange] = useState(30);
  const [data, setData] = useState<AdminOverview | null>(null);
  const [people, setPeople] = useState<AdminPerson[]>([]);
  const [copies, setCopies] = useState<SiteCopy[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      const [overview, list, found] = await Promise.all([admin.overview(range), admin.people(), admin.copies()]);
      setCopies(found);
      setData(overview);
      setPeople(list);
      setError(null);
    } catch (err) {
      setError(errorText(err));
    }
  }, [range]);
  useEffect(() => {
    void load();
    const timer = setInterval(() => document.visibilityState === 'visible' && void load(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);
  const act: Act = async (task, text) => {
    setDone(null);
    try {
      await task();
      setDone(text);
      await load();
      return true;
    } catch (err) {
      setError(errorText(err));
      return false;
    }
  };

  const today = data?.days.at(-1);
  const minutes = data?.days.reduce((sum, d) => sum + d.minutes, 0) ?? 0;
  const used = data ? data.totals.databaseBytes / FREE_DB_BYTES : 0;
  return (
    <div className="mt-1 space-y-3 text-[13px]" data-testid="admin">
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <p className="flex-1 min-w-[240px] text-[14px] text-ink-2">Quem está usando o laboratório, quanto e em quê.</p>
        <label className="flex items-center gap-2">
          <span className="text-ink-2">Período</span>
          <select value={range} onChange={(e) => setRange(Number(e.target.value))} className={FIELD}>
            <option value={7}>7 dias</option>
            <option value={30}>30 dias</option>
            <option value={90}>90 dias</option>
          </select>
        </label>
      </div>
      {error && (
        <p role="alert" className="text-warn-ink">
          {error}
        </p>
      )}
      {done && <p role="status">{done}</p>}
      {!data || !today ? (
        !error && <p className="text-ink-2">Carregando…</p>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Stat id="admin-online" label="Usando agora" value={String(data.onlineAccounts + data.onlineVisitors)} note={`${data.onlineAccounts} com conta, ${data.onlineVisitors} sem conta`} />
            <Stat id="admin-today" label="Pessoas hoje" value={String(today.accounts + today.visitors)} note={`${today.accounts} com conta, ${today.visitors} sem conta`} />
            <Stat id="admin-active" label={`Contas ativas em ${range} dias`} value={String(data.activeAccounts)} note={`de ${plural(data.totals.accounts, 'conta criada', 'contas criadas')}`} />
            <Stat id="admin-time" label={`Tempo de uso em ${range} dias`} value={showMinutes(minutes)} note={`${showMinutes(today.minutes)} hoje`} />
          </div>
          <Panel title="Pessoas por dia" note="Quem não tem conta é contado uma vez por dia em cada navegador.">
            <DaysChart days={data.days} />
          </Panel>
          <div className="grid md:grid-cols-2 gap-3">
            <Panel title="O que mais usam">
              <Shares rows={data.areas} names={AREA} />
            </Panel>
            <Panel title="Aparelhos">
              <Shares rows={data.devices} names={DEVICE} />
              <h3 className="mt-5 font-medium">Guardado no banco</h3>
              <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
                {(
                  [
                    ['Projetos', data.totals.projects],
                    ['Robôs de sumô', data.totals.robots],
                    ['Turmas', data.totals.classes],
                    ['Entregas', data.totals.submissions],
                    ['Instituições', data.totals.institutions],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label} className="flex justify-between">
                    <dt className="text-ink-2">{label}</dt>
                    <dd className="tabular-nums">{value.toLocaleString('pt-BR')}</dd>
                  </div>
                ))}
              </dl>
              <p className={`mt-3 ${used > 0.8 ? 'text-warn-ink' : 'text-ink-2'}`}>
                O banco ocupa {Math.round(data.totals.databaseBytes / 1024 / 1024)} MB, {Math.round(used * 100)}% dos 500 MB do plano grátis.
              </p>
            </Panel>
          </div>
          <Invites act={act} />
          <People people={people} act={act} />
          <Panel title="Cópias do site" note="Endereços onde alguém tentou abrir uma cópia do sistema. Ela não funciona lá.">
            {copies.length === 0 ? (
              <p className="text-ink-2">Nenhuma até agora.</p>
            ) : (
              <ul data-testid="admin-copies">
                {copies.map((c) => (
                  <li key={c.host} className="py-1.5 border-t border-line first:border-t-0 flex gap-3">
                    <span className="min-w-0 flex-1 break-all">{c.host}</span>
                    <span className="text-ink-2 whitespace-nowrap tabular-nums">
                      {c.times === 1 ? '1 vez' : `${c.times} vezes`}, última {when(c.lastAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          {data.log.length > 0 && (
            <Panel title="O que a administração fez">
              <ul className="divide-y divide-line">
                {data.log.map((l, i) => (
                  <li key={i} className="py-1.5 flex flex-wrap gap-x-3">
                    <span className="text-ink-2 tabular-nums">{when(l.at)}</span>
                    <span className="break-all">
                      {l.admin} {ACTION[l.action] ?? l.action} {l.target}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </>
      )}
    </div>
  );
}
