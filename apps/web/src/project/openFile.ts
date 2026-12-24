import { MAX_PROJECT_JSON_CHARS } from '@lacor/schema';
import { useProjectStore } from './useProjectStore.js';

/** Abre o seletor de arquivos e importa um projeto (.lacorproj.json v1/v2 ou .assembly.json). */
export function pickProjectFile(): void {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = () => {
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > MAX_PROJECT_JSON_CHARS) {
      // Nem carrega na memória: a mensagem é a mesma de quem valida o conteúdo.
      void useProjectStore.getState().importText(' '.repeat(MAX_PROJECT_JSON_CHARS + 1));
      return;
    }
    void file.text().then((text) => useProjectStore.getState().importText(text));
  };
  input.click();
}
