import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SessionFacts } from '../components/cards';
import { Page } from '../components/Shell';
import { ICON, LoadError, Loading, PageTitle, Tag, type TagTone } from '../components/ui';
import { strings } from '../content/strings';
import { useSessions } from '../data/hooks';
import type { Session } from '../data/types';
import { pad2 } from '../lib/dates';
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
                <strong className="session-card__title">{session.title ?? s.titleTbd}</strong>
                <SessionFacts session={session} />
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
