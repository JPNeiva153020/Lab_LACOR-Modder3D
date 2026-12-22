import { useProjectStore } from './useProjectStore.js';

/** Abre o seletor de arquivos e importa um projeto (.lacorproj.json v1/v2 ou .assembly.json). */
export function pickProjectFile(): void {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  input.onchange = () => {
    const file = input.files?.[0];
    if (file) void file.text().then((text) => useProjectStore.getState().importText(text));
  };
  input.click();
}
