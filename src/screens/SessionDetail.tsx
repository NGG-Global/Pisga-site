import { ArrowRight } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useMe } from '../auth/AuthProvider';
import { AddToCalendar, ResourceCard, SessionFacts } from '../components/cards';
import { MappingTaskCard, ReflectionCard } from '../components/sessionTasks';
import { Page } from '../components/Shell';
import { ICON, LoadError, Loading, Tag } from '../components/ui';
import { strings } from '../content/strings';
import { useGates, useSessions } from '../data/hooks';
import { isParticipant } from '../data/types';
import { publishedMaterials } from '../lib/materials';
import { LAST_SESSION, nextSession } from '../lib/programme';
import { today as getToday } from '../lib/today';
import { sessionStage } from './Sessions';

export function SessionDetail() {
  const { number } = useParams();
  const me = useMe();
  const sessions = useSessions();
  const gates = useGates();
  const today = getToday();
  const s = strings.sessions;
  const session = sessions.data?.find((x) => x.number === Number(number));
  const gate = session?.gateNumber ? gates.data?.find((g) => g.number === session.gateNumber) : undefined;
  const next = sessions.data ? nextSession(sessions.data, today)?.number : undefined;

  return (
    <Page>
      <Link className="link" to="/sessions">
        <ArrowRight {...ICON} />
        {s.back}
      </Link>
      {sessions.isPending && <Loading />}
      {sessions.isError && <LoadError onRetry={() => void sessions.refetch()} />}
      {sessions.data && !session && <p className="muted">{s.notFound}</p>}
      {session && (
        <>
          <section className="card stack gap-4">
            <div className="row row--wrap">
              <Tag tone={sessionStage(session, next, today).tone}>{sessionStage(session, next, today).label}</Tag>
              <span className="label">
                {strings.common.session(session.number)}
                {session.gateNumber ? ` · ${strings.common.gate(session.gateNumber)}` : ''}
              </span>
            </div>
            <div className="stack gap-2">
              <h1 className="h1">{session.title ?? s.titleTbd}</h1>
              {gate && <span className="muted">{gate.title}</span>}
            </div>
            <SessionFacts session={session} today={today} />
            {session.description && <p className="prose pre">{session.description}</p>}
            {session.date && (
              <>
                <span className="brush-line" aria-hidden="true" />
                <div className="actions">
                  <AddToCalendar session={session} />
                </div>
              </>
            )}
          </section>

          {isParticipant(me.role) && sessions.data && (
            <section className="stack gap-5">
              <h2 className="h2">{s.tasks}</h2>
              <div className="grid">
                {session.number === 1 && <MappingTaskCard round="start" sessions={sessions.data} today={today} />}
                {session.number === LAST_SESSION && <MappingTaskCard round="end" sessions={sessions.data} today={today} />}
                <ReflectionCard session={session} today={today} />
              </div>
            </section>
          )}

          <section className="stack gap-5">
            <h2 className="h2">{s.materials}</h2>
            {publishedMaterials(session).length === 0 ? (
              <p className="muted">{s.noMaterials}</p>
            ) : (
              <div className="grid">
                {publishedMaterials(session).map((material) => (
                  <ResourceCard key={material.id} material={material} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </Page>
  );
}
