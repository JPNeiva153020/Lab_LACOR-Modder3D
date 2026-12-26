import { useState } from 'react';
import { classes, cloudErrorText, type JoinResult } from '../cloud/classes.js';
import { useClassView } from '../cloud/useClassView.js';
import { useCloudStore } from '../cloud/useCloudStore.js';

const REPLY: Record<JoinResult['kind'], (name: string) => string> = {
  class: (name) => `Você entrou na turma ${name}. Ela está na aba Turmas.`,
  project: (name) => `Você entrou na equipe de ${name}. O projeto está em Meus projetos.`,
  outside: (name) => `Esta turma é só para quem é de ${name}. Peça a quem cuida da instituição para incluir seu e-mail.`,
  own: () => 'Este código é de algo que já é seu.',
  full: () => 'Não há mais vagas. São até 100 alunos por turma e 10 colegas por projeto.',
  blocked: () => 'Muitos códigos errados. Espere uma hora e tente de novo.',
  none: () => 'Código não encontrado. Confira com quem passou para você.',
};

/** Um campo para o código de turma e o de equipe. */
export function JoinForm() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<string | null>(null);
  return (
    <form
      className="flex flex-wrap items-center gap-2 text-[13px]"
      onSubmit={(e) => {
        e.preventDefault();
        setBusy(true);
        setReply(null);
        classes
          .join(code)
          .then(async (r) => {
            setReply(REPLY[r.kind](r.name ?? ''));
            if (r.kind === 'class') {
              useClassView.getState().open(r.id ?? null);
              useClassView.getState().bump();
            }
            if (r.kind === 'project') await useCloudStore.getState().syncNow();
            if (r.kind === 'class' || r.kind === 'project') setCode('');
          })
          .catch((err: unknown) => setReply(cloudErrorText(err)))
          .finally(() => setBusy(false));
      }}
    >
      <input
        required
        aria-label="Código da turma ou da equipe"
        placeholder="Código da turma ou equipe"
        autoComplete="off"
        maxLength={12}
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        className="h-9 w-52 px-2.5 rounded bg-input border border-line placeholder:text-ink-3"
      />
      <button type="submit" disabled={busy} className="h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60">
        Entrar com código
      </button>
      {reply && (
        <span role="status" data-testid="join-reply" className="text-ink-2">
          {reply}
        </span>
      )}
    </form>
  );
}
