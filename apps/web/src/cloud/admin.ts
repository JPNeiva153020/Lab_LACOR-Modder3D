import { cloud } from './useCloudStore.js';

export interface UsageDay {
  day: string;
  accounts: number;
  visitors: number;
  minutes: number;
}

export interface AdminOverview {
  onlineAccounts: number;
  onlineVisitors: number;
  activeAccounts: number;
  days: UsageDay[];
  areas: Array<{ id: string; minutes: number }>;
  devices: Array<{ id: string; minutes: number }>;
  totals: {
    accounts: number;
    projects: number;
    robots: number;
    classes: number;
    submissions: number;
    institutions: number;
    databaseBytes: number;
  };
  log: Array<{ at: string; admin: string; action: string; target: string }>;
}

export interface AdminPerson {
  email: string;
  name: string | null;
  teacher: boolean;
  invitedAt: string;
  state: 'invited' | 'ok' | 'no_profile' | 'guardian_pending';
  hasGuardian: boolean;
  siteAdmin: boolean;
  projects: number;
  lastUse: string | null;
  /** Nos últimos 30 dias. */
  minutes: number;
  days: number;
}

/** Endereço onde uma cópia do sistema tentou abrir. */
export interface SiteCopy {
  host: string;
  firstAt: string;
  lastAt: string;
  times: number;
}

const call = async <T>(name: string, args?: Record<string, unknown>) => (await cloud()).call<T>(name, args);

export const admin = {
  overview: (days: number) => call<AdminOverview>('admin_overview', { p_days: days }),
  copies: () => call<SiteCopy[]>('admin_copies'),
  people: () => call<AdminPerson[]>('admin_people'),
  invite: (email: string, teacher: boolean) => call<null>('admin_invite', { p_email: email, p_teacher: teacher }),
  cancelInvite: (email: string) => call<null>('admin_cancel_invite', { p_email: email }),
  createInstitution: (name: string, email: string) => call<string>('admin_create_institution', { p_name: name, p_email: email }),
};

/** 135 → "2 h 15 min". */
export function showMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60).toLocaleString('pt-BR')} h${rest ? ` ${rest} min` : ''}`;
}

/** Planilha com as pessoas; aspas e fórmulas neutralizadas para o Excel. */
export function peopleCsv(people: AdminPerson[]): string {
  const cell = (value: string | number | null) => {
    const text = String(value ?? '');
    return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
  };
  const rows = people.map((p) => [p.name, p.email, p.state, p.teacher ? 'sim' : 'não', p.projects, p.days, p.minutes, p.lastUse]);
  return `\ufeff${[['Nome', 'E-mail', 'Situação', 'Professor', 'Projetos', 'Dias de uso (30 dias)', 'Minutos (30 dias)', 'Último uso'], ...rows].map((r) => r.map(cell).join(';')).join('\r\n')}`;
}
