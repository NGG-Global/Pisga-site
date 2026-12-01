import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Radar } from '../components/Radar';
import { Page } from '../components/Shell';
import { ICON, LoadError, Loading, PageTitle } from '../components/ui';
import { strings } from '../content/strings';
import { useGates, useMapping, useSessions, useSettings, useStatements } from '../data/hooks';
import { pad2 } from '../lib/dates';
import { formatAverage, gateAverages, isEndRoundOpen } from '../lib/programme';
import { today as getToday } from '../lib/today';

export function LeadershipMap() {
  const gates = useGates();
  const statements = useStatements();
  const mapping = useMapping();
  const settings = useSettings();
  const sessions = useSessions();
  const m = strings.map;
  const queries = [gates, statements, mapping, settings, sessions];
  const ready = gates.data && statements.data && mapping.data && settings.data && sessions.data;

  const startDone = !!mapping.data?.completedAt.start;
  const endDone = !!mapping.data?.completedAt.end;
  const start = ready ? gateAverages(gates.data, statements.data, mapping.data.responses, 'start') : [];
  const end = ready ? gateAverages(gates.data, statements.data, mapping.data.responses, 'end') : [];
  const both = startDone && endDone;
  const primary = endDone ? end : start;
  const openAnswers = ready
    ? ([['start', m.start], ['end', m.end]] as const).filter(([round]) => mapping.data.completedAt[round] && (mapping.data.openAnswers[round] ?? '').trim() !== '')
    : [];

  return (
    <Page narrow footer={false}>
      <Link className="link" to="/journal">
        <ArrowRight {...ICON} />
        {strings.journal.back}
      </Link>
      <PageTitle title={m.title} rule />
      {queries.some((q) => q.isError) && <LoadError onRetry={() => queries.forEach((q) => void q.refetch())} />}
      {!ready && !queries.some((q) => q.isError) && <Loading />}
      {ready && !startDone && !endDone && <p className="muted">{m.empty}</p>}
      {ready && (startDone || endDone) && (
        <>
          <section className="card stack gap-4">
            <Radar primary={primary} comparison={both ? start : undefined} />
            {both && (
              <div className="legend">
                <span>
                  <i className="dashed" aria-hidden="true" />
                  {m.start}
                </span>
                <span>
                  <i aria-hidden="true" />
                  {m.end}
                </span>
              </div>
            )}
          </section>
          <section className="card averages rows">
            {both && (
              <div className="label">
                <span />
                <span>
                  {m.start} · {m.end}
                </span>
              </div>
            )}
            {primary.map((row, i) => (
              <div key={row.gate.number}>
                <span>
                  <span className="num">{pad2(row.gate.number)}</span> · {row.gate.title}
                </span>
                <strong className="ltr">{both ? `${formatAverage(start[i].average)} · ${formatAverage(end[i].average)}` : formatAverage(row.average)}</strong>
              </div>
            ))}
          </section>
          {openAnswers.map(([round, label]) => (
            <section key={round} className="card card--sky stack gap-2">
              <span className="label">{both ? `${m.openAnswer} · ${label}` : m.openAnswer}</span>
              <span className="small muted">{settings.data.mappingOpenQuestion}</span>
              <p className="pre">{mapping.data.openAnswers[round]}</p>
            </section>
          ))}
        </>
      )}
      <div className="actions">
        {ready && !endDone && startDone && isEndRoundOpen(sessions.data, getToday()) && settings.data.mappingPublished ? (
          <>
            <Link className="btn btn--primary" to="/journal/mapping/end">
              {m.endCta}
              <ArrowLeft {...ICON} />
            </Link>
            <Link className="btn btn--secondary" to="/journal">
              {m.backCta}
            </Link>
          </>
        ) : (
          <Link className="btn btn--primary" to="/journal">
            {m.backCta}
          </Link>
        )}
      </div>
    </Page>
  );
}
