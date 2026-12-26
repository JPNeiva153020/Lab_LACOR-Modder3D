/**
 * Endereço e chave pública da nuvem, definidos no build (ver .env.example).
 * Sem eles o sistema funciona como sempre, só neste navegador, e nada de conta aparece.
 */
export const CLOUD_URL: string = import.meta.env.VITE_CLOUD_URL ?? '';
export const CLOUD_KEY: string = import.meta.env.VITE_CLOUD_KEY ?? '';
export const cloudAvailable = Boolean(CLOUD_URL && CLOUD_KEY);

/** Muda quando o texto de "O que guardamos" mudar; a pessoa aceita de novo. */
export const TERMS_VERSION = '2';
