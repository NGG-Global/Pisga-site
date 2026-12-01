import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Page } from '../components/Shell';
import { ICON, LoadError, Loading, PageTitle, Tag, type TagTone } from '../components/ui';
import { strings } from '../content/strings';
import { useSessions } from '../data/hooks';
import type { Session } from '../data/types';
import { formatDate, pad2 } from '../lib/dates';
import { isSessionCompleted, nextSession } from '../lib/programme';
import { today as getToday } from '../lib/today';

/** Where a session stands in the journey: completed, the next one, or still ahead. */
export function sessionStage(session: Session, nextNumber: number | undefined, today: string): { tone: TagTone; label: string } {
  if (isSessionCompleted(session, today)) return { tone: 'done', label: strings.journey.tagDone };
  if (session.number === nextNumber) return { tone: 'next', label: strings.journey.tagNext };
  return { tone: 'soon', label: strings.journey.tagSoon };
}

export function Sessions() {
  const sessions = useSessions();
  const today = getToday();
  const next = sessions.data ? nextSession(sessions.data, today)?.number : undefined;
  const s = strings.sessions;

  return (
    <Page>
      <PageTitle title={s.title}>
        <p className="muted">{s.subtitle}</p>
      </PageTitle>
      {sessions.isPending && <Loading />}
      {sessions.isError && <LoadError onRetry={() => void sessions.refetch()} />}
      {sessions.data && (
        <div className="grid">
          {sessions.data.map((session) => {
            const stage = sessionStage(session, next, today);
            return (
              <Link key={session.number} className="card session-card" to={`/sessions/${session.number}`}>
                <span className="row row--between">
                  <Tag tone={stage.tone}>{stage.label}</Tag>
                  <span className="label">{strings.common.session(session.number)}</span>
                </span>
                <strong className="h3">{session.title ?? s.titleTbd}</strong>
                <span className="small muted">
                  {session.date ? <span className="ltr">{formatDate(session.date)}</span> : s.dateTbd}
                  {' · '}
                  {!session.location && session.speakers.length === 0
                    ? s.locationAndSpeakersTbd
                    : `${session.location ?? s.locationTbd} · ${s.speakers(session.speakers.length ? session.speakers.map((sp) => sp.name).join(', ') : strings.common.tbd)}`}
                </span>
                <span className="link push-down" style={{ minHeight: 0 }} aria-hidden="true">
                  {strings.home.sessionDetails}
                  <ArrowLeft {...ICON} />
                </span>
                <span className="sr-only">{pad2(session.number)}</span>
              </Link>
            );
          })}
        </div>
      )}
    </Page>
  );
}
