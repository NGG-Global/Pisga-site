import { strings } from '../content/strings';
import { pad2 } from './dates';
import { formatAverage, formatChange, scoreChange, type GateAverage, type GateRanking } from './programme';

/**
 * Draws "מפת המנהיגות שלי" as a PNG the participant can keep: the radar, the strengths and
 * possible development focus, and the table of scores. With both rounds it shows the two
 * layers and the change per gate. The free-text answers are deliberately left out: the picture
 * is likely to be shared, and those answers are personal.
 *
 * Drawn directly on a canvas, so nothing is sent anywhere and no library is needed.
 */

export interface MapImageInput {
  name: string;
  /** One entry per completed round, for example { label: 'תחילת המסע', date: '3.12.2026' }. */
  rounds: Array<{ label: string; date: string }>;
  /** The round the map is about: the closing round when it exists, otherwise the opening one. */
  primary: GateAverage[];
  /** The opening round, only when both rounds were completed. */
  comparison?: GateAverage[];
  ranking: GateRanking;
}

const WIDTH = 1200;
const PAD = 72;
const SCALE = 2;
const MAX_SCORE = 5;
const RADIUS = 250;

function token(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

/** Breaks a label into lines of at most `max` characters, never inside a word. */
function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

const gateLabel = (row: GateAverage) => `${pad2(row.gate.number)} ${row.gate.title}`;

export async function renderMapImage(input: MapImageInput): Promise<Blob> {
  const m = strings.map;
  const both = !!input.comparison;
  const colour = {
    navy: token('--color-navy', '#09428F'),
    ink: token('--color-ink', '#0D2A57'),
    muted: token('--color-muted', '#56698A'),
    violet: token('--color-violet', '#6F579E'),
    cyan: token('--color-cyan', '#00B5E0'),
    sky: token('--color-sky', '#E6F6FC'),
    line: token('--color-line', '#DCE8F2'),
    axis: token('--color-path-rest', '#9DB3CF'),
    white: '#FFFFFF',
  };
  const family = getComputedStyle(document.body).fontFamily || 'Arial, sans-serif';
  const font = (size: number, weight = 400) => `${weight} ${size}px ${family}`;
  // The page's own font must be ready before it is drawn; otherwise the browser's default is used.
  try {
    await Promise.all([400, 600, 700].map((weight) => document.fonts.load(font(24, weight), 'אב 12')));
  } catch {
    // The fallback font is acceptable.
  }

  const axisLabels = input.primary.map((row) => wrap(gateLabel(row), 16));
  const labelLines = Math.max(1, ...axisLabels.map((lines) => lines.length));
  const labelBand = labelLines * 32 + 24;

  // Vertical layout, top to bottom.
  const headerHeight = 150;
  const radarTop = PAD + headerHeight;
  const radarHeight = 2 * RADIUS + 2 * labelBand;
  const legendHeight = both ? 56 : 0;
  const rankTop = radarTop + radarHeight + legendHeight + 24;
  const rankHeight = 56 + 2 * 46 + 24;
  const tableTop = rankTop + rankHeight + 32;
  const rowHeight = 50;
  const tableHeight = 56 + 44 + input.primary.length * rowHeight;
  const footerTop = tableTop + tableHeight + 40;
  const height = footerTop + 30 + PAD;

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * SCALE;
  canvas.height = height * SCALE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = colour.white;
  ctx.fillRect(0, 0, WIDTH, height);
  ctx.textBaseline = 'alphabetic';

  const right = WIDTH - PAD;
  const left = PAD;

  /** Hebrew text, drawn right to left. */
  function text(value: string, x: number, y: number, style: { size: number; weight?: number; fill?: string; align?: CanvasTextAlign }) {
    ctx!.direction = 'rtl';
    ctx!.font = font(style.size, style.weight ?? 400);
    ctx!.fillStyle = style.fill ?? colour.ink;
    ctx!.textAlign = style.align ?? 'right';
    ctx!.fillText(value, x, y);
  }
  /** Scores and dates, drawn left to right so that a sign stays in front of its number. */
  function numeral(value: string, x: number, y: number, style: { size: number; weight?: number; fill?: string; align?: CanvasTextAlign }) {
    ctx!.direction = 'ltr';
    ctx!.font = font(style.size, style.weight ?? 400);
    ctx!.fillStyle = style.fill ?? colour.ink;
    ctx!.textAlign = style.align ?? 'center';
    ctx!.fillText(value, x, y);
  }
  function rule(y: number, stroke = colour.line) {
    ctx!.strokeStyle = stroke;
    ctx!.lineWidth = 1.5;
    ctx!.setLineDash([]);
    ctx!.beginPath();
    ctx!.moveTo(left, y);
    ctx!.lineTo(right, y);
    ctx!.stroke();
  }

  // ---- header ----
  text(m.title, right, PAD + 50, { size: 54, weight: 700, fill: colour.navy });
  const details = [input.name, ...input.rounds.map((r) => `${r.label}: ${r.date}`)].filter(Boolean).join('  ·  ');
  text(details, right, PAD + 100, { size: 25, fill: colour.muted });
  const brush = ctx.createLinearGradient(right, 0, right - 220, 0);
  brush.addColorStop(0, colour.cyan);
  brush.addColorStop(1, colour.violet);
  ctx.fillStyle = brush;
  ctx.fillRect(right - 220, PAD + 122, 220, 6);

  // ---- radar ----
  const cx = WIDTH / 2;
  const cy = radarTop + labelBand + RADIUS;
  const count = input.primary.length;
  const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / count;
  const point = (i: number, score: number) => ({
    x: cx + Math.cos(angle(i)) * RADIUS * (score / MAX_SCORE),
    y: cy + Math.sin(angle(i)) * RADIUS * (score / MAX_SCORE),
  });
  function polygon(scores: number[]) {
    ctx!.beginPath();
    scores.forEach((score, i) => {
      const p = point(i, score);
      if (i === 0) ctx!.moveTo(p.x, p.y);
      else ctx!.lineTo(p.x, p.y);
    });
    ctx!.closePath();
  }

  ctx.lineWidth = 1.5;
  ctx.setLineDash([]);
  for (let level = 1; level <= MAX_SCORE; level++) {
    ctx.strokeStyle = colour.line;
    polygon(input.primary.map(() => level));
    ctx.stroke();
  }
  ctx.strokeStyle = colour.axis;
  for (let i = 0; i < count; i++) {
    const end = point(i, MAX_SCORE);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  }
  for (let level = 1; level <= MAX_SCORE; level++) {
    numeral(String(level), cx - 14, cy - (RADIUS * level) / MAX_SCORE + 7, { size: 18, fill: colour.muted });
  }

  function series(rows: GateAverage[], style: { stroke: string; fill: string; alpha: number; width: number; dash: number[]; dot: number; dotFill: string; dotStroke: string }) {
    const scores = rows.map((row) => row.average ?? 0);
    polygon(scores);
    ctx!.globalAlpha = style.alpha;
    ctx!.fillStyle = style.fill;
    ctx!.fill();
    ctx!.globalAlpha = 1;
    ctx!.strokeStyle = style.stroke;
    ctx!.lineWidth = style.width;
    ctx!.lineJoin = 'round';
    ctx!.setLineDash(style.dash);
    ctx!.stroke();
    ctx!.setLineDash([]);
    scores.forEach((score, i) => {
      const p = point(i, score);
      ctx!.beginPath();
      ctx!.arc(p.x, p.y, style.dot, 0, 2 * Math.PI);
      ctx!.fillStyle = style.dotFill;
      ctx!.fill();
      ctx!.strokeStyle = style.dotStroke;
      ctx!.lineWidth = 2.5;
      ctx!.stroke();
    });
  }
  if (input.comparison) {
    series(input.comparison, { stroke: colour.violet, fill: colour.violet, alpha: 0.06, width: 3.5, dash: [12, 8], dot: 6, dotFill: colour.white, dotStroke: colour.violet });
  }
  series(input.primary, { stroke: colour.navy, fill: colour.cyan, alpha: 0.18, width: 4.5, dash: [], dot: 8, dotFill: colour.navy, dotStroke: colour.white });

  axisLabels.forEach((lines, i) => {
    const cos = Math.cos(angle(i));
    const sin = Math.sin(angle(i));
    const x = cx + cos * (RADIUS + 22);
    const y = cy + sin * (RADIUS + 22);
    const align: CanvasTextAlign = Math.abs(cos) < 0.15 ? 'center' : cos > 0 ? 'left' : 'right';
    const lineHeight = 32;
    const first = sin < -0.5 ? y - (lines.length - 1) * lineHeight - 6 : sin > 0.5 ? y + lineHeight * 0.85 : y - ((lines.length - 1) * lineHeight) / 2 + 9;
    lines.forEach((line, n) => text(line, x, first + n * lineHeight, { size: 25, weight: 600, align }));
  });

  // ---- legend (both rounds) ----
  if (both) {
    const y = radarTop + radarHeight + 28;
    const items = [
      { label: m.end, stroke: colour.navy, dash: [] as number[], width: 4.5 },
      { label: m.start, stroke: colour.violet, dash: [12, 8], width: 3.5 },
    ];
    ctx.font = font(24, 600);
    ctx.direction = 'rtl';
    const widths = items.map((item) => ctx.measureText(item.label).width + 58);
    const gap = 48;
    let x = cx + (widths.reduce((sum, w) => sum + w, 0) + gap) / 2;
    items.forEach((item, i) => {
      ctx.strokeStyle = item.stroke;
      ctx.lineWidth = item.width;
      ctx.setLineDash(item.dash);
      ctx.beginPath();
      ctx.moveTo(x, y - 8);
      ctx.lineTo(x - 46, y - 8);
      ctx.stroke();
      ctx.setLineDash([]);
      text(item.label, x - 58, y, { size: 24, weight: 600 });
      x -= widths[i] + gap;
    });
  }

  // ---- strengths and development focus ----
  const columnGap = 40;
  const columnWidth = (right - left - columnGap) / 2;
  const columns = [
    { title: m.strengths, rows: input.ranking.strengths, x: right },
    { title: m.development, rows: input.ranking.development, x: right - columnWidth - columnGap },
  ];
  for (const column of columns) {
    ctx.fillStyle = colour.sky;
    ctx.beginPath();
    ctx.roundRect(column.x - columnWidth, rankTop, columnWidth, rankHeight, 16);
    ctx.fill();
    text(column.title, column.x - 28, rankTop + 46, { size: 27, weight: 700, fill: colour.navy });
    column.rows.forEach((row, i) => {
      const y = rankTop + 56 + 36 + i * 46;
      text(gateLabel(row), column.x - 28, y, { size: 23 });
      numeral(formatAverage(row.average), column.x - columnWidth + 28, y, { size: 24, weight: 700, fill: colour.navy, align: 'left' });
    });
  }

  // ---- scores ----
  text(both ? m.compare : m.scores, right, tableTop + 34, { size: 30, weight: 700, fill: colour.navy });
  const headY = tableTop + 56 + 28;
  const numericColumns = both
    ? [
        { title: m.colBefore, x: left + 370 },
        { title: m.colAfter, x: left + 220 },
        { title: m.colChange, x: left + 70 },
      ]
    : [{ title: m.colScore, x: left + 70 }];
  text(m.colGate, right, headY, { size: 21, weight: 600, fill: colour.muted });
  for (const column of numericColumns) text(column.title, column.x, headY, { size: 21, weight: 600, fill: colour.muted, align: 'center' });
  rule(headY + 14, colour.axis);
  input.primary.forEach((row, i) => {
    const y = headY + 14 + (i + 1) * rowHeight - 16;
    text(gateLabel(row), right, y, { size: 24 });
    if (input.comparison) {
      const before = input.comparison[i]?.average ?? null;
      numeral(formatAverage(before), numericColumns[0].x, y, { size: 24 });
      numeral(formatAverage(row.average), numericColumns[1].x, y, { size: 24 });
      numeral(formatChange(scoreChange(before, row.average)), numericColumns[2].x, y, { size: 24, weight: 700, fill: colour.navy });
    } else {
      numeral(formatAverage(row.average), numericColumns[0].x, y, { size: 24, weight: 700, fill: colour.navy });
    }
    if (i < input.primary.length - 1) rule(y + 16);
  });

  // ---- footnote ----
  text(m.disclaimer, right, footerTop + 22, { size: 21, fill: colour.muted });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The image could not be produced'))), 'image/png');
  });
}
