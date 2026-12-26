/**
 * Onde a entrada fica guardada. Em computador dividido, só até fechar a aba (sessionStorage);
 * no computador da própria pessoa, até ela sair (localStorage).
 */
const USER_KEY = 'lacor_cloud_user';
export const SESSION_KEY = 'lacor_cloud_session';

export interface CloudUser {
  id: string;
  email: string;
  /** Versão dos termos que a pessoa aceitou; vazio até aceitar. */
  terms: string;
  /** Como professor e equipe veem a pessoa. */
  name: string;
  /** Pode criar turma; quem decide de verdade é o banco. */
  canTeach: boolean;
}

let remember = false;
/** Para navegador que bloqueia o armazenamento: a entrada vale até recarregar. */
const memory = new Map<string, string>();

function read(key: string): string | null {
  try {
    return sessionStorage.getItem(key) ?? localStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

function clear(key: string): void {
  memory.delete(key);
  try {
    sessionStorage.removeItem(key);
    localStorage.removeItem(key);
  } catch {
    // Sem armazenamento não há o que limpar.
  }
}

function write(key: string, value: string): void {
  clear(key);
  try {
    (remember ? localStorage : sessionStorage).setItem(key, value);
  } catch {
    memory.set(key, value);
  }
}

export const sessionStore = { getItem: read, setItem: write, removeItem: clear };

export function setRemember(value: boolean): void {
  remember = value;
}

export function loadUser(): CloudUser | null {
  try {
    remember = localStorage.getItem(USER_KEY) !== null;
    const value = JSON.parse(read(USER_KEY) ?? 'null') as Partial<CloudUser> | null;
    return value && typeof value.id === 'string' && typeof value.email === 'string'
      ? { id: value.id, email: value.email, terms: String(value.terms ?? ''), name: String(value.name ?? ''), canTeach: value.canTeach === true }
      : null;
  } catch {
    return null;
  }
}

export const saveUser = (user: CloudUser) => write(USER_KEY, JSON.stringify(user));

export function clearSession(): void {
  clear(USER_KEY);
  clear(SESSION_KEY);
}
