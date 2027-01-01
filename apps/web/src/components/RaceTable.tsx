import { useEffect, useState } from 'react';
import { cloudErrorText } from '../cloud/classes.js';
import { races, type TableRow } from '../cloud/races.js';

/** Pontos de corridas e desafios de todo o laboratório. */
export function RaceTable() {
  const [month, setMonth] = useState(true);
  const [rows, setRows] = useState<TableRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setRows(null);
    races.table(month).then(
      (next) => alive && (setRows(next), setError(null)),
      (err: unknown) => alive && setError(cloudErrorText(err)),
    );
    return () => {
      alive = false;
    };
  }, [month]);
  return (
    <section data-testid="race-table" className="space-y-4">
      <div role="group" aria-label="Período" className="flex gap-1">
        {([true, false] as const).map((m) => (
          <button key={String(m)} type="button" aria-pressed={month === m} onClick={() => setMonth(m)} className={`h-9 px-3 rounded ${month === m ? 'bg-raised font-medium' : 'text-ink-2 hover:text-ink'}`}>
            {m ? 'Este mês' : 'Desde o começo'}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="text-warn-ink">{error}</p>}
      {!rows && !error && <p className="text-ink-2">Abrindo a tabela…</p>}
      {rows?.length === 0 && <p className="text-ink-2">Ninguém pontuou ainda. Crie uma sala e complete a pista para ser o primeiro.</p>}
      {rows && rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left tabular-nums">
            <thead className="text-ink-2">
              <tr>
                <th className="py-2 pr-3 font-normal">Lugar</th>
                <th className="py-2 pr-3 font-normal">Nome</th>
                <th className="py-2 pr-3 font-normal text-right">Vitórias</th>
                <th className="py-2 pr-3 font-normal text-right">Pódios</th>
                <th className="py-2 font-normal text-right">Pontos</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className={`border-t border-line ${r.me ? 'bg-accent/10' : ''}`}>
                  <td className="py-2 pr-3 pl-1">{r.place}º</td>
                  <td className="py-2 pr-3 break-words">{r.me ? `${r.name} (você)` : r.name}</td>
                  <td className="py-2 pr-3 text-right">{r.wins}</td>
                  <td className="py-2 pr-3 text-right">{r.podiums}</td>
                  <td className="py-2 pr-1 text-right font-medium">{r.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-ink-2">Corrida: 3 pontos para quem vence completando a pista e 1 para quem só completa. Desafio aberto a todos: 10, 7, 5 e 3 pontos para os quatro primeiros e 1 para os outros que completarem, quando o prazo termina.</p>
    </section>
  );
}
