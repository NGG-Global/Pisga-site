import { describe, expect, it } from 'vitest';
import { labelPosition, routeSegment, stationPoints, VIEW } from '../journeyPath';

describe('journey map geometry', () => {
  it('places the first station at the right foot and the last on the summit', () => {
    for (const count of [6, 12]) {
      const points = stationPoints(count);
      expect(points).toHaveLength(count);
      expect(points[0].x).toBeCloseTo(321, 0);
      expect(points[count - 1].x).toBeCloseTo(123, 0);
      expect(points[count - 1].y).toBeCloseTo(50, 0);
      // The summit is the highest station (smallest y), and the climb runs right to left overall.
      expect(Math.min(...points.map((pt) => pt.y))).toBeCloseTo(points[count - 1].y, 5);
      expect(points[0].x).toBeGreaterThan(points[count - 1].x);
    }
  });
  it('spreads twelve stations far enough apart to be told from each other', () => {
    const points = stationPoints(12);
    for (let i = 1; i < points.length; i++) {
      expect(Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)).toBeGreaterThan(22);
    }
  });
  it('draws the completed part only when there is one', () => {
    expect(routeSegment(0, 0, 12)).toBe('');
    expect(routeSegment(0, 3, 12).startsWith('M321.0 190.0')).toBe(true);
    expect(routeSegment(3, 11, 12).endsWith('123.0 50.0')).toBe(true);
  });
  it('keeps labels inside the drawing', () => {
    const points = stationPoints(12);
    points.forEach((_, i) => {
      const label = labelPosition(i, points);
      expect(label.x).toBeGreaterThan(0);
      expect(label.x).toBeLessThan(VIEW.width);
      expect(label.y).toBeGreaterThan(0);
      expect(label.y).toBeLessThan(VIEW.height);
    });
  });
});
