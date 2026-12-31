/**
 * Menu do laboratório e dos estudos: barra ao lado no computador; no celular, logo e
 * ferramentas em cima e as páginas embaixo, ao alcance do polegar.
 */
export const NAV_SHELL = 'max-lg:contents lg:w-60 lg:shrink-0 lg:flex lg:flex-col lg:py-5 lg:px-3 lg:overflow-y-auto bg-panel border-line lg:border-r';
export const NAV_HEAD = 'shrink-0 max-lg:px-3 max-lg:py-2 max-lg:bg-panel max-lg:border-b border-line lg:px-2 lg:pb-5';
export const NAV =
  'max-lg:order-last max-lg:shrink-0 max-lg:px-2 max-lg:pt-1.5 max-lg:pb-[max(0.375rem,env(safe-area-inset-bottom))] max-lg:bg-panel max-lg:border-t border-line flex gap-1 overflow-x-auto [scrollbar-width:none]! lg:flex-col lg:overflow-visible';
export const NAV_GROUP = 'max-lg:hidden px-3 pt-4 pb-1 text-[13px] text-ink-3';
export const NAV_FOOT = 'flex lg:gap-1 max-lg:absolute max-lg:z-10 max-lg:top-2 max-lg:right-2 lg:flex-col lg:mt-auto lg:pt-6';
export const NAV_TOOL = 'h-10 px-3 rounded-md flex items-center gap-2.5 text-[13px] whitespace-nowrap max-lg:w-9 max-lg:justify-center max-lg:px-0 text-ink-2 hover:bg-raised hover:text-ink';
/** Volta dos estudos ao site: em destaque no alto do menu; no celular, um botão com nome no canto. */
export const NAV_BACK =
  'max-lg:hidden shrink-0 mb-4 min-h-14 px-3.5 rounded-xl flex items-center gap-3 text-[15px] leading-tight font-medium text-white bg-accent-solid hover:bg-accent-solid/85 transition-colors';
export const NAV_BACK_FOOT =
  'flex items-center gap-2 text-[13px] font-medium whitespace-nowrap rounded-md border border-accent/50 bg-accent/10 text-accent-ink hover:bg-accent/20 max-lg:h-9 max-lg:px-3 max-lg:ml-1 lg:h-11 lg:px-3';
export const navItem = (on: boolean) =>
  `shrink-0 rounded-md flex items-center whitespace-nowrap max-lg:flex-col max-lg:justify-center max-lg:gap-1 max-lg:min-w-[72px] max-lg:h-[52px] max-lg:px-2.5 max-lg:text-[12px] lg:min-h-10 lg:px-3 lg:gap-2.5 lg:text-[14px] ${on ? 'bg-accent/15 text-ink font-medium' : 'text-ink-2 hover:bg-raised hover:text-ink'}`;
