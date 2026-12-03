import { daysBetween } from './dates';
import type { Gate, MappingResponse, MappingStatement, Round, Session, Settings } from '../data/types';

export const TOTAL_SESSIONS = 12;
export const STATEMENTS_PER_GATE = 3;
/** How many gates a participant chooses in the closing question. */
export const FOCUS_GATES = 2;
export const TOTAL_GATES = 7;
export const MAX_QUESTIONS_PER_SESSION = 4;
export const LAST_SESSION = 12;

/** A session is completed when staff marked it so, or when its date has passed. */
export function isSessionCompleted(session: Session, today: string): boolean {
  if (session.status === 'completed') return true;
  return session.date !== null && daysBetween(session.date, today) > 0;
}

export function completedCount(sessions: Session[], today: string): number {
  return sessions.filter((s) => isSessionCompleted(s, today)).length;
}

/**
 * The next session is the lowest-numbered session that is not completed.
 * Its date may still be undetermined.
 */
export function nextSession(sessions: Session[], today: string): Session | null {
  const open = sessions.filter((s) => !isSessionCompleted(s, today)).sort((a, b) => a.number - b.number);
  return open[0] ?? null;
}

/** Days until a dated session; null when the date is not set. Never negative. */
export function daysUntil(session: Session, today: string): number | null {
  if (session.date === null) return null;
  return Math.max(0, daysBetween(today, session.date));
}

/** A journal station opens on the date of its session. */
export function isStationOpen(session: Session, today: string): boolean {
  return session.date !== null && daysBetween(session.date, today) >= 0;
}

export function sortStatements(statements: MappingStatement[]): MappingStatement[] {
  return [...statements].sort((a, b) => a.gateNumber - b.gateNumber || a.sortOrder - b.sortOrder);
}

/**
 * A fixed, mixed order of the statements for one participant and round, so that the gate a
 * statement belongs to cannot be read from its position. The same seed always gives the same
 * order, which lets a participant leave the questionnaire and continue where they stopped.
 */
export function shuffleStatements(statements: MappingStatement[], seed: string): MappingStatement[] {
  // FNV-1a hash of the seed, then the mulberry32 generator and a Fisher-Yates shuffle.
  let state = 2166136261;
  for (let i = 0; i < seed.length; i++) state = Math.imul(state ^ seed.charCodeAt(i), 16777619);
  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const order = sortStatements(statements);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** The questionnaire is ready for participants only when all 21 statements and both closing questions exist. */
export function isQuestionnaireComplete(
  statements: MappingStatement[],
  gates: Gate[],
  settings: Pick<Settings, 'mappingFocusQuestion' | 'mappingOpenQuestion'>,
): boolean {
  if (gates.length !== TOTAL_GATES || settings.mappingFocusQuestion.trim() === '' || settings.mappingOpenQuestion.trim() === '') return false;
  return gates.every(
    (g) => statements.filter((s) => s.gateNumber === g.number && s.body.trim() !== '').length === STATEMENTS_PER_GATE,
  );
}

export interface GateAverage {
  gate: Gate;
  /** Mean score 1 to 5 rounded to one decimal place, or null when the gate has no answers in this round. */
  average: number | null;
}

const roundToTenth = (value: number) => Math.round(value * 10) / 10;

export function gateAverages(
  gates: Gate[],
  statements: MappingStatement[],
  responses: MappingResponse[],
  round: Round,
): GateAverage[] {
  const byStatement = new Map(responses.filter((r) => r.round === round).map((r) => [r.statementId, r.score]));
  return [...gates]
    .sort((a, b) => a.number - b.number)
    .map((gate) => {
      const scores = statements
        .filter((s) => s.gateNumber === gate.number)
        .map((s) => byStatement.get(s.id))
        .filter((v): v is number => v !== undefined);
      const average = scores.length ? roundToTenth(scores.reduce((sum, v) => sum + v, 0) / scores.length) : null;
      return { gate, average };
    });
}

export function formatAverage(value: number | null): string {
  return value === null ? '–' : value.toFixed(1);
}

export interface GateRanking {
  /** The gates with the highest scores, highest first. */
  strengths: GateAverage[];
  /** The gates with the lowest scores, lowest first. Never a gate already listed as a strength. */
  development: GateAverage[];
}

/** The two highest and the two lowest gates. Equal scores are ordered by gate number. */
export function rankGates(averages: GateAverage[], count = 2): GateRanking {
  const scored = averages.filter((a): a is GateAverage & { average: number } => a.average !== null);
  const strengths = [...scored].sort((a, b) => b.average - a.average || a.gate.number - b.gate.number).slice(0, count);
  const development = scored
    .filter((a) => !strengths.includes(a))
    .sort((a, b) => a.average - b.average || a.gate.number - b.gate.number)
    .slice(0, count);
  return { strengths, development };
}

/** Change between the two rounds, computed on the rounded scores so that the table adds up. */
export function scoreChange(before: number | null, after: number | null): number | null {
  return before === null || after === null ? null : roundToTenth(after - before);
}

/** +0.4, −0.3 or 0.0. */
export function formatChange(value: number | null): string {
  if (value === null) return '–';
  return `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(1)}`;
}

/** The closing round of the mapping opens on the date of the last session. */
export function isEndRoundOpen(sessions: Session[], today: string): boolean {
  const last = sessions.find((s) => s.number === LAST_SESSION);
  return !!last && isStationOpen(last, today);
}
