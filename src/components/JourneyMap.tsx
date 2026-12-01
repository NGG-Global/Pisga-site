import { strings } from '../content/strings';
import type { Session } from '../data/types';
import { labelPosition, RIDGE_AREA, RIDGE_OUTLINE, routeSegment, stationPoints, VIEW } from '../lib/journeyPath';
import { completedCount, isSessionCompleted, nextSession } from '../lib/programme';

/**
 * The journey map: a climb along the logo's ridge from the right end up to the summit on the
 * left. One station per session, driven by data. Completed stations are cyan with a check,
 * the next session is the navy station with a halo, and the last session is the summit flag.
 */
export function JourneyMap({ sessions, today }: { sessions: Session[]; today: string }) {
  const ordered = [...sessions].sort((a, b) => a.number - b.number);
  const count = ordered.length;
  if (count === 0) return null;
  const points = stationPoints(count);
  const done = completedCount(ordered, today);
  const next = nextSession(ordered, today);
  const currentIndex = next ? ordered.findIndex((s) => s.number === next.number) : -1;
  // The path is "completed" up to the next session's station, or to the summit when all is done.
  const reached = currentIndex === -1 ? count - 1 : currentIndex;
  const summit = points[count - 1];
  // With many stations only the next one is labelled; the list beside the map names them all.
  const labelAll = count <= 6;
  // The design's marker sizes suit about six stations; with more they are drawn a little smaller.
  const size = count > 8 ? { done: 9.5, current: 11, halo: 18, future: 7.5, summit: 11 } : { done: 11, current: 12, halo: 20, future: 9, summit: 12 };

  return (
    <svg className="journey-map" viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} role="img" aria-label={strings.home.journeyAria(done, count)}>
      <defs>
        <linearGradient id="journey-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color-ridge-fill)" />
          <stop offset="1" stopColor="var(--color-ridge-fill)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="journey-done" gradientUnits="userSpaceOnUse" x1={points[0].x} y1="0" x2={points[reached].x} y2="0">
          <stop offset="0" stopColor="var(--color-violet)" />
          <stop offset="0.5" stopColor="#0063AC" />
          <stop offset="1" stopColor="var(--color-cyan)" />
        </linearGradient>
      </defs>

      <path d={RIDGE_AREA} fill="url(#journey-fill)" />
      <path d={RIDGE_OUTLINE} fill="none" stroke="var(--color-cyan)" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
      {reached < count - 1 && (
        <path d={routeSegment(reached, count - 1, count)} fill="none" stroke="var(--color-path-rest)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="2 7" />
      )}
      {reached > 0 && <path d={routeSegment(0, reached, count)} fill="none" stroke="url(#journey-done)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />}

      {ordered.map((session, i) => {
        const { x, y } = points[i];
        const isSummit = i === count - 1;
        const isCurrent = i === currentIndex;
        const isDone = isSessionCompleted(session, today);
        return (
          <g key={session.number} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            {isCurrent && <circle r={size.halo} fill="var(--color-cyan)" fillOpacity="0.16" />}
            {isSummit ? (
              <>
                <circle r={size.summit} fill={isDone ? 'var(--color-violet)' : 'var(--color-white)'} stroke="var(--color-violet)" strokeWidth="2.5" />
                <path d="M-3.5 6.5V-6 M-3.5 -6H4.5L2.5 -3L4.5 0H-3.5" fill="none" stroke={isDone ? 'var(--color-white)' : 'var(--color-violet)'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </>
            ) : isCurrent ? (
              <>
                <circle r={size.current} fill="var(--color-navy)" />
                <circle r="4" fill="var(--color-white)" />
              </>
            ) : isDone ? (
              <>
                <circle r={size.done} fill="var(--color-cyan)" stroke="var(--color-white)" strokeWidth="1.5" />
                <path d="M-4.5 0.2L-1.4 3.3L4.8 -3.2" fill="none" stroke="var(--color-white)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </>
            ) : (
              <circle r={size.future} fill="var(--color-white)" stroke="var(--color-path-rest)" strokeWidth="2.5" />
            )}
          </g>
        );
      })}

      <g aria-hidden="true" textAnchor="middle">
        {ordered.map((session, i) => {
          const isSummit = i === count - 1;
          const isCurrent = i === currentIndex;
          if (isSummit || (!labelAll && !isCurrent)) return null;
          const label = labelPosition(i, points, isCurrent ? 26 : 22);
          return (
            <text key={session.number} x={label.x.toFixed(1)} y={label.y.toFixed(1)} className={isCurrent ? 'is-current' : undefined} direction="rtl">
              {`מפגש ${session.number}`}
            </text>
          );
        })}
        <text x={summit.x.toFixed(1)} y={(summit.y - 22).toFixed(1)} className={currentIndex === count - 1 ? 'is-current' : 'is-summit'} direction="rtl">
          {strings.home.summit}
        </text>
      </g>
    </svg>
  );
}
