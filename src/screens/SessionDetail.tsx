import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useMe } from '../auth/AuthProvider';
import { AddToCalendar, ResourceCard, SessionFacts } from '../components/cards';
import { Page } from '../components/Shell';
import { ICON, LoadError, Loading, Tag } from '../components/ui';
import { strings } from '../content/strings';
import { useGates, useSessions } from '../data/hooks';
import { isParticipant } from '../data/types';
import { formatDayMonth } from '../lib/dates';
import { isStationOpen, nextSession } from '../lib/programme';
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
  const open = session ? isStationOpen(session, today) : false;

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
            {isParticipant(me.role) && !open && (
              <span className="small muted">
                {s.reflection} · {session.date ? strings.common.opensOn(formatDayMonth(session.date)) : strings.common.tbd}
              </span>
            )}
            <span className="brush-line" aria-hidden="true" />
            <div className="actions">
              {isParticipant(me.role) && open && (
                <Link className="btn btn--primary" to={`/journal/station/${session.number}`}>
                  {s.toReflection}
                  <ArrowLeft {...ICON} />
                </Link>
              )}
              <AddToCalendar session={session} />
            </div>
          </section>

          <section className="stack gap-5">
            <h2 className="h2">{s.materials}</h2>
            {session.materials.length === 0 ? (
              <p className="muted">{s.noMaterials}</p>
            ) : (
              <div className="grid">
                {session.materials.map((material) => (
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
