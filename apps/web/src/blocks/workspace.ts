import * as Blockly from 'blockly';

/** Área de blocos com o visual do laboratório. Devolve também como desmontar. */
export function injectWorkspace(
  el: HTMLElement,
  toolbox: Blockly.utils.toolbox.ToolboxDefinition,
  startScale = 0.84,
): { workspace: Blockly.WorkspaceSvg; dispose: () => void } {
  const theme = Blockly.Theme.defineTheme('lacorDark', {
    name: 'lacorDark',
    base: Blockly.Themes.Classic,
    componentStyles: {
      workspaceBackgroundColour: '#111317',
      toolboxBackgroundColour: '#16191f',
      toolboxForegroundColour: '#e6edf3',
      flyoutBackgroundColour: '#16191f',
      flyoutForegroundColour: '#e6edf3',
      flyoutOpacity: 0.96,
      scrollbarColour: '#323b4a',
      insertionMarkerColour: '#38bdf8',
    },
  });
  const workspace = Blockly.inject(el, {
    toolbox,
    theme,
    grid: { spacing: 20, length: 3, colour: '#262c36', snap: true },
    zoom: { controls: true, wheel: true, startScale, maxScale: 1.4, minScale: 0.5 },
    trashcan: true,
    sounds: false,
    // Sem isto os ícones vêm de um site externo.
    media: `${import.meta.env.BASE_URL}blockly/`,
  });
  const observer = new ResizeObserver(() => Blockly.svgResize(workspace));
  observer.observe(el);
  return {
    workspace,
    dispose: () => {
      observer.disconnect();
      workspace.dispose();
    },
  };
}
