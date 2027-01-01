import { useEffect } from 'react';
import { create } from 'zustand';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { useLabStore, type WorkspaceTab } from '../store/useLabStore.js';
import { useUiStore, type HomePage, type Stage } from '../store/useUiStore.js';
import { useProjectStore } from './useProjectStore.js';

/** Onde a pessoa está no laboratório. */
export type Place =
  | { at: 'home'; area: HomePage; lesson: string | null }
  | { at: 'project'; id: string; tab: WorkspaceTab; viewing: boolean }
  | { at: 'stage'; stage: Stage; under: Exclude<Place, { at: 'stage' | 'duel' | 'race' }> }
  | { at: 'duel' }
  | { at: 'race' };
export interface Step {
  place: Place;
  /** Quanto a página inicial estava rolada ao sair dela. */
  scroll: number;
}

const AREA_NAMES: Record<HomePage, string> = {
  start: 'Início',
  scenarios: 'Projetos reais',
  learn: 'Aprender',
  training: 'Treino',
  events: 'Eventos LACOR',
  classes: 'Turmas',
  projects: 'Meus projetos',
  admin: 'Administração',
};
const TAB_NAMES: Record<WorkspaceTab, string> = { electronics: 'Eletrônica', cad: 'CAD 3D', assembly: 'Montagem 3D', arena: 'Arena 3D', lego: 'EV3 e SPIKE' };

export const placeName = (p: Place): string =>
  p.at === 'home' ? (p.area === 'learn' && p.lesson ? 'Aula' : AREA_NAMES[p.area]) : p.at === 'project' ? TAB_NAMES[p.tab] : p.at === 'stage' ? 'Cenário' : p.at === 'race' ? 'Corrida' : 'Sumô';

export const samePlace = (a: Place, b: Place): boolean => JSON.stringify(a) === JSON.stringify(b);

/** Ir para onde se acabou de sair conta como voltar; o resto é um passo novo, e o que vinha adiante some. */
export function nextStep(steps: Step[], at: number, place: Place): { steps: Step[]; at: number; back: boolean } | null {
  if (samePlace(steps[at].place, place)) return null;
  if (at > 0 && samePlace(steps[at - 1].place, place)) return { steps, at: at - 1, back: true };
  return { steps: [...steps.slice(0, at + 1), { place, scroll: 0 }], at: at + 1, back: false };
}

/** `from`: nome do lugar anterior; null quando não há para onde voltar. */
export const useTrail = create<{ from: string | null }>(() => ({ from: null }));

const KEY = 'lacor_trilha';
const MAX = 60;
let steps: Step[] = [];
let at = 0;
let started = false;
let restoring = false;
let scroll = 0;
let outside: string | null = null;
const inner: Array<() => void> = [];

function here(): Place {
  const ui = useUiStore.getState();
  const project = useProjectStore.getState();
  if (ui.duelOpen) return { at: 'duel' };
  if (ui.raceOpen) return { at: 'race' };
  const under: Place =
    project.homeOpen || !project.currentId
      ? { at: 'home', area: ui.homeArea, lesson: ui.homeArea === 'learn' ? ui.lesson : null }
      : { at: 'project', id: project.currentId, tab: useLabStore.getState().workspaceTab, viewing: project.viewing !== null };
  return ui.stage ? { at: 'stage', stage: { ...ui.stage }, under } : under;
}

const page = () => document.querySelector('[data-testid="home-page"]');

function publish(): void {
  useTrail.setState({ from: at > 0 ? placeName(steps[at - 1].place) : outside });
  try {
    sessionStorage.setItem(KEY, JSON.stringify(steps.slice(0, at + 1)));
  } catch {
    // Sem armazenamento, a trilha vale até recarregar.
  }
}

const mark = (push: boolean) => history[push ? 'pushState' : 'replaceState']({ lacor: at }, '');

function record(): void {
  // O tutorial passeia pelas telas sozinho
  if (restoring || useUiStore.getState().tourStep !== null || !useProjectStore.getState().ready) return;
  const next = nextStep(steps, at, here());
  if (!next) return;
  steps[at] = { ...steps[at], scroll };
  if (next.back) {
    at = next.at;
    history.back();
  } else {
    steps = next.steps.map((s, i) => (i === at ? steps[at] : s));
    at = next.at;
    scroll = 0;
    if (steps.length > MAX) {
      steps = steps.slice(-MAX);
      at = steps.length - 1;
    }
    mark(true);
  }
  publish();
}

/** Espera a página ter altura para voltar ao ponto em que ela estava. */
function scrollBack(top: number): void {
  if (!top) return;
  let tries = 0;
  const step = () => {
    const el = page();
    if (el && el.scrollHeight - el.clientHeight >= top) el.scrollTop = top;
    else if (++tries < 60) setTimeout(step, 30);
  };
  setTimeout(step, 30);
}

