/**
 * Geometry of the journey map: a path that follows the centre line of the logo's ridge and
 * climbs from its right end up to the left, higher summit. Stations are spread evenly along
 * the path, the first at the foot and the last on the summit.
 */
export interface Point {
  x: number;
  y: number;
}

type Cubic = [Point, Point, Point, Point];

export const VIEW = { width: 350, height: 236 };

const p = (x: number, y: number): Point => ({ x, y });

/** The climb, from the right end (first station) to the summit (last station). */
const ROUTE: Cubic[] = [
  [p(321, 190), p(303, 173), p(283, 105), p(258, 103)],
  [p(258, 103), p(236, 101), p(224, 155), p(193, 160)],
  [p(193, 160), p(165, 165), p(150, 55), p(123, 50)],
];

/** The ridge continues past the summit and falls away to the left. Outline only. */
const BEYOND: Cubic[] = [[p(123, 50), p(100, 46), p(95, 168), p(45, 173)]];
const TAIL_END = p(27, 171);

function at([a, b, c, d]: Cubic, t: number): Point {
  const u = 1 - t;
  const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return {
    x: w[0] * a.x + w[1] * b.x + w[2] * c.x + w[3] * d.x,
    y: w[0] * a.y + w[1] * b.y + w[2] * c.y + w[3] * d.y,
  };
}

const SAMPLES_PER_CURVE = 64;

function sample(curves: Cubic[]): Point[] {
  const points: Point[] = [curves[0][0]];
  for (const curve of curves) {
    for (let i = 1; i <= SAMPLES_PER_CURVE; i++) points.push(at(curve, i / SAMPLES_PER_CURVE));
  }
  return points;
}

const routePoints = sample(ROUTE);
const routeLengths = routePoints.reduce<number[]>((acc, point, i) => {
  if (i === 0) return [0];
  const prev = routePoints[i - 1];
  acc.push(acc[i - 1] + Math.hypot(point.x - prev.x, point.y - prev.y));
  return acc;
}, []);
const ROUTE_LENGTH = routeLengths[routeLengths.length - 1];

function pointAtLength(length: number): Point {
  const target = Math.min(Math.max(length, 0), ROUTE_LENGTH);
  let i = routeLengths.findIndex((l) => l >= target);
  if (i <= 0) i = 1;
  const span = routeLengths[i] - routeLengths[i - 1] || 1;
  const t = (target - routeLengths[i - 1]) / span;
  const a = routePoints[i - 1];
  const b = routePoints[i];
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

const lengthOfStation = (index: number, count: number) => (count <= 1 ? ROUTE_LENGTH : (index / (count - 1)) * ROUTE_LENGTH);

/** Positions of `count` stations: the first at the foot, the last on the summit. */
export function stationPoints(count: number): Point[] {
  return Array.from({ length: count }, (_, i) => pointAtLength(lengthOfStation(i, count)));
}

const fmt = (n: number) => n.toFixed(1);
const toPath = (points: Point[]) => points.map((pt, i) => `${i === 0 ? 'M' : 'L'}${fmt(pt.x)} ${fmt(pt.y)}`).join(' ');

/** The part of the climb between two stations (zero-based, inclusive), as an SVG path. */
export function routeSegment(fromStation: number, toStation: number, count: number): string {
  const from = lengthOfStation(fromStation, count);
  const to = lengthOfStation(toStation, count);
  if (to <= from) return '';
  const inner = routePoints.filter((_, i) => routeLengths[i] > from && routeLengths[i] < to);
  return toPath([pointAtLength(from), ...inner, pointAtLength(to)]);
}

const cubicPath = (curves: Cubic[]) =>
  curves.map(([, b, c, d]) => `C${fmt(b.x)} ${fmt(b.y)} ${fmt(c.x)} ${fmt(c.y)} ${fmt(d.x)} ${fmt(d.y)}`).join(' ');

/** The whole ridge outline, from the right end, over the summit, to the left end. */
export const RIDGE_OUTLINE = `M${fmt(ROUTE[0][0].x)} ${fmt(ROUTE[0][0].y)} ${cubicPath(ROUTE)} ${cubicPath(BEYOND)} L${fmt(TAIL_END.x)} ${fmt(TAIL_END.y)}`;

/** The same outline closed along the bottom, for the soft fill under the ridge. */
export const RIDGE_AREA = `${RIDGE_OUTLINE} L${fmt(TAIL_END.x)} ${VIEW.height} L${fmt(ROUTE[0][0].x)} ${VIEW.height} Z`;

/**
 * Where to put a station's label so that it stays clear of the other stations: the candidate
 * (below, above, left, right) that is farthest from every other marker.
 */
export function labelPosition(index: number, points: Point[], halfWidth = 24): Point & { anchor: 'middle' } {
  const { x, y } = points[index];
  const candidates: Point[] = [p(x, y + 31), p(x, y - 22), p(x - 20 - halfWidth, y + 4), p(x + 20 + halfWidth, y + 4)];
  const inside = (c: Point) => c.x - halfWidth >= 2 && c.x + halfWidth <= VIEW.width - 2 && c.y >= 12 && c.y <= VIEW.height - 4;
  const clearance = (c: Point) =>
    Math.min(...points.filter((_, i) => i !== index).map((o) => Math.hypot((o.x - c.x) / 1.6, o.y - c.y)));
  const usable = candidates.filter(inside);
  const best = (usable.length ? usable : candidates).reduce((a, b) => (clearance(b) > clearance(a) + 0.5 ? b : a));
  return { ...best, anchor: 'middle' };
}
