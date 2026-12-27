import { useSyncExternalStore } from 'react';

/** Celular ou tablet em pé: não cabem painéis dos dois lados da cena. O mesmo limite está no index.css. */
const query = typeof matchMedia === 'function' ? matchMedia('(max-width: 1023px)') : null;

export const isSmallScreen = (): boolean => query?.matches ?? false;

const subscribe = (tell: () => void) => {
  query?.addEventListener('change', tell);
  return () => query?.removeEventListener('change', tell);
};

export const useSmallScreen = (): boolean => useSyncExternalStore(subscribe, isSmallScreen);
