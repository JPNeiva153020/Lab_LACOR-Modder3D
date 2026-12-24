import { useEffect, useMemo, useRef, useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { CATALOG_COMPONENTS } from '@lacor/catalog';
import type { CustomPart } from '@lacor/schema';
import {
  EMPTY_FORM,
  MAX_PINS,
  PART_CATEGORIES,
  PIN_ROLES,
  buildPart,
  formOf,
  newPartId,
  type FormErrors,
  type PartCategory,
  type PartForm,
  type PinRole,
} from '../parts/partForm.js';
import { countUses, mergeParts, usePartsStore } from '../parts/usePartsStore.js';
import { captureFromStudios } from '../project/studioRegistry.js';
import { useLabStore } from '../store/useLabStore.js';
import { useUiStore } from '../store/useUiStore.js';

const button =
  'min-h-8 px-3 rounded text-[12px] text-ink bg-raised hover:bg-raised/70 disabled:opacity-40 inline-flex items-center gap-1.5';
const input = 'w-full h-8 bg-input border border-line rounded px-2 text-ink select-text';

/** Cadastro de peças da equipe e contagem do que há no armário. */
export function PartsDialog() {
  const close = () => useUiStore.getState().setPartsOpen(false);
  const { library, projectParts, stock, saved } = usePartsStore();
  const bench = useLabStore((s) => s.project.circuit.parts);
  const wires = useLabStore((s) => s.project.circuit.wires);
  const [editing, setEditing] = useState<{ part: CustomPart | null } | null>(null);
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    rootRef.current?.focus();
    return () => before?.focus?.();
  }, []);

  const custom = useMemo(() => mergeParts(library, projectParts), [library, projectParts]);
  const uses = useMemo(() => countUses(bench), [bench]);
  const mine = new Set(library.map((p) => p.id));
  const q = query.trim().toLowerCase();
  const rows = [...custom, ...CATALOG_COMPONENTS].filter((p) => `${p.name} ${p.shortName}`.toLowerCase().includes(q));
  const short = [...custom, ...CATALOG_COMPONENTS].filter((p) => stock[p.id] !== undefined && (uses[p.id] ?? 0) > stock[p.id]);

  /** Pinos com fio não podem sumir na edição. */
  const wiredPins = (id: string) => {
    const mineIds = new Set(bench.filter((p) => p.componentId === id).map((p) => p.instanceId));
    return new Set(wires.flatMap((w) => [w.from, w.to]).filter((r) => mineIds.has(r.partId)).map((r) => r.pinId));
  };

  const save = (part: CustomPart) => {
    usePartsStore.getState().savePart(part);
    useLabStore.getState().refreshCatalog();
    setEditing(null);
    setNotice({ text: `"${part.name}" está no catálogo da bancada.` });
  };

  const remove = (part: CustomPart) => {
    if (uses[part.id] || captureFromStudios()?.assembly.parts.some((p) => p.refId === part.id)) {
      setNotice({ text: `"${part.name}" está em uso neste projeto. Tire a peça do projeto antes de apagar.`, error: true });
      return;
    }
    if (!window.confirm(`Apagar "${part.name}" da sua lista? Projetos que já usam a peça continuam abrindo.`)) return;
    usePartsStore.getState().removePart(part.id);
    setNotice({ text: `"${part.name}" foi apagada.` });
  };

  const exportFile = () => {
    const url = URL.createObjectURL(new Blob([usePartsStore.getState().exportFile()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pecas-da-equipe.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importFile = () => {
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = '.json';
    picker.onchange = async () => {
      const file = picker.files?.[0];
      if (!file) return;
      const result = usePartsStore.getState().importFile(await file.text());
      if (result.ok) useLabStore.getState().refreshCatalog();
      setNotice(
        result.ok
          ? { text: `Peças novas: ${result.added}. Atualizadas: ${result.updated}. As quantidades do arquivo foram aplicadas.` }
          : { text: result.error, error: true },
      );
    };
    picker.click();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 grid place-items-center p-4" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div
        ref={rootRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Peças da equipe"
        data-testid="parts-dialog"
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') (editing ? setEditing(null) : close());
        }}
        className="w-full max-w-[760px] max-h-full bg-panel border border-line rounded-lg flex flex-col text-[12px] text-ink focus:outline-none"
      >
        <div className="flex items-center gap-2 p-3 border-b border-line">
          <h2 className="text-[14px] font-medium mr-auto">
            {editing ? (editing.part ? `Editar ${editing.part.name}` : 'Cadastrar peça') : 'Peças da equipe'}
          </h2>
          <button type="button" aria-label="Fechar" onClick={close} className="w-8 h-8 grid place-items-center rounded hover:bg-raised">
            <X className="w-4 h-4" />
          </button>
        </div>

        {editing ? (
          <PartFormView
            part={editing.part}
            wiredPins={editing.part ? wiredPins(editing.part.id) : new Set()}
            onSave={save}
            onCancel={() => setEditing(null)}
          />
        ) : (
          <>
            <div className="p-3 flex flex-wrap gap-2 border-b border-line">
              <button
                type="button"
                data-testid="part-new"
                onClick={() => {
                  setNotice(null);
                  setEditing({ part: null });
                }}
                className="min-h-8 px-3 rounded font-medium text-white bg-accent-solid hover:bg-accent-solid/85 inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Cadastrar peça
              </button>
              <button type="button" onClick={importFile} className={button}>
                Importar lista
              </button>
              <button type="button" onClick={exportFile} className={button}>
                Exportar lista
              </button>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Procurar peça"
                aria-label="Procurar peça"
                className="flex-1 min-w-[140px] h-8 bg-input border border-line rounded px-2 text-ink select-text"
              />
            </div>
            {!saved && (
              <p role="alert" className="px-3 pt-2 text-danger-ink">
                O navegador não deixou guardar a lista. Exporte o arquivo para não perder as peças.
              </p>
            )}
            {notice && (
              <p role="status" className={`px-3 pt-2 ${notice.error ? 'text-danger-ink' : 'text-ok-ink'}`}>
                {notice.text}
              </p>
            )}
            {short.length > 0 && (
              <p data-testid="stock-short" className="px-3 pt-2 text-warn-ink">
                Falta no armário para montar este projeto:{' '}
                {short.map((p) => `${uses[p.id] - stock[p.id]}× ${p.shortName}`).join(', ')}.
              </p>
            )}
            <div className="overflow-y-auto p-3 min-h-0">
              <table className="w-full">
                <thead className="text-left text-ink-2">
                  <tr>
                    <th className="font-normal pb-1.5">Peça</th>
                    <th className="font-normal pb-1.5 w-[88px]">Neste projeto</th>
                    <th className="font-normal pb-1.5 w-[92px]">No armário</th>
                    <th className="w-[76px]" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => {
                    const own = custom.find((c) => c.id === p.id);
                    return (
                      <tr key={p.id} className="border-t border-line">
                        <td className="py-1.5 pr-2">
                          {p.name}
                          {own && (
                            <span className="text-ink-2"> · {mine.has(p.id) ? 'cadastrada pela equipe' : 'veio com este projeto'}</span>
                          )}
                        </td>
                        <td className="tabular-nums">{uses[p.id] ?? 0}</td>
                        <td>
                          <input
                            type="number"
                            min={0}
                            max={9999}
                            value={stock[p.id] ?? ''}
                            placeholder="–"
                            aria-label={`Quantidade de ${p.name} no armário`}
                            onChange={(e) =>
                              usePartsStore.getState().setStock(p.id, e.target.value === '' ? null : Number(e.target.value))
                            }
                            className="w-20 h-8 bg-input border border-line rounded px-2 text-ink tabular-nums select-text"
                          />
                        </td>
                        <td className="text-right whitespace-nowrap">
                          {own && mine.has(p.id) && (
                            <>
                              <button
                                type="button"
                                aria-label={`Editar ${p.name}`}
                                onClick={() => {
                                  setNotice(null);
                                  setEditing({ part: own });
                                }}
                                className="w-8 h-8 inline-grid place-items-center rounded hover:bg-raised"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Apagar ${p.name}`}
                                onClick={() => remove(own)}
                                className="w-8 h-8 inline-grid place-items-center rounded hover:bg-raised"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {own && !mine.has(p.id) && (
                            <button type="button" onClick={() => save(own)} className="min-h-8 px-2 rounded text-accent-ink hover:bg-raised">
                              Guardar
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {rows.length === 0 && <p className="py-4 text-ink-2">Nenhuma peça com esse nome.</p>}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface PartFormViewProps {
  part: CustomPart | null;
  wiredPins: Set<string>;
  onSave: (part: CustomPart) => void;
  onCancel: () => void;
}

function PartFormView({ part, wiredPins, onSave, onCancel }: PartFormViewProps) {
  const [form, setForm] = useState<PartForm>(() => (part ? formOf(part) : EMPTY_FORM));
  const [errors, setErrors] = useState<FormErrors>({});
  const change = (patch: Partial<PartForm>) => {
    setForm((f) => ({ ...f, ...patch }));
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([key]) => !(key in patch))));
  };
  const setPin = (index: number, patch: Partial<PartForm['pins'][number]>) =>
    change({ pins: form.pins.map((p, i) => (i === index ? { ...p, ...patch } : p)) });

  const field = (key: Exclude<keyof PartForm, 'pins' | 'category'>, label: string, numeric = false) => (
    <label className="block space-y-1">
      <span className="text-ink-2">{label}</span>
      <input
        data-testid={`part-${key}`}
        value={form[key]}
        inputMode={numeric ? 'decimal' : undefined}
        aria-invalid={Boolean(errors[key])}
        onChange={(e) => change({ [key]: e.target.value })}
        className={input}
      />
      {errors[key] && <span className="block text-danger-ink">{errors[key]}</span>}
    </label>
  );

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const result = buildPart(form, part?.id ?? newPartId(), part ?? undefined);
        if (!result.ok) {
          setErrors(result.errors);
          return;
        }
        onSave(result.part);
      }}
      className="min-h-0 flex flex-col"
    >
      <div className="overflow-y-auto p-3 space-y-3">
        <div className="grid sm:grid-cols-[2fr_1fr_1fr] gap-3">
          {field('name', 'Nome da peça')}
          {field('shortName', 'Nome curto (opcional)')}
          <label className="block space-y-1">
            <span className="text-ink-2">Tipo</span>
            <select value={form.category} onChange={(e) => change({ category: e.target.value as PartCategory })} className={input}>
              {Object.entries(PART_CATEGORIES).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {field('width', 'Largura (mm)', true)}
          {field('depth', 'Profundidade (mm)', true)}
          {field('height', 'Altura (mm)', true)}
          {field('mass', 'Peso (g)', true)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {field('minV', 'Tensão mínima (V, opcional)', true)}
          {field('maxV', 'Tensão máxima (V)', true)}
        </div>
        {field('description', 'Para que serve (opcional)')}

        <fieldset className="space-y-1.5">
          <legend className="text-ink-2 pb-1">Pinos, da esquerda para a direita</legend>
          {form.pins.map((pin, i) => {
            const locked = wiredPins.has(pin.name) && Boolean(part?.pins.some((p) => p.id === pin.name));
            return (
              <div key={i} className="flex items-center gap-2">
                <input
                  aria-label={`Nome do pino ${i + 1}`}
                  value={pin.name}
                  disabled={locked}
                  onChange={(e) => setPin(i, { name: e.target.value })}
                  className={`${input} max-w-[150px] disabled:opacity-60`}
                />
                <select
                  aria-label={`Função do pino ${i + 1}`}
                  value={pin.role}
                  onChange={(e) => setPin(i, { role: e.target.value as PinRole })}
                  className={`${input} max-w-[190px]`}
                >
                  {Object.entries(PIN_ROLES).map(([id, { label }]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
                {locked ? (
                  <span className="text-ink-2">Tem fio ligado</span>
                ) : (
                  <button
                    type="button"
                    aria-label={`Remover pino ${i + 1}`}
                    onClick={() => change({ pins: form.pins.filter((_, k) => k !== i) })}
                    className="w-8 h-8 grid place-items-center rounded hover:bg-raised"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
          <button
            type="button"
            disabled={form.pins.length >= MAX_PINS}
            onClick={() => change({ pins: [...form.pins, { name: `P${form.pins.length + 1}`, role: 'signal' }] })}
            className={button}
          >
            <Plus className="w-3.5 h-3.5" /> Pino
          </button>
          {errors.pins && <p className="text-danger-ink">{errors.pins}</p>}
        </fieldset>
        <p className="text-ink-2 leading-snug">
          A peça entra na bancada, no CAD, na montagem e no peso do robô, e a tensão é conferida. O simulador não imita o
          funcionamento dela: o código não recebe leituras desta peça.
        </p>
      </div>
      <div className="flex justify-end gap-2 p-3 border-t border-line">
        <button type="button" onClick={onCancel} className={button}>
          Cancelar
        </button>
        <button
          type="submit"
          data-testid="part-save"
          className="min-h-8 px-3 rounded font-medium text-white bg-accent-solid hover:bg-accent-solid/85"
        >
          {part ? 'Salvar peça' : 'Cadastrar'}
        </button>
      </div>
    </form>
  );
}
