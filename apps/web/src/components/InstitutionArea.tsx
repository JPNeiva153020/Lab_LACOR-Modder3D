import { useCallback, useEffect, useState } from 'react';
import {
  cloudErrorText,
  institutions,
  parsePeople,
  type AddResult,
  type Institution,
  type InstitutionPerson,
  type Role,
} from '../cloud/classes.js';
import { useCloudStore } from '../cloud/useCloudStore.js';
import type { Act } from './ClassesArea.js';
import { ConfirmButton } from './ConfirmButton.js';

const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const PRIMARY = 'min-h-9 px-4 rounded bg-accent-solid text-white font-medium disabled:opacity-60';
const FIELD = 'min-w-0 px-2.5 rounded bg-input border border-line text-[13px]';
const ROLES: Record<Role, { one: string; many: string }> = {
  admin: { one: 'Cuida da instituição', many: 'Cuidam da instituição' },
  teacher: { one: 'Professor', many: 'Professores' },
  student: { one: 'Aluno', many: 'Alunos' },
};
const STATUS: Record<InstitutionPerson['status'], string> = {
  invited: 'Ainda não entrou ou não aceitou',
  waiting: 'Esperando o responsável',
  active: 'Ativa',
};
const REASONS: Record<string, string> = {
  bad_email: 'e-mail inválido',
  bad_guardian: 'responsável inválido (use outro e-mail, e só para aluno)',
  yourself: 'é você',
  full: 'a instituição chegou a 2.000 pessoas',
  has_guardian: 'tem responsável, então só pode ser aluno',
  has_classes: 'ainda tem turmas aqui',
  guardian_locked: 'o responsável desta conta não pode ser trocado por aqui',
};
const MAX_AT_ONCE = 200;

