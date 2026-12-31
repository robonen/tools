export interface RectBox {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

/** Shallow 4-coordinate comparison for DOMRect / positioned overlay boxes. */
export function sameBox(a: RectBox | null | undefined, b: RectBox | null | undefined): boolean {
  if (a === b)
    return true;
  if (!a || !b)
    return false;
  return a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height;
}
