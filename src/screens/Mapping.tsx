import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Page } from '../components/Shell';
import { ICON, LoadError, Loading, PageTitle, SaveIndicator, type SaveStatus } from '../components/ui';
import { strings } from '../content/strings';
import { useMe } from '../auth/AuthProvider';
import {
  useCompleteMapping, useGates, useMapping, useSaveMappingFocusGates, useSaveMappingOpenAnswer, useSaveMappingResponse, useSessions, useSettings, useStatements,
} from '../data/hooks';
import type { Gate, MappingData, MappingStatement, Round, Settings } from '../data/types';
import { useAutosave } from '../lib/hooks';
import { pad2 } from '../lib/dates';
import { FOCUS_GATES, isEndRoundOpen, isQuestionnaireComplete, shuffleStatements } from '../lib/programme';
import { today as getToday } from '../lib/today';

const ADVANCE_AFTER_MS = 520;
const SCORES = [1, 2, 3, 4, 5];
/** Steps before and after the statements: the opening screen, then the two closing questions. */
const INTRO = -1;

function BackToJourney() {
  return (
    <Link className="link" to="/journal">
      <ArrowRight {...ICON} />
      {strings.journal.back}
    </Link>
  );
}

interface FlowProps {
  round: Round;
  /** The statements in the order this participant sees them. */
  statements: MappingStatement[];
  gates: Gate[];
  settings: Settings;
  mapping: MappingData;
}

function Intro({ round, settings, started, onStart }: { round: Round; settings: Settings; started: boolean; onStart: () => void }) {
  const m = strings.mapping;
  const intro = round === 'end' && settings.mappingIntroEnd.trim() !== '' ? settings.mappingIntroEnd : settings.mappingIntro;
  return (
    <>
      <div className="page-title">
        <span className="label">{round === 'end' ? m.roundEnd : m.roundStart}</span>
        <h1 className="h1">{settings.mappingTitle || strings.mappingCard.mapTitle}</h1>
        {settings.mappingSubtitle && <p className="muted">{settings.mappingSubtitle}</p>}
      </div>
      <section className="card stack gap-5">
        {intro.trim() !== '' && <p className="prose pre">{intro}</p>}
        <ol className="scale-key">
          {m.scale.map((label, i) => (
            <li key={label}>
              <span className="scale-key__num">{i + 1}</span>
              {label}
            </li>
          ))}
        </ol>
        <p className="small muted">
          {m.introScope} {m.introSaving}
        </p>
      </section>
      <button type="button" className="btn btn--primary" style={{ alignSelf: 'flex-start' }} onClick={onStart}>
        {started ? m.resume : m.start}
        <ArrowLeft {...ICON} />
      </button>
    </>
  );
}