function AddPeople({ id, onAdded }: { id: string; onAdded: () => Promise<void> }) {
  const [role, setRole] = useState<Role>('student');
  const [text, setText] = useState('');
  const [result, setResult] = useState<AddResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const people = parsePeople(text, role);
  const send = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const total: AddResult = { added: 0, refused: [] };
      for (let i = 0; i < people.length; i += MAX_AT_ONCE) {
        const part = await institutions.add(id, people.slice(i, i + MAX_AT_ONCE));
        total.added += part.added;
        total.refused.push(...part.refused);
      }
      setResult(total);
      // O que foi recusado fica no campo, para corrigir.
      const left = new Set(total.refused.map((r) => r.email));
      setText(text.split(/\r?\n/).filter((line) => left.has(line.split(/[;,\t]/)[0].trim().toLowerCase())).join('\n'));
      await onAdded();
    } catch (err) {
      setError(cloudErrorText(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      <label className="flex items-center gap-2">
        <span>Incluir como</span>
        <select value={role} onChange={(e) => setRole(e.target.value as Role)} className={`${FIELD} h-9`}>
          {(['student', 'teacher', 'admin'] as const).map((r) => (
            <option key={r} value={r}>
              {ROLES[r].one}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1">
        <span>E-mails, um por linha</span>
        <textarea
          rows={4}
          required
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={role === 'student' ? 'aluno@escola.org; responsavel@email.com' : 'professor@escola.org'}
          className={`${FIELD} w-full py-2 placeholder:text-ink-3`}
        />
        {role === 'student' && (
          <span className="block text-warn-ink">
            Para quem tem menos de 17 anos, escreva o e-mail do responsável depois do ponto e vírgula. Confira bem: ele poderá ver
            os projetos do aluno.
          </span>
        )}
      </label>
      <button type="submit" disabled={busy || people.length === 0} className={PRIMARY}>
        {busy ? 'Incluindo…' : `Incluir ${people.length || ''}`}
      </button>
      {error && (
        <p role="alert" className="text-warn-ink">
          {error}
        </p>
      )}
      {result && (
        <div role="status" className="space-y-1">
          <p>
            {result.added === 1 ? '1 pessoa incluída.' : `${result.added} pessoas incluídas.`} O sistema não manda e-mail: avise
            que já podem entrar com o próprio e-mail.
          </p>
          {result.refused.map((r, i) => (
            <p key={i} className="text-warn-ink">
              {r.email || 'Linha vazia'}: {REASONS[r.reason] ?? 'não foi aceito'}
            </p>
          ))}
        </div>
      )}
    </form>
  );
}

function Manage({ id, name }: { id: string; name: string }) {
  const [data, setData] = useState<Institution | null>(null);
  const [error, setError] = useState<string | null>(null);
  const me = useCloudStore((s) => s.email);
  const load = useCallback(async () => {
    try {
      setData(await institutions.detail(id));
    } catch (err) {
      setError(cloudErrorText(err));
    }
  }, [id]);
  const act = async (task: () => Promise<unknown>) => {
    setError(null);
    try {
      await task();
      await load();
    } catch (err) {
      setError(cloudErrorText(err));
    }
  };
  const teachers = data?.people.filter((p) => p.role !== 'student' && p.userId) ?? [];
  return (
    <details className="rounded-md bg-panel" data-testid="institution" onToggle={(e) => e.currentTarget.open && void load()}>
      <summary className="p-4 cursor-pointer">
        <span className="font-medium">{name}</span>
        <span className="block text-ink-2">Pessoas e turmas da instituição</span>
      </summary>
      <div className="px-4 pb-4 space-y-5">
        {error && (
          <p role="alert" className="text-warn-ink">
            {error}
          </p>
        )}
        <AddPeople id={id} onAdded={load} />
        {(['admin', 'teacher', 'student'] as const).map((role) => {
          const people = data?.people.filter((p) => p.role === role) ?? [];
          if (people.length === 0) return null;
          return (
            <section key={role}>
              <h3 className="font-medium">
                {ROLES[role].many} ({people.length})
              </h3>
              <ul className="divide-y divide-line">
                {people.map((p) => (
                  <li key={p.email} className="py-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="flex-1 min-w-[180px] break-words">
                      {p.name ?? p.email}
                      <span className="block text-ink-2">
                        {p.name && `${p.email} · `}
                        {STATUS[p.status]}
                        {p.guardian && ` · responsável: ${p.guardian}`}
                      </span>
                    </span>
                    {p.email !== me && (
                      <ConfirmButton
                        label="Tirar"
                        confirm={role === 'student' ? 'Tirar daqui e das turmas' : 'Tirar da instituição'}
                        onConfirm={() => void act(() => institutions.remove(id, p.email))}
                      />
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        {data && data.classes.length > 0 && (
          <section>
            <h3 className="font-medium">Turmas ({data.classes.length})</h3>
            <ul className="divide-y divide-line">
              {data.classes.map((c) => (
                <li key={c.id} className="py-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="flex-1 min-w-[160px]">
                    {c.name}
                    <span className="block text-ink-2">{c.students === 1 ? '1 aluno' : `${c.students} alunos`}</span>
                  </span>
                  <label className="flex items-center gap-2">
                    <span className="text-ink-2">Professor</span>
                    <select value={c.teacherId} onChange={(e) => void act(() => institutions.transfer(c.id, e.target.value))} className={`${FIELD} h-9`}>
                      {!teachers.some((t) => t.userId === c.teacherId) && <option value={c.teacherId}>{c.teacher}</option>}
                      {teachers.map((t) => (
                        <option key={t.userId} value={t.userId ?? ''}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </li>
              ))}
            </ul>
            <p className="pt-1 text-ink-2">O novo professor passa a ver as entregas que já foram feitas.</p>
          </section>
        )}
      </div>
    </details>
  );
}

/** Convites de instituição e, para quem cuida de uma, as pessoas e turmas dela. */
export function InstitutionArea({ act, busy, version }: { act: Act; busy: boolean; version: number }) {
  const mine = useCloudStore((s) => s.profile?.institutions) ?? [];
  useEffect(() => void useCloudStore.getState().refreshProfile(), [version]);
  const answer = (id: string, accept: boolean) =>
    void act(async () => {
      await institutions.answer(id, accept);
      await useCloudStore.getState().refreshProfile();
    });
  return (
    <>
      {mine.map((i) =>
        !i.accepted ? (
          <div key={i.id} className="p-4 rounded-md bg-panel space-y-2" data-testid="institution-invite">
            <p>
              <strong className="font-medium">{i.name}</strong> convidou você como {ROLES[i.role].one.toLowerCase()}. Se aceitar,
              quem cuida dela vê seu nome e suas turmas de lá.
            </p>
            <div className="flex gap-2">
              <button type="button" disabled={busy} className={PRIMARY} onClick={() => answer(i.id, true)}>
                Aceitar
              </button>
              <button type="button" disabled={busy} className={PLAIN} onClick={() => answer(i.id, false)}>
                Recusar
              </button>
            </div>
          </div>
        ) : i.role === 'admin' ? (
          <Manage key={i.id} id={i.id} name={i.name} />
        ) : (
          <div key={i.id} className="flex flex-wrap items-center gap-3">
            <span>
              Você é de {i.name} <span className="text-ink-2">({ROLES[i.role].one.toLowerCase()})</span>
            </span>
            <ConfirmButton label="Sair" confirm="Sair da instituição e das turmas" onConfirm={() => answer(i.id, false)} />
          </div>
        ),
      )}
    </>
  );
}
