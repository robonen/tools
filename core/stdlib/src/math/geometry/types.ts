/**
 * A point in 2D space.
 */
export interface Point {
  x: number;
  y: number;
}

/**
 * A polygon as the list of its vertices, in order. The last vertex connects
 * back to the first.
 */
export type Polygon = Point[];