async function openUnder(place: Extract<Place, { at: 'home' | 'project' }>): Promise<void> {
  const ui = useUiStore.getState();
  const project = useProjectStore.getState();
  if (place.at === 'home') {
    if (place.area === 'learn') ui.openLesson(place.lesson);
    ui.setHomeArea(place.area);
    if (!project.homeOpen) await project.openHome();
  } else if (place.viewing || !(place.id === project.currentId || project.projects.some((p) => p.projectId === place.id))) {
    // O projeto só visto, ou já excluído, não reabre: a pessoa fica onde ele estaria na lista
    if (project.currentId === place.id) project.closeHome();
    else if (!project.homeOpen) await project.openHome();
  } else {
    await project.openProject(place.id);
    useLabStore.getState().setWorkspaceTab(place.tab);
  }
}

async function restore(place: Place): Promise<void> {
  const ui = useUiStore.getState();
  if (place.at === 'duel' || place.at === 'race') ui.setStage(null);
  ui.setDuelOpen(place.at === 'duel');
  ui.setRaceOpen(place.at === 'race');
  if (place.at === 'duel' || place.at === 'race') return;
  if (place.at === 'stage') {
    await openUnder(place.under);
    return ui.setStage(place.stage);
  }
  ui.setStage(null);
  await openUnder(place);
}

/** Fecha o que estiver por cima da tela; false quando não havia nada. */
function closeTop(): boolean {
  const ui = useUiStore.getState();
  const cloud = useCloudStore.getState();
  if (cloud.dialogOpen) cloud.setDialogOpen(false);
  else if (ui.paletteOpen) ui.setPaletteOpen(false);
  else if (ui.partsOpen) ui.setPartsOpen(false);
  else if (ui.appearanceOpen) ui.setAppearanceOpen(false);
  else if (inner.length) inner[inner.length - 1]();
  else return false;
  return true;
}

function onPop(e: PopStateEvent): void {
  const to = (e.state as { lacor?: number } | null)?.lacor;
  if (typeof to !== 'number' || !steps[to]) return mark(false);
  if (to === at) return;
  if (to < at && closeTop()) {
    // O botão do navegador fechou a janela: a pessoa continua no mesmo lugar
    history.go(at - to);
    return;
  }
  steps[at] = { ...steps[at], scroll };
  at = to;
  arrive();
}

/** Abre o lugar do passo atual e devolve a rolagem. */
function arrive(): void {
  restoring = true;
  scroll = steps[at].scroll;
  void restore(steps[at].place).finally(() => {
    restoring = false;
    steps[at] = { ...steps[at], place: here() };
    scrollBack(steps[at].scroll);
    publish();
  });
}

/** Liga os botões de voltar, do laboratório e do navegador, aos lugares por onde a pessoa passou. */
export function startTrail(): () => void {
  if (started) return () => undefined;
  started = true;
  const saved = (history.state as { lacor?: number } | null)?.lacor;
  try {
    const old = JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as Step[];
    if (typeof saved === 'number' && old[saved]) steps = old.slice(0, saved + 1);
  } catch {
    // Trilha estragada: começa outra
  }
  const again = steps.at(-1);
  if (!again) steps = [{ place: here(), scroll: 0 }];
  at = steps.length - 1;
  if (document.referrer.startsWith(`${location.origin}/estudos`)) outside = 'Estudos';
  mark(false);
  // Recarregou, ou voltou dos estudos: abre na mesma tela
  if (again) arrive();
  else publish();

  let timer: ReturnType<typeof setTimeout> | undefined;
  // Uma ida mexe em mais de um lugar do estado: junta tudo em um passo só
  const soon = () => {
    clearTimeout(timer);
    timer = setTimeout(record, 0);
  };
  const stops = [useUiStore, useProjectStore, useLabStore].map((store) => (store.subscribe as (f: () => void) => () => void)(soon));
  const onScroll = (e: Event) => {
    if (e.target === page()) scroll = page()!.scrollTop;
  };
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });
  addEventListener('popstate', onPop);
  return () => {
    stops.forEach((stop) => stop());
    clearTimeout(timer);
    document.removeEventListener('scroll', onScroll, { capture: true });
    removeEventListener('popstate', onPop);
    started = false;
    steps = [];
  };
}

/** Volta um passo. Sem passo anterior, sai do projeto para a tela inicial. */
export function goBack(): void {
  if (useTrail.getState().from !== null) history.back();
  else void goStart();
}

export async function goStart(): Promise<void> {
  const ui = useUiStore.getState();
  ui.setStage(null);
  ui.setDuelOpen(false);
  ui.setRaceOpen(false);
  ui.setHomeArea('start');
  const project = useProjectStore.getState();
  if (!project.homeOpen) await project.openHome();
}

/** Uma etapa dentro da tela, como a oficina do sumô: o voltar do navegador fecha ela primeiro. */
export function useInnerBack(active: boolean, back: () => void): void {
  useEffect(() => {
    if (!active) return;
    inner.push(back);
    return () => void inner.splice(inner.indexOf(back), 1);
  });
}
