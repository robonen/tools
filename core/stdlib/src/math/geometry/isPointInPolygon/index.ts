import type { Point, Polygon } from '../types';

/**
 * @name isPointInPolygon
 * @category Math
 * @description Whether a point lies inside a polygon, by ray casting. Works for
 * convex and concave polygons; a point exactly on an edge may land on either side.
 *
 * @param {Point} point The point to test
 * @param {Polygon} polygon The polygon vertices, in order
 * @returns {boolean} `true` when the point is inside the polygon
 *
 * @example
 * isPointInPolygon({ x: 1, y: 1 }, [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }]); // true
 *
 * @since 0.0.13
 */
export function isPointInPolygon(point: Point, polygon: Polygon): boolean {
  const { x, y } = point;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i]!.x;
    const yi = polygon[i]!.y;
    const xj = polygon[j]!.x;
    const yj = polygon[j]!.y;

    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      inside = !inside;
  }

  return inside;
}
