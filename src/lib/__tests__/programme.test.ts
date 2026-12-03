import { describe, expect, it } from 'vitest';
import type { Gate, MappingResponse, MappingStatement, Session } from '../../data/types';
import { daysBetween, formatDate, formatDayMonth, todayInIsrael } from '../dates';
import {
  completedCount, daysUntil, formatAverage, formatChange, gateAverages, isEndRoundOpen, isQuestionnaireComplete,
  isSessionCompleted, isStationOpen, nextSession, rankGates, scoreChange, shuffleStatements,
} from '../programme';

const session = (number: number, date: string | null, status: Session['status'] = 'scheduled'): Session => ({
  number, title: null, date, location: null, gateNumber: null, description: null, status, speakers: [], materials: [],
});
const gates: Gate[] = Array.from({ length: 7 }, (_, i) => ({ number: i + 1, title: `gate ${i + 1}` }));
const statements: MappingStatement[] = gates.flatMap((g) =>
  [1, 2, 3].map((o) => ({ id: `${g.number}.${o}`, gateNumber: g.number, sortOrder: o, title: 'skill', body: 'text' })),
);
const questions = { mappingFocusQuestion: 'two gates', mappingOpenQuestion: 'question' };
/** Gate averages from a list of seven scores, gate 1 first. */
const scored = (values: number[]) => gates.map((gate, i) => ({ gate, average: values[i] }));

describe('dates', () => {
  it('reads today as the calendar date in Israel', () => {
    // 22:30 UTC on 29 December is already 30 December in Israel (UTC+2 in winter).
    expect(todayInIsrael(new Date('2026-12-29T22:30:00Z'))).toBe('2026-12-30');
    expect(todayInIsrael(new Date('2026-12-29T21:30:00Z'))).toBe('2026-12-29');
  });
  it('counts whole days and formats dates left to right', () => {
    expect(daysBetween('2026-11-19', '2026-12-30')).toBe(41);
    expect(daysBetween('2026-12-30', '2026-12-29')).toBe(-1);
    expect(formatDate('2026-12-30')).toBe('30.12.2026');
    expect(formatDayMonth('2026-12-30')).toBe('30.12');
  });
});

describe('session status', () => {
  const sessions = [session(1, '2026-12-30'), session(2, '2027-01-20'), session(3, null)];

  it('treats a session as completed the day after its date, or when staff mark it', () => {
    expect(isSessionCompleted(sessions[0], '2026-12-30')).toBe(false);
    expect(isSessionCompleted(sessions[0], '2026-12-31')).toBe(true);
    expect(isSessionCompleted(session(3, null, 'completed'), '2026-01-01')).toBe(true);
    expect(isSessionCompleted(session(3, null), '2030-01-01')).toBe(false);
  });
  it('finds the next session and the days remaining', () => {
    expect(nextSession(sessions, '2026-11-19')?.number).toBe(1);
    expect(daysUntil(sessions[0], '2026-11-19')).toBe(41);
    expect(daysUntil(sessions[0], '2026-12-30')).toBe(0);
    expect(nextSession(sessions, '2026-12-31')?.number).toBe(2);
    expect(nextSession(sessions, '2027-01-21')?.number).toBe(3);
    expect(daysUntil(sessions[2], '2027-01-21')).toBeNull();
    expect(completedCount(sessions, '2027-01-21')).toBe(2);
    expect(nextSession([session(1, '2026-12-30')], '2027-01-01')).toBeNull();
  });
  it('opens a journal station on the session date and not before', () => {
    expect(isStationOpen(sessions[0], '2026-12-29')).toBe(false);
    expect(isStationOpen(sessions[0], '2026-12-30')).toBe(true);
    expect(isStationOpen(sessions[2], '2030-01-01')).toBe(false);
  });
  it('opens the closing round of the mapping on the date of session 12', () => {
    const all = [session(1, '2026-12-30'), session(12, '2027-06-16')];
    expect(isEndRoundOpen(all, '2027-06-15')).toBe(false);
    expect(isEndRoundOpen(all, '2027-06-16')).toBe(true);
    expect(isEndRoundOpen([session(12, null)], '2027-06-16')).toBe(false);
  });
});

