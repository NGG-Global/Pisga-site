import { ArrowLeft, ArrowRight, Download, Sprout, Star } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMe } from '../auth/AuthProvider';
import { Page } from '../components/Shell';
import { ICON, LoadError, Loading, PageTitle } from '../components/ui';
import { strings } from '../content/strings';
import { useGates, useMapping, useSessions, useSettings, useStatements } from '../data/hooks';
import type { Gate, Round } from '../data/types';
import { formatDate, pad2, todayInIsrael } from '../lib/dates';
import { formatAverage, formatChange, gateAverages, isEndRoundOpen, rankGates, scoreChange, type GateAverage } from '../lib/programme';
import { downloadBlob } from '../lib/calendar';
import { today as getToday } from '../lib/today';

// The chart library is loaded only when a map is shown.
const Radar = lazy(() => import('../components/Radar').then((module) => ({ default: module.Radar })));

const gateName = (gate: Gate) => (
  <>
    <span className="num">{pad2(gate.number)}</span> {gate.title}
  </>
);

function RankCard({ icon, title, hint, rows }: { icon: React.ReactNode; title: string; hint: string; rows: GateAverage[] }) {
  return (
    <section className="card stack gap-4">
      <div className="card__head">
        {icon}
        <div className="stack">
          <h2 className="h3">{title}</h2>
          <span className="small muted">{hint}</span>
        </div>
      </div>
      <ul className="rank rows">
        {rows.map((row) => (
          <li key={row.gate.number}>
            <span>{gateName(row.gate)}</span>
            <strong className="ltr">{formatAverage(row.average)}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The result of the questionnaire: radar, strengths, development focus, scores, and the closing answers. */
export function LeadershipMap() {
  const gates = useGates();
  const statements = useStatements();
  const mapping = useMapping();
  const settings = useSettings();
  const sessions = useSessions();
  const me = useMe();
  const [imageState, setImageState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const m = strings.map;
  const queries = [gates, statements, mapping, settings, sessions];
  const ready = gates.data && statements.data && mapping.data && settings.data && sessions.data;

  const startDone = !!mapping.data?.completedAt.start;
  const endDone = !!mapping.data?.completedAt.end;
  const start = ready ? gateAverages(gates.data, statements.data, mapping.data.responses, 'start') : [];
  const end = ready ? gateAverages(gates.data, statements.data, mapping.data.responses, 'end') : [];
  const both = startDone && endDone;
  const primary = endDone ? end : start;
  const ranking = rankGates(primary);
  const rounds = ([['start', m.start], ['end', m.end]] as Array<[Round, string]>).filter(([round]) => mapping.data?.completedAt[round]);
  const filledOn = (round: Round) => {
    const at = mapping.data?.completedAt[round];
    return at ? formatDate(todayInIsrael(new Date(at))) : '';
  };

  async function downloadImage() {
    setImageState('busy');
    try {
      // Loaded on demand: most visits to the map never download it.
      const { renderMapImage } = await import('../lib/mapImage');
      const image = await renderMapImage({
        name: me.displayName,
        rounds: rounds.map(([round, label]) => ({ label, date: filledOn(round) })),
        primary,
        comparison: both ? start : undefined,
        ranking,
      });
      downloadBlob(image, 'pisga-leadership-map.png');
      setImageState('idle');
    } catch {
      setImageState('failed');
    }
  }

  return (
    <Page narrow footer={false}>
      <Link className="link" to="/journal">
        <ArrowRight {...ICON} />
        {strings.journal.back}
      </Link>
      <PageTitle title={m.title} rule>
        {ready && rounds.length > 0 && (
          <p className="muted">
            {rounds.map(([round, label], i) => (
              <span key={round}>
                {i > 0 && ' · '}
                {label}: <span className="ltr">{filledOn(round)}</span>
              </span>
            ))}
          </p>
        )}
      </PageTitle>
      {queries.some((q) => q.isError) && <LoadError onRetry={() => queries.forEach((q) => void q.refetch())} />}
      {!ready && !queries.some((q) => q.isError) && <Loading />}
      {ready && !startDone && !endDone && <p className="muted">{m.empty}</p>}
      {ready && (startDone || endDone) && (
        <>
          <section className="card stack gap-4">
            <Suspense fallback={<Loading />}>
              <Radar primary={primary} comparison={both ? start : undefined} />
            </Suspense>
            {both && (
              <div className="legend">
                <span>
                  <i className="legend__start" aria-hidden="true" />
                  {m.start}
                </span>
                <span>
                  <i className="legend__end" aria-hidden="true" />
                  {m.end}
                </span>
              </div>
            )}
            <div className="actions">
              <button type="button" className="btn btn--secondary" disabled={imageState === 'busy'} onClick={() => void downloadImage()}>
                <Download {...ICON} />
                {m.downloadImage}
              </button>
            </div>
            {imageState === 'failed' && (
              <span className="field__error" role="alert">
                {m.downloadImageFailed}
              </span>
            )}
          </section>

          <div className="grid">
            <RankCard icon={<Star {...ICON} />} title={m.strengths} hint={m.strengthsHint} rows={ranking.strengths} />
            <RankCard icon={<Sprout {...ICON} />} title={m.development} hint={m.developmentHint} rows={ranking.development} />
          </div>

          <section className="card stack gap-4">
            <h2 className="h3">{both ? m.compare : m.scores}</h2>
            <table className="score-table">
              <thead>
                <tr>
                  <th scope="col">{m.colGate}</th>
                  {both ? (
                    <>
                      <th scope="col">{m.colBefore}</th>
                      <th scope="col">{m.colAfter}</th>
                      <th scope="col">{m.colChange}</th>
                    </>
                  ) : (
                    <th scope="col">{m.colScore}</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {primary.map((row, i) => (
                  <tr key={row.gate.number}>
                    <th scope="row">{gateName(row.gate)}</th>
                    {both ? (
                      <>
                        <td className="ltr">{formatAverage(start[i].average)}</td>
                        <td className="ltr">{formatAverage(end[i].average)}</td>
                        <td className="ltr strong">{formatChange(scoreChange(start[i].average, end[i].average))}</td>
                      </>
                    ) : (
                      <td className="ltr strong">{formatAverage(row.average)}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="stack gap-3">
            <h2 className="h3">{m.closing}</h2>
            {rounds.map(([round, label]) => {
              const chosen = (mapping.data.focusGates[round] ?? []).map((n) => gates.data.find((g) => g.number === n)).filter((g): g is Gate => !!g);
              const answer = (mapping.data.openAnswers[round] ?? '').trim();
              return (
                <div key={round} className="card card--sky stack gap-4">
                  {both && <span className="label">{label}</span>}
                  {chosen.length > 0 && (
                    <div className="stack gap-2">
                      <span className="small muted">{settings.data.mappingFocusQuestion}</span>
                      <ul className="chips">
                        {chosen.map((g) => (
                          <li key={g.number}>{gateName(g)}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="stack gap-2">
                    <span className="small muted">{settings.data.mappingOpenQuestion}</span>
                    <p className={answer ? 'pre' : 'small muted'}>{answer || m.noAnswer}</p>
                  </div>
                </div>
              );
            })}
          </section>

          <p className="small muted">{m.disclaimer}</p>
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