function FocusQuestion({ settings, gates, chosen, onToggle }: { settings: Settings; gates: Gate[]; chosen: number[]; onToggle: (gate: number) => void }) {
  const m = strings.mapping;
  const full = chosen.length >= FOCUS_GATES;
  return (
    <fieldset className="card statement rise">
      <legend className="sr-only">{m.closingOf(1)}</legend>
      <span className="statement__text">{settings.mappingFocusQuestion}</span>
      <div className="row row--between small muted">
        <span>{m.focusHint}</span>
        <span role="status">{m.focusCount(chosen.length)}</span>
      </div>
      <div className="choices">
        {gates.map((g) => {
          const selected = chosen.includes(g.number);
          return (
            <button key={g.number} type="button" className="choice" aria-pressed={selected} disabled={full && !selected} onClick={() => onToggle(g.number)}>
              <span className="choice__mark">{selected && <Check {...ICON} />}</span>
              <span>
                <span className="num">{pad2(g.number)}</span> · {g.title}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function OpenQuestion({ round, settings, initial, onStatus, register }: {
  round: Round;
  settings: Settings;
  initial: string;
  onStatus: (status: SaveStatus) => void;
  /** Hands the screen a function that stores whatever is still unsaved in the field. */
  register: (flush: () => Promise<void>) => void;
}) {
  const saveOpen = useSaveMappingOpenAnswer();
  const field = useAutosave(initial, (body) => saveOpen.mutateAsync({ round, body }));
  const m = strings.mapping;

  useEffect(() => onStatus(field.status), [field.status, onStatus]);
  useEffect(() => register(field.flush), [field.flush, register]);

  return (
    <div className="card statement rise">
      <label htmlFor="open-answer" className="statement__text">
        {settings.mappingOpenQuestion}
      </label>
      <textarea
        id="open-answer"
        className="textarea"
        style={{ minHeight: 160 }}
        placeholder={m.openPlaceholder}
        value={field.value}
        onChange={(e) => field.onChange(e.target.value)}
        onBlur={() => void field.flush().catch(() => undefined)}
      />
    </div>
  );
}

function Flow({ round, statements, gates, settings, mapping }: FlowProps) {
  const navigate = useNavigate();
  const total = statements.length;
  const FOCUS = total;
  const OPEN = total + 1;
  const [answers, setAnswers] = useState<Record<string, number>>(() =>
    Object.fromEntries(mapping.responses.filter((r) => r.round === round).map((r) => [r.statementId, r.score])),
  );
  const [focus, setFocus] = useState<number[]>(() => mapping.focusGates[round] ?? []);
  const firstMissing = () => statements.findIndex((s) => answers[s.id] === undefined);
  const started = Object.keys(answers).length > 0 || focus.length > 0 || (mapping.openAnswers[round] ?? '').trim() !== '';
  // A participant who returns continues where they stopped; a first visit opens on the instructions.
  const [index, setIndex] = useState(() => {
    if (!started) return INTRO;
    const missing = firstMissing();
    return missing !== -1 ? missing : focus.length === FOCUS_GATES ? OPEN : FOCUS;
  });
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const save = useSaveMappingResponse();
  const saveFocus = useSaveMappingFocusGates();
  const complete = useCompleteMapping();
  const timer = useRef<number | undefined>(undefined);
  // Choices are stored one after the other, so the last one made is the one that remains.
  const focusQueue = useRef<Promise<void>>(Promise.resolve());
  const flushOpen = useRef<() => Promise<void>>(() => Promise.resolve());
  const registerOpen = useCallback((flush: () => Promise<void>) => void (flushOpen.current = flush), []);
  const m = strings.mapping;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const answered = statements.filter((s) => answers[s.id] !== undefined).length;
  const missing = total - answered;
  const focusDone = focus.length === FOCUS_GATES;
  const percent = Math.round(((answered + (focusDone ? 1 : 0)) / (total + 2)) * 100);
  const statement = index >= 0 && index < total ? statements[index] : null;
  const stepLabel = statement ? m.statementOf(index + 1, total) : index === FOCUS ? m.closingOf(1) : m.closingOf(2);

  async function pick(target: MappingStatement, score: number) {
    window.clearTimeout(timer.current);
    setAnswers((prev) => ({ ...prev, [target.id]: score }));
    setStatus('saving');
    const startedAt = Date.now();
    try {
      await save.mutateAsync({ round, statementId: target.id, score });
      setStatus('saved');
      // Choosing an answer advances automatically, once the answer is safely stored.
      timer.current = window.setTimeout(() => setIndex((i) => (statements[i]?.id === target.id ? i + 1 : i)), Math.max(0, ADVANCE_AFTER_MS - (Date.now() - startedAt)));
    } catch {
      setStatus('error');
    }
  }

  function toggleFocus(gate: number) {
    const next = focus.includes(gate) ? focus.filter((g) => g !== gate) : [...focus, gate].sort((a, b) => a - b);
    if (next.length > FOCUS_GATES) return;
    setFocus(next);
    setStatus('saving');
    const run = focusQueue.current.then(() => saveFocus.mutateAsync({ round, gates: next }));
    focusQueue.current = run.then(
      () => setStatus('saved'),
      () => setStatus('error'),
    );
  }

  async function finish() {
    setBusy(true);
    setFailed(false);
    try {
      await flushOpen.current();
      await focusQueue.current;
      await complete.mutateAsync(round);
      navigate('/journal/map', { replace: true });
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  if (index === INTRO) {
    return (
      <Page narrow footer={false}>
        <BackToJourney />
        <Intro round={round} settings={settings} started={started} onStart={() => setIndex(firstMissing() === -1 ? FOCUS : firstMissing())} />
      </Page>
    );
  }

  return (
    <Page narrow footer={false}>
      <div className="row row--between row--wrap">
        <BackToJourney />
        <SaveIndicator status={status} />
      </div>

      <div className="stack gap-2">
        <div className="row row--between small">
          <strong className="strong">{stepLabel}</strong>
          <span className="muted">{round === 'end' ? strings.map.end : strings.map.start}</span>
        </div>
        <div className="progress" role="progressbar" aria-label={stepLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          <span style={{ width: `${percent}%` }} />
        </div>
      </div>

      {statement && (
        <>
          <p className="muted">{m.prompt}</p>
          <fieldset key={statement.id} className="card statement rise">
            <legend className="sr-only">{m.legend(index + 1)}</legend>
            <span className="statement__text">{statement.body}</span>
            <div className="choices">
              {SCORES.map((v) => (
                <button key={v} type="button" className="choice" aria-pressed={answers[statement.id] === v} onClick={() => void pick(statement, v)}>
                  <span className="choice__mark">{v}</span>
                  <span>{m.scale[v - 1]}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="row row--between">
            <button type="button" className="link" onClick={() => setIndex(index - 1)}>
              <ArrowRight {...ICON} />
              {index > 0 ? m.previous : m.toIntro}
            </button>
            {answers[statement.id] !== undefined && (
              <button type="button" className="link" onClick={() => setIndex(index + 1)}>
                {index + 1 < total ? m.next : m.toClosing}
                <ArrowLeft {...ICON} />
              </button>
            )}
          </div>
        </>
      )}

      {index === FOCUS && (
        <>
          <FocusQuestion settings={settings} gates={gates} chosen={focus} onToggle={toggleFocus} />
          <div className="row row--between">
            <button type="button" className="link" onClick={() => setIndex(total - 1)}>
              <ArrowRight {...ICON} />
              {m.back}
            </button>
            {focusDone && (
              <button type="button" className="link" onClick={() => setIndex(OPEN)}>
                {m.toOpenQuestion}
                <ArrowLeft {...ICON} />
              </button>
            )}
          </div>
        </>
      )}

      {index === OPEN && (
        <>
          <OpenQuestion round={round} settings={settings} initial={mapping.openAnswers[round] ?? ''} onStatus={setStatus} register={registerOpen} />
          {missing > 0 && (
            <div className="note note--info stack gap-1">
              <span>{m.missing(missing)}</span>
              <button type="button" className="link" onClick={() => setIndex(firstMissing())}>
                {m.toFirstMissing}
              </button>
            </div>
          )}
          {!focusDone && (
            <div className="note note--info stack gap-1">
              <span>{m.missingFocus}</span>
              <button type="button" className="link" onClick={() => setIndex(FOCUS)}>
                {m.toFocus}
              </button>
            </div>
          )}
          {failed && (
            <p className="note note--error" role="alert">
              {strings.common.saveFailed}
            </p>
          )}
          <p className="small muted">{m.finishNote}</p>
          <div className="row row--between row--wrap">
            <button type="button" className="btn btn--primary" disabled={busy || missing > 0 || !focusDone} onClick={() => void finish()}>
              {busy ? m.finishing : m.finish}
              <ArrowLeft {...ICON} />
            </button>
            <button type="button" className="link" onClick={() => setIndex(FOCUS)}>
              <ArrowRight {...ICON} />
              {m.back}
            </button>
          </div>
        </>
      )}
    </Page>
  );
}

export function Mapping() {
  const params = useParams();
  const round: Round | null = params.round === 'start' || params.round === 'end' ? params.round : null;
  const sessions = useSessions();
  const settings = useSettings();
  const statements = useStatements();
  const gates = useGates();
  const mapping = useMapping();
  const me = useMe();
  const m = strings.mapping;
  const ordered = useMemo(
    () => (statements.data && round ? shuffleStatements(statements.data, `${me.userId}:${round}`) : []),
    [statements.data, me.userId, round],
  );
  // The completion check applies on arrival only, so that finishing does not bounce the redirect.
  const [arrivedComplete, setArrivedComplete] = useState<boolean | null>(null);
  useEffect(() => {
    if (round && mapping.data && arrivedComplete === null) setArrivedComplete(!!mapping.data.completedAt[round]);
  }, [round, mapping.data, arrivedComplete]);

  if (!round) return <Navigate to="/journal" replace />;
  const queries = [sessions, settings, statements, gates, mapping];
  const notice = (title: string, text: string) => (
    <Page narrow footer={false}>
      <BackToJourney />
      <PageTitle title={title} />
      <p className="muted">{text}</p>
    </Page>
  );

  if (queries.some((q) => q.isError)) {
    return (
      <Page narrow footer={false}>
        <BackToJourney />
        <LoadError onRetry={() => queries.forEach((q) => void q.refetch())} />
      </Page>
    );
  }
  if (!sessions.data || !settings.data || !statements.data || !gates.data || !mapping.data || arrivedComplete === null) {
    return (
      <Page narrow footer={false}>
        <Loading />
      </Page>
    );
  }
  if (arrivedComplete) return <Navigate to="/journal/map" replace />;
  if (!settings.data.mappingPublished || !isQuestionnaireComplete(statements.data, gates.data, settings.data)) {
    return notice(m.notReadyTitle, m.notReadyText);
  }
  if (round === 'end' && !isEndRoundOpen(sessions.data, getToday())) return notice(strings.mappingCard.endTitle, m.endNotOpenText);

  return <Flow round={round} statements={ordered} gates={gates.data} settings={settings.data} mapping={mapping.data} />;
}
