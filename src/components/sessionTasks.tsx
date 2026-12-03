import { ArrowLeft, ClipboardList, Lock, NotebookPen } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { strings } from '../content/strings';
import { useGates, useJournalEntries, useJournalQuestions, useMapping, useNorthStar, useSettings, useStatements } from '../data/hooks';
import type { Round, Session } from '../data/types';
import { formatDayMonth } from '../lib/dates';
import { isEndRoundOpen, isQuestionnaireComplete, isStationOpen, LAST_SESSION } from '../lib/programme';
import { isStationWritten } from '../screens/Journal';
import { ICON, Tag, type TagTone } from './ui';

/** What a participant does around a session: one card per task, locked, open or done. */
function TaskCard({ icon, title, tag, tone, text, action }: {
  icon: ReactNode;
  title: string;
  tag: string;
  tone: TagTone;
  text: ReactNode;
  action?: { to: string; label: string; primary: boolean };
}) {
  return (
    <section className="card task">
      <div className="row row--between row--top">
        <div className="card__head">
          {icon}
          <h2 className="h3">{title}</h2>
        </div>
        <Tag tone={tone}>{tag}</Tag>
      </div>
      <p className="small muted">{text}</p>
      {action && (
        <Link className={`btn ${action.primary ? 'btn--primary' : 'btn--secondary'} push-down`} to={action.to}>
          {action.label}
          <ArrowLeft {...ICON} />
        </Link>
      )}
    </section>
  );
}

/** The reflection on a session. Locked, with the opening date, until the session's date arrives. */
export function ReflectionCard({ session, today }: { session: Session; today: string }) {
  const questions = useJournalQuestions();
  const entries = useJournalEntries();
  const northStar = useNorthStar();
  const s = strings.sessions;
  const open = isStationOpen(session, today);

  if (!open) {
    return (
      <TaskCard
        icon={<Lock {...ICON} />}
        title={s.reflection}
        tag={s.reflectionLocked}
        tone="soon"
        text={s.reflectionOpens(session.date ? formatDayMonth(session.date) : null)}
      />
    );
  }
  if (!questions.data || !entries.data || !northStar.data) return null;
  const to = `/journal/station/${session.number}`;
  if (!questions.data.some((q) => q.sessionNumber === session.number)) {
    return <TaskCard icon={<NotebookPen {...ICON} />} title={s.reflection} tag={strings.mappingCard.preparingTag} tone="soon" text={strings.station.noQuestions} />;
  }
  return isStationWritten(session, questions.data, entries.data, northStar.data) ? (
    <TaskCard icon={<NotebookPen {...ICON} />} title={s.reflection} tag={s.reflectionWritten} tone="done" text={s.reflectionWrittenText} action={{ to, label: s.toReflectionEdit, primary: false }} />
  ) : (
    <TaskCard icon={<NotebookPen {...ICON} />} title={s.reflection} tag={s.reflectionOpen} tone="next" text={s.reflectionOpenText} action={{ to, label: s.toReflection, primary: true }} />
  );
}

/** The questionnaire: its first round belongs to session 1, its second to the last session. */
export function MappingTaskCard({ round, sessions, today }: { round: Round; sessions: Session[]; today: string }) {
  const settings = useSettings();
  const statements = useStatements();
  const gates = useGates();
  const mapping = useMapping();
  if (!settings.data || !statements.data || !gates.data || !mapping.data) return null;

  const c = strings.mappingCard;
  const title = round === 'end' ? c.endTitle : c.startTitle;
  const icon = <ClipboardList {...ICON} />;
  const ready = settings.data.mappingPublished && isQuestionnaireComplete(statements.data, gates.data, settings.data);
  const endOpen = isEndRoundOpen(sessions, today);

  if (mapping.data.completedAt[round]) {
    return <TaskCard icon={icon} title={title} tag={c.doneTag} tone="done" text={round === 'end' ? c.endDoneText : c.startDoneText} action={{ to: '/journal/map', label: c.doneCta, primary: false }} />;
  }
  // Once the second round is open, the first is no longer offered.
  if (round === 'start' && endOpen) return null;
  if (round === 'end' && !endOpen) {
    const last = sessions.find((s) => s.number === LAST_SESSION);
    return (
      <TaskCard
        icon={<Lock {...ICON} />}
        title={title}
        tag={c.lockedTag}
        tone="soon"
        text={
          <>
            {c.endOpens(last?.date ? formatDayMonth(last.date) : null)} {c.endScope}
          </>
        }
      />
    );
  }
  if (!ready) return <TaskCard icon={icon} title={title} tag={c.preparingTag} tone="soon" text={c.preparingText} />;

  const answered = mapping.data.responses.filter((r) => r.round === round).length;
  return (
    <TaskCard
      icon={icon}
      title={title}
      tag={c.openTag}
      tone="next"
      text={answered > 0 ? c.answered(answered, statements.data.length) : round === 'end' ? `${c.scope}. ${c.endScope}` : `${c.scope}.`}
      action={{ to: `/journal/mapping/${round}`, label: answered > 0 ? c.continueCta : c.todoCta, primary: true }}
    />
  );
}
