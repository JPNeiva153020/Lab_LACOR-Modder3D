import { useState } from 'react';
import { percent, sum, type Study } from '../data.js';
import { useRemote } from '../remote.js';
import { api } from '../store.js';
import { CARD, PLAIN, Title } from '../ui.js';
import { Facts, GroupSubjects, Loading, PeopleTable, PersonReport, type Line } from './People.js';

function Person({ id, onBack }: { id: string; onBack: () => void }) {
  const data = useRemote(id, () => api().call<Study & { name: string }>('admin_person_study', { p_user: id }));
  return data.data ? <PersonReport person={data.data} onBack={onBack} /> : <Loading of={data} />;
}

export function AdminPage() {
  const list = useRemote('all', () => api().call<Line[]>('admin_study'));
  const [open, setOpen] = useState<string | null>(null);
  if (open) return <Person id={open} onBack={() => setOpen(null)} />;
  const lines = list.data ?? [];
  const all = sum(lines);
  return (
    <>
      <Title
        lead="O estudo de todas as contas do laboratório. Abrir uma pessoa fica no registro da administração."
        side={
          <a href="#/professor" className={PLAIN}>
            Ver por turma
          </a>
        }
      >
        Administração dos estudos
      </Title>
      {!list.data ? (
        <Loading of={list} />
      ) : (
        <>
          <Facts
            items={[
              [lines.length, lines.length === 1 ? 'conta' : 'contas'],
              [lines.filter((l) => l.week > 0).length, 'estudaram nos últimos 7 dias'],
              [all.total, 'questões respondidas'],
              [`${percent(all)}%`, 'de acerto'],
              [lines.reduce((s, l) => s + l.exams, 0), 'simulados feitos'],
              [lines.reduce((s, l) => s + l.certificates, 0), 'certificados'],
            ]}
          />
          <PeopleTable lines={lines} file="estudos-lacor" onOpen={(l) => setOpen(l.id)} />
          <section className={`${CARD} mt-6`}>
            <h2 className="text-[17px] font-medium mb-4">Acerto por matéria</h2>
            <GroupSubjects lines={lines} />
          </section>
        </>
      )}
    </>
  );
}
