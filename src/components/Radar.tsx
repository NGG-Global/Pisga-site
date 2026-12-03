import { useEffect, useRef, useState } from 'react';
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar as RadarSeries, RadarChart } from 'recharts';
import { strings } from '../content/strings';
import { pad2 } from '../lib/dates';
import type { GateAverage } from '../lib/programme';

/**
 * Radar over the seven gates on the 1 to 5 scale, drawn with Recharts.
 * `primary` is the round the map is about. `comparison`, when given, is the opening round and
 * is drawn as a dashed outline behind it, so the two differ by line style and not by colour alone.
 */

const MAX_WIDTH = 560;
const LINE_HEIGHT = 1.25;

/** Breaks "01 זהות מנהיגותית לעתיד" into lines of at most `max` characters, never inside a word. */
function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setWidth(Math.min(MAX_WIDTH, Math.floor(element.clientWidth)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Radar({ primary, comparison }: { primary: GateAverage[]; comparison?: GateAverage[] }) {
  const { ref, width } = useWidth();
  const compact = width < 440;
  const fontSize = compact ? 12 : 14;
  const lineHeight = fontSize * LINE_HEIGHT;
  const maxChars = compact ? 10 : 18;
  const labels = primary.map((v) => wrap(`${pad2(v.gate.number)} ${v.gate.title}`, maxChars));
  const maxLines = Math.max(1, ...labels.map((l) => l.length));
  // Room for the labels beside and above the chart; the rest of the width is the chart itself.
  const side = maxChars * fontSize * 0.52 + 10;
  const radius = Math.max(60, Math.min(160, (width - 2 * side) / 2));
  const band = maxLines * lineHeight + 14;
  const height = Math.round(2 * radius + 2 * band);
  const centre = { x: width / 2, y: height / 2 };

  const data = primary.map((v, i) => ({
    gate: v.gate.number,
    primary: v.average ?? 0,
    comparison: comparison?.[i]?.average ?? 0,
  }));
  const animate = !reducedMotion();

  return (
    <div ref={ref} className="radar" role="img" aria-label={strings.map.radarAria}>
      {width > 0 && (
        <RadarChart width={width} height={height} data={data} cx={centre.x} cy={centre.y} outerRadius={radius} margin={{ top: 0, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
          <PolarGrid gridType="polygon" stroke="var(--color-line)" />
          <PolarAngleAxis
            dataKey="gate"
            tickLine={false}
            axisLine={{ stroke: 'var(--color-path-rest)' }}
            tick={({ x, y, index }) => {
              const lines = labels[index] ?? [];
              const px = Number(x);
              const py = Number(y);
              // The text runs right to left, so "start" is its right edge: a label right of the
              // chart is anchored at its left edge ("end"), and the other way round.
              const anchor = Math.abs(px - centre.x) < 8 ? 'middle' : px > centre.x ? 'end' : 'start';
              const above = py < centre.y - radius * 0.5;
              const below = py > centre.y + radius * 0.5;
              const first = above ? py - (lines.length - 1) * lineHeight - 4 : below ? py + lineHeight * 0.8 : py - ((lines.length - 1) * lineHeight) / 2 + fontSize * 0.35;
              const dx = anchor === 'middle' ? 0 : px > centre.x ? 6 : -6;
              return (
                <text x={px + dx} y={first} textAnchor={anchor} fontSize={fontSize} style={{ direction: 'rtl' }}>
                  {lines.map((line, i) => (
                    <tspan key={i} x={px + dx} dy={i === 0 ? 0 : lineHeight}>
                      {line}
                    </tspan>
                  ))}
                </text>
              );
            }}
          />
          <PolarRadiusAxis angle={90} domain={[0, 5]} ticks={[1, 2, 3, 4, 5]} axisLine={false} tick={{ fontSize: 11, fill: 'var(--color-muted)', fontWeight: 400, dx: -9, dy: 3 }} />
          {comparison && (
            <RadarSeries
              dataKey="comparison"
              stroke="var(--color-violet)"
              strokeWidth={2}
              strokeDasharray="6 4"
              fill="var(--color-violet)"
              fillOpacity={0.06}
              dot={{ r: 3, fill: 'var(--color-white)', stroke: 'var(--color-violet)', strokeWidth: 1.5 }}
              isAnimationActive={animate}
            />
          )}
          <RadarSeries
            dataKey="primary"
            stroke="var(--color-navy)"
            strokeWidth={2.5}
            fill="var(--color-cyan)"
            fillOpacity={0.18}
            dot={{ r: 4, fill: 'var(--color-navy)', stroke: 'var(--color-white)', strokeWidth: 1.5 }}
            isAnimationActive={animate}
          />
        </RadarChart>
      )}
    </div>
  );
}