describe('mapping questionnaire', () => {
  it('is complete only with three statements per gate and both closing questions', () => {
    expect(isQuestionnaireComplete(statements, gates, questions)).toBe(true);
    expect(isQuestionnaireComplete(statements, gates, { ...questions, mappingOpenQuestion: '  ' })).toBe(false);
    expect(isQuestionnaireComplete(statements, gates, { ...questions, mappingFocusQuestion: '' })).toBe(false);
    expect(isQuestionnaireComplete(statements.slice(0, 20), gates, questions)).toBe(false);
    expect(isQuestionnaireComplete(statements.filter((s) => s.sortOrder < 3), gates, questions)).toBe(false);
  });
  it('scores a gate as the mean of its three statements, rounded to one decimal place, per round', () => {
    const responses: MappingResponse[] = [
      { round: 'start', statementId: '1.1', score: 3 },
      { round: 'start', statementId: '1.2', score: 4 },
      { round: 'start', statementId: '1.3', score: 4 },
      { round: 'start', statementId: '2.1', score: 5 },
      { round: 'start', statementId: '2.2', score: 5 },
      { round: 'start', statementId: '2.3', score: 4 },
      { round: 'end', statementId: '1.1', score: 5 },
    ];
    const start = gateAverages(gates, statements, responses, 'start');
    expect(start[0].average).toBe(3.7);
    expect(start[1].average).toBe(4.7);
    expect(start[2].average).toBeNull();
    expect(gateAverages(gates, statements, responses, 'end')[0].average).toBe(5);
    expect(formatAverage(3.7)).toBe('3.7');
    expect(formatAverage(4)).toBe('4.0');
    expect(formatAverage(null)).toBe('–');
  });
  it('names the two highest and the two lowest gates, ordering equal scores by gate number', () => {
    // The sample scores of the questionnaire document.
    const sample = rankGates(scored([4.0, 4.7, 2.7, 3.7, 3.3, 4.3, 3.7]));
    expect(sample.strengths.map((g) => g.gate.number)).toEqual([2, 6]);
    expect(sample.development.map((g) => g.gate.number)).toEqual([3, 5]);

    const ties = rankGates(scored([4.3, 3.0, 4.3, 4.3, 3.0, 3.0, 3.7]));
    expect(ties.strengths.map((g) => g.gate.number)).toEqual([1, 3]);
    expect(ties.development.map((g) => g.gate.number)).toEqual([2, 5]);
  });
  it('never lists a gate as both a strength and a development focus', () => {
    const flat = rankGates(scored([3, 3, 3, 3, 3, 3, 3]));
    expect(flat.strengths.map((g) => g.gate.number)).toEqual([1, 2]);
    expect(flat.development.map((g) => g.gate.number)).toEqual([3, 4]);
  });
  it('reports the change between the rounds on the rounded scores', () => {
    expect(scoreChange(3.3, 3.7)).toBe(0.4);
    expect(scoreChange(4.7, 4.3)).toBe(-0.4);
    expect(scoreChange(null, 4)).toBeNull();
    expect(formatChange(0.4)).toBe('+0.4');
    expect(formatChange(-0.4)).toBe('−0.4');
    expect(formatChange(0)).toBe('0.0');
    expect(formatChange(null)).toBe('–');
  });
  it('mixes the statements in an order that is fixed for a participant and round', () => {
    const first = shuffleStatements(statements, 'user-a:start');
    expect(first).toHaveLength(21);
    expect(new Set(first.map((s) => s.id)).size).toBe(21);
    expect(shuffleStatements([...statements].reverse(), 'user-a:start').map((s) => s.id)).toEqual(first.map((s) => s.id));
    expect(first.map((s) => s.id)).not.toEqual(statements.map((s) => s.id));
    expect(shuffleStatements(statements, 'user-b:start').map((s) => s.id)).not.toEqual(first.map((s) => s.id));
    expect(shuffleStatements(statements, 'user-a:end').map((s) => s.id)).not.toEqual(first.map((s) => s.id));
  });
});
