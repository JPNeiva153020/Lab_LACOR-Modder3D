import { StateEffect, StateField, type EditorState } from '@codemirror/state';
import { Decoration, EditorView, type DecorationSet } from '@codemirror/view';

export const lacorEditorTheme = EditorView.theme({
  '&': {
    height: '100%',
    fontSize: '12px',
    backgroundColor: '#111317',
  },
  '.cm-scroller': {
    fontFamily: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace",
    overflow: 'auto',
  },
  '.cm-stopped-line, .cm-stopped-line.cm-activeLine': {
    backgroundColor: 'rgb(245 158 11 / 0.22)',
    boxShadow: 'inset 3px 0 0 #f59e0b',
  },
  '.cm-gutters': {
    backgroundColor: '#14171c',
    borderRight: '1px solid #262c36',
    color: '#6e7681',
  },
});

/** Destaca a linha em que o passo a passo parou. */
const setStoppedLine = StateEffect.define<number | null>();
export const stoppedLine = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(marks, tr) {
    let next = marks.map(tr.changes);
    for (const effect of tr.effects) {
      if (!effect.is(setStoppedLine)) continue;
      const line = effect.value;
      next =
        line !== null && line <= tr.state.doc.lines
          ? Decoration.set([Decoration.line({ class: 'cm-stopped-line' }).range(tr.state.doc.line(line).from)])
          : Decoration.none;
    }
    return next;
  },
  provide: (field) => EditorView.decorations.from(field),
});

/** Marca a linha e a traz para a tela; null apaga a marca. */
export function stopAtLine(state: EditorState, line: number | null): StateEffect<unknown>[] {
  const effects: StateEffect<unknown>[] = [setStoppedLine.of(line)];
  if (line !== null && line <= state.doc.lines) {
    effects.push(EditorView.scrollIntoView(state.doc.line(line).from, { y: 'nearest', yMargin: 40 }));
  }
  return effects;
}
