import { useState } from 'react';
import { percent, sum, type Study } from '../data.js';
import { useRemote } from '../remote.js';
import { api, useStudyStore } from '../store.js';
import { CARD, FIELD, PRIMARY, Title } from '../ui.js';
import { Facts, GroupSubjects, Loading, PeopleTable, PersonReport, type Line } from './People.js';

interface Group {
  id: string;
  name: string;
  mine: boolean;
  teacher: string;
  students: number;
}

function Student({ group, id, onBack }: { group: string; id: string; onBack: () => void }) {
  const data = useRemote(`${group}:${id}`, () => api().call<Study & { name: string }>('student_study', { p_class: group, p_user: id }));
  return data.data ? <PersonReport person={data.data} onBack={onBack} /> : <Loading of={data} />;
}

function ClassView({ group }: { group: Group }) {
  const list = useRemote(group.id, () => api().call<Line[]>('class_study', { p_class: group.id }));
  const [open, setOpen] = useState<string | null>(null);
  if (open) return <Student group={group.id} id={open} onBack={() => setOpen(null)} />;
  if (!list.data) return <Loading of={list} />;
  const lines = list.data;
  if (!lines.length) return <p className="text-[15px] text-ink-2">Esta turma ainda não tem alunos. No laboratório, abra Turmas e passe o código da turma para eles.</p>;
  const all = sum(lines);
  const idle = lines.filter((l) => l.week === 0);
  return (
    <>
      <Facts
        items={[
          [lines.length, lines.length === 1 ? 'aluno' : 'alunos'],
          [lines.length - idle.length, 'estudaram nos últimos 7 dias'],
          [all.total, 'questões respondidas'],
          [`${percent(all)}%`, 'de acerto da turma'],
        ]}
      />
      <PeopleTable lines={lines} file={`turma-${group.name.replace(/[^\p{L}\p{N}]+/gu, '-')}`} onOpen={(l) => setOpen(l.id)} />
      {idle.length > 0 && idle.length < lines.length && (
        <p className="mt-4 text-[15px]">
          <span className="text-ink-2">Sem estudar há mais de 7 dias: </span>
          {idle.map((l) => l.name).join(', ')}
        </p>
      )}
      <section className={`${CARD} mt-6`}>
        <h2 className="text-[17px] font-medium">Acerto da turma por matéria</h2>
        <p className="mt-1 mb-4 text-[14px] text-ink-2">As de menor acerto vêm primeiro: são as que mais pedem revisão em aula.</p>
        <GroupSubjects lines={lines} />
      </section>
    </>
  );
}

export function TeacherPage() {
  const admin = useStudyStore((s) => s.profile?.siteAdmin === true);
  const classes = useRemote('classes', () => api().call<Group[]>('study_classes'));
  const [id, setId] = useState('');
  const group = classes.data?.find((c) => c.id === id) ?? classes.data?.[0];
  return (
    <>
      <Title
        lead="Como cada aluno está nas aulas, questões, códigos, simulados e projetos do laboratório."
        side={
          <a href="#/simulado" className={PRIMARY}>
            Montar prova para a turma
          </a>
        }
      >
        Painel do professor
      </Title>
      {!classes.data ? (
        <Loading of={classes} />
      ) : !group ? (
        <div className={`${CARD} max-w-[640px]`}>
          <p className="text-[16px]">Você ainda não tem turma.</p>
          <p className="mt-1 text-[15px] text-ink-2">No laboratório, abra Turmas, crie uma e passe o código para os alunos. Eles aparecem aqui assim que entrarem.</p>
          <a href="/" className={`${PRIMARY} mt-4`}>
            Abrir o laboratório
          </a>
        </div>
      ) : (
        <>
          <label className="mb-6 flex flex-wrap items-center gap-3 text-[15px]">
            <span className="text-ink-2">Turma</span>
            <select value={group.id} data-testid="class-pick" onChange={(e) => setId(e.target.value)} className={`${FIELD} min-w-[260px] text-[15px]!`}>
              {classes.data.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {admin && !c.mine ? `, de ${c.teacher}` : ''} ({c.students} {c.students === 1 ? 'aluno' : 'alunos'})
                </option>
              ))}
            </select>
          </label>
          <ClassView key={group.id} group={group} />
        </>
      )}
    </>
  );
}
