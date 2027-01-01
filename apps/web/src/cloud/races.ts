import { LegoRobotSchema, RaceRunSchema, type LegoRobotDoc, type RaceRun } from '@lacor/schema';
import type { JoinDuel } from './duels.js';
import { cloud } from './useCloudStore.js';

export type RaceSide = 'a' | 'b';
export interface RaceState {
  code: string;
  track: string;
  side: RaceSide;
  names: Record<RaceSide, string | null>;
  /** Número da corrida; 0 enquanto os dois não mandaram. */
  round: number;
  /** Só vem quando a corrida é nova para quem pergunta. */
  runs: Record<RaceSide, unknown> | null;
  winner: RaceSide | 'draw' | null;
  waiting: Record<RaceSide, boolean>;
  wins: Record<RaceSide, number>;
}
export interface ChallengeSummary {
  id: string;
  title: string;
  dueAt: string;
  open: boolean;
  /** null quando é para todo mundo. */
  className: string | null;
  runs: number;
  place: number | null;
}
export interface ChallengeRow {
  place: number;
  name: string;
  me: boolean;
  /** Só quem organiza recebe. */
  userId: string | null;
  robot: string | null;
  ms: number | null;
  progress: number;
  tries: number;
}
export interface ChallengeDetail {
  id: string;
  title: string;
  track: string;
  dueAt: string;
  open: boolean;
  manages: boolean;
  className: string | null;
  ranking: ChallengeRow[];
}
export interface TableRow {
  place: number;
  name: string;
  me: boolean;
  points: number;
  wins: number;
  podiums: number;
}

const call = async <T>(name: string, args?: Record<string, unknown>) => (await cloud()).call<T>(name, args);
const bare = ({ name, ms, progress, look, trace }: RaceRun): RaceRun => ({ name, ms, progress, look, trace });

export const readRun = (raw: unknown): RaceRun => RaceRunSchema.parse(raw);

export const races = {
  open: (track: string) => call<string>('open_race', { p_track: track }),
  join: (code: string) => call<JoinDuel>('join_race', { p_code: code }),
  setTrack: (id: string, track: string) => call<null>('set_race_track', { p_id: id, p_track: track }),
  send: (id: string, track: string, run: RaceRun) => call<null>('send_race_run', { p_id: id, p_track: track, p_run: bare(run) }),
  state: (id: string, round: number) => call<RaceState>('race_state', { p_id: id, p_round: round }),
  leave: (id: string) => call<null>('leave_race', { p_id: id }),

  challenges: () => call<ChallengeSummary[]>('race_challenges'),
  challenge: (id: string) => call<ChallengeDetail>('race_challenge', { p_id: id }),
  create: (title: string, track: string, due: string, classId: string | null) =>
    call<string>('create_race_challenge', { p_title: title, p_track: track, p_due: due, p_class: classId }),
  close: (id: string) => call<null>('close_race_challenge', { p_id: id }),
  remove: (id: string) => call<null>('delete_race_challenge', { p_id: id }),
  /** true quando virou a melhor corrida da pessoa. */
  submit: (id: string, { ms, progress }: RaceRun, { id: robotId, name, lego: { blocks: _blocks, ...lego } }: LegoRobotDoc) =>
    call<boolean>('send_challenge_run', { p_id: id, p_run: { ms, progress }, p_robot: { id: robotId, name, lego } }),
  robotOf: async (id: string, userId: string): Promise<LegoRobotDoc> => LegoRobotSchema.parse(await call<unknown>('challenge_robot', { p_id: id, p_user: userId })),
  drop: (id: string, userId: string) => call<null>('remove_challenge_run', { p_id: id, p_user: userId }),
  table: (month: boolean) => call<TableRow[]>('race_table', { p_month: month }),
};
