import { ArrowLeft, Compass, FileDown, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { JourneyMap } from '../components/JourneyMap';
import { Page } from '../components/Shell';
import { ICON, LoadError, Loading, PageTitle, ProgressBar, Tag } from '../components/ui';
import { strings } from '../content/strings';
import {
  useGates, useJournalEntries, useJournalQuestions, useMapping, useNorthStar, useSessions, useSettings, useStatements,
} from '../data/hooks';
import type { JournalEntry, JournalQuestion, NorthStarVersion, Session } from '../data/types';
import { formatDate, formatDayMonth } from '../lib/dates';
import { completedCount, isEndRoundOpen, isQuestionnaireComplete, isStationOpen, nextSession } from '../lib/programme';
import { today as getToday } from '../lib/today';
import { sessionStage } from './Sessions';

export function latestNorthStar(versions: NorthStarVersion[], beforeSession = Infinity): NorthStarVersion | null {
  const written = versions.filter((v) => v.body.trim() !== '' && v.sessionNumber < beforeSession);
  return written.sort((a, b) => b.sessionNumber - a.sessionNumber)[0] ?? null;
}

export function isStationWritten(session: Session, questions: JournalQuestion[], entries: JournalEntry[], northStar: NorthStarVersion[]): boolean {
  const ids = new Set(questions.filter((q) => q.sessionNumber === session.number).map((q) => q.id));
  return (
    entries.some((e) => ids.has(e.questionId) && e.body.trim() !== '') ||
    northStar.some((v) => v.sessionNumber === session.number && v.body.trim() !== '')
  );
}

function MappingCards({ sessions, today }: { sessions: Session[]; today: string }) {
  const settings = useSettings();
  const statements = useStatements();
  const gates = useGates();
  const mapping = useMapping();
  if (!settings.data || !statements.data || !gates.data || !mapping.data) return null;

  const c = strings.mappingCard;
  const ready = settings.data.mappingPublished && isQuestionnaireComplete(statements.data, gates.data, settings.data.mappingOpenQuestion);
  const startDone = !!mapping.data.completedAt.start;
  const endDone = !!mapping.data.completedAt.end;
  const endOpen = isEndRoundOpen(sessions, today);

  return (
    <>
      {startDone || endDone ? (
        <Link className="card list-card" to="/journal/map">
          <span className="list-card__text">
            <span className="list-card__title">{c.mapTitle}</span>
            <span className="small muted">{startDone && endDone ? c.mapScopeBoth : c.mapScope}</span>
          </span>
          <Tag tone="done">{c.doneTag}</Tag>
        </Link>
      ) : ready && !endOpen ? (
        <Link className="card list-card" to="/journal/mapping/start">
          <span className="list-card__text">
            <span className="list-card__title">{c.startTitle}</span>
            <span className="small muted">{c.scope}</span>
          </span>
          <Tag tone="next">{c.openTag}</Tag>
        </Link>
      ) : !ready ? (
        <div className="card list-card">
          <span className="list-card__text">
            <span className="list-card__title">{c.startTitle}</span>
            <span className="small muted">{c.preparingText}</span>
          </span>
          <Tag tone="soon">{c.preparingTag}</Tag>
        </div>
      ) : null}
      {ready && endOpen && !endDone && (
        <Link className="card list-card" to="/journal/mapping/end">
          <span className="list-card__text">
            <span className="list-card__title">{c.endTitle}</span>
            <span className="small muted">{c.scope}</span>
          </span>
          <Tag tone="next">{c.openTag}</Tag>
        </Link>
      )}
    </>
  );
}

/** "המסע שלי": the journey map, progress, the personal north star, the mapping, and the stations with their reflections. */
export function Journal() {
  const sessions = useSessions();
  const questions = useJournalQuestions();
  const entries = useJournalEntries();
  const northStar = useNorthStar();
  const today = getToday();
  const j = strings.journal;
  const y = strings.journey;
  const star = northStar.data ? latestNorthStar(northStar.data) : null;
  const next = sessions.data ? nextSession(sessions.data, today) : null;
  const done = sessions.data ? completedCount(sessions.data, today) : 0;
  const failed = sessions.isError || questions.isError || entries.isError || northStar.isError;

  return (
    <Page>
      <div className="row row--between row--top row--wrap">
        <PageTitle title={y.title}>
          {sessions.data && <p className="muted">{y.status(done, next?.number ?? null)}</p>}
        </PageTitle>
        <Link className="btn btn--secondary" to="/journal/export">
          <FileDown {...ICON} />
          {j.export}
        </Link>
      </div>

      {failed && <LoadError onRetry={() => void Promise.all([sessions.refetch(), questions.refetch(), entries.refetch(), northStar.refetch()])} />}
      {sessions.isPending && <Loading />}

      {sessions.data && (
        <>
          <section className="card journey-card">
            <JourneyMap sessions={sessions.data} today={today} />
          </section>
          <ProgressBar label={y.progress} value={done} max={sessions.data.length} />

          <section className="card card--sky north-star">
            <Compass {...ICON} />
            <span className="stack gap-1">
              <span className="label">
                {j.northStar} · {j.privacy}
              </span>
              {star ? <span className="north-star__text">{j.quote(star.body)}</span> : <span className="small muted">{j.northStarEmpty}</span>}
            </span>
          </section>

          <section className="stack gap-3">
            <MappingCards sessions={sessions.data} today={today} />
          </section>

          <section className="stack gap-3">
            <h2 className="h2">{j.stations}</h2>
            {sessions.data.map((session) => {
              const open = isStationOpen(session, today);
              const written = open && isStationWritten(session, questions.data ?? [], entries.data ?? [], northStar.data ?? []);
              const stage = sessionStage(session, next?.number, today);
              return (
                <Link key={session.number} className="card list-card" to={open ? `/journal/station/${session.number}` : `/sessions/${session.number}`}>
                  <span className="list-card__text">
                    <span className="list-card__title">
                      {strings.common.session(session.number)} · {session.title ?? strings.sessions.titleTbd}
                    </span>
                    <span className="small muted">
                      {session.date ? <span className="ltr">{formatDate(session.date)}</span> : strings.sessions.dateTbd}
                      {open ? ` · ${written ? y.reflectionWritten : y.reflectionOpen}` : session.date ? ` · ${j.reflectionOpens(formatDayMonth(session.date))}` : ''}
                    </span>
                  </span>
                  <Tag tone={stage.tone}>{stage.label}</Tag>
                </Link>
              );
            })}
          </section>

          <Link className="card list-card" to="/project">
            <Target {...ICON} />
            <span className="list-card__text">
              <span className="list-card__title">{strings.nav.project}</span>
              <span className="small muted">{y.projectSoon}</span>
            </span>
            <ArrowLeft {...ICON} />
          </Link>
        </>
      )}
    </Page>
  );
}
