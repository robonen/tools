import type { Point } from '@robonen/stdlib';

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type CropHandlePosition =
  | 'top-left'
  | 'top'
  | 'top-right'
  | 'right'
  | 'bottom-right'
  | 'bottom'
  | 'bottom-left'
  | 'left';

export interface CropBounds {
  width: number;
  height: number;
}

export const CROP_HANDLE_POSITIONS: readonly CropHandlePosition[] = [
  'top-left',
  'top',
  'top-right',
  'right',
  'bottom-right',
  'bottom',
  'bottom-left',
  'left',
] as const;

function movesTop(h: CropHandlePosition): boolean {
  return h === 'top-left' || h === 'top' || h === 'top-right';
}
function movesBottom(h: CropHandlePosition): boolean {
  return h === 'bottom-left' || h === 'bottom' || h === 'bottom-right';
}
function movesLeft(h: CropHandlePosition): boolean {
  return h === 'top-left' || h === 'left' || h === 'bottom-left';
}
function movesRight(h: CropHandlePosition): boolean {
  return h === 'top-right' || h === 'right' || h === 'bottom-right';
}

function clamp(n: number, lo: number, hi: number): number {
  return n < lo ? lo : n > hi ? hi : n;
}

export function minBox(
  minWidth: number,
  minHeight: number,
  aspectRatio: number | null,
): { width: number; height: number } {
  const mw = Math.max(0, minWidth);
  const mh = Math.max(0, minHeight);
  if (aspectRatio === null || !(aspectRatio > 0) || !Number.isFinite(aspectRatio))
    return { width: mw, height: mh };
  const widthFromHeight = aspectRatio * mh;
  const width = Math.max(mw, widthFromHeight);
  const height = width / aspectRatio;
  return { width, height };
}

export function fitRectToRatio(
  rect: CropRect,
  aspectRatio: number,
  bounds: CropBounds,
  minWidth: number,
  minHeight: number,
): CropRect {
  if (!(aspectRatio > 0) || !Number.isFinite(aspectRatio))
    return rect;
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;
  const area = Math.max(rect.width * rect.height, 1e-9);
  let height = Math.sqrt(area / aspectRatio);
  let width = aspectRatio * height;
  const min = minBox(minWidth, minHeight, aspectRatio);
  if (width < min.width) {
    width = min.width;
    height = min.height;
  }
  const maxW = bounds.width;
  const maxH = bounds.height;
  if (width > maxW) {
    width = maxW;
    height = width / aspectRatio;
  }
  if (height > maxH) {
    height = maxH;
    width = height * aspectRatio;
  }
  const x = clamp(cx - width / 2, 0, Math.max(0, bounds.width - width));
  const y = clamp(cy - height / 2, 0, Math.max(0, bounds.height - height));
  return { x, y, width, height };
}

export function moveRect(
  rect: CropRect,
  dx: number,
  dy: number,
  bounds: CropBounds,
  constrain: boolean,
): CropRect {
  let x = rect.x + dx;
  let y = rect.y + dy;
  if (constrain) {
    x = clamp(x, 0, Math.max(0, bounds.width - rect.width));
    y = clamp(y, 0, Math.max(0, bounds.height - rect.height));
  }
  return { x, y, width: rect.width, height: rect.height };
}

export function resizeRect(
  rect: CropRect,
  handle: CropHandlePosition,
  px: number,
  py: number,
  options: {
    aspectRatio: number | null;
    minWidth: number;
    minHeight: number;
    bounds: CropBounds;
    constrain: boolean;
  },
): CropRect {
  const { aspectRatio, minWidth, minHeight, bounds, constrain } = options;
  const ratio = aspectRatio !== null && aspectRatio > 0 && Number.isFinite(aspectRatio)
    ? aspectRatio
    : null;
  const min = minBox(minWidth, minHeight, ratio);

  const left = rect.x;
  const right = rect.x + rect.width;
  const top = rect.y;
  const bottom = rect.y + rect.height;

  const ml = movesLeft(handle);
  const mr = movesRight(handle);
  const mt = movesTop(handle);
  const mb = movesBottom(handle);

  let newLeft = left;
  let newRight = right;
  let newTop = top;
  let newBottom = bottom;

  if (ml)
    newLeft = constrain ? clamp(px, 0, right - min.width) : Math.min(px, right - min.width);
  if (mr)
    newRight = constrain ? clamp(px, left + min.width, bounds.width) : Math.max(px, left + min.width);
  if (mt)
    newTop = constrain ? clamp(py, 0, bottom - min.height) : Math.min(py, bottom - min.height);
  if (mb)
    newBottom = constrain ? clamp(py, top + min.height, bounds.height) : Math.max(py, top + min.height);

  let width = newRight - newLeft;
  let height = newBottom - newTop;

  if (ratio !== null) {
    const isCorner = (ml || mr) && (mt || mb);
    if (isCorner) {
      const hFromW = width / ratio;
      if (hFromW >= height)
        height = hFromW;
      else
        width = height * ratio;
    }
    else if (ml || mr) {
      height = width / ratio;
    }
    else {
      width = height * ratio;
    }

    if (width < min.width) {
      width = min.width;
      height = min.height;
    }

    if (constrain) {
      const anchorX = ml ? right : left;
      const anchorY = mt ? bottom : top;
      const availW = ml ? anchorX : bounds.width - anchorX;
      const availH = mt ? anchorY : bounds.height - anchorY;
      if (width > availW) {
        width = availW;
        height = width / ratio;
      }
      if (height > availH) {
        height = availH;
        width = height * ratio;
      }
      if (width < min.width) {
        width = min.width;
        height = min.height;
      }
    }

    if (ml) {
      newLeft = right - width;
    }
    else if (mr) {
      newRight = left + width;
    }
    else {
      const cx = (left + right) / 2;
      newLeft = cx - width / 2;
      newRight = cx + width / 2;
    }

    if (mt) {
      newTop = bottom - height;
    }
    else if (mb) {
      newBottom = top + height;
    }
    else {
      const cy = (top + bottom) / 2;
      newTop = cy - height / 2;
      newBottom = cy + height / 2;
    }
  }

  let outX = newLeft;
  let outY = newTop;
  let outW = newRight - newLeft;
  let outH = newBottom - newTop;

  if (constrain) {
    if (outW > bounds.width)
      outW = bounds.width;
    if (outH > bounds.height)
      outH = bounds.height;
    outX = clamp(outX, 0, Math.max(0, bounds.width - outW));
    outY = clamp(outY, 0, Math.max(0, bounds.height - outH));
  }

  return { x: outX, y: outY, width: outW, height: outH };
}

export function createRect(
  origin: Point,
  point: Point,
  options: {
    aspectRatio: number | null;
    minWidth: number;
    minHeight: number;
    bounds: CropBounds;
    constrain: boolean;
  },
): CropRect {
  const dirX = point.x >= origin.x ? 'right' : 'left';
  const dirY = point.y >= origin.y ? 'bottom' : 'top';
  const handle = `${dirY === 'bottom' ? 'bottom' : 'top'}-${dirX === 'right' ? 'right' : 'left'}` as CropHandlePosition;
  const seed: CropRect = { x: origin.x, y: origin.y, width: 0, height: 0 };
  return resizeRect(seed, handle, point.x, point.y, options);
}

export function normalizeRect(
  rect: CropRect,
  options: {
    aspectRatio: number | null;
    minWidth: number;
    minHeight: number;
    bounds: CropBounds;
    constrain: boolean;
  },
): CropRect {
  const { aspectRatio, minWidth, minHeight, bounds, constrain } = options;
  const ratio = aspectRatio !== null && aspectRatio > 0 && Number.isFinite(aspectRatio)
    ? aspectRatio
    : null;
  let width = Math.max(0, rect.width);
  let height = Math.max(0, rect.height);
  let x = rect.x;
  let y = rect.y;

  if (ratio !== null)
    return fitRectToRatio({ x, y, width, height }, ratio, bounds, minWidth, minHeight);

  const min = minBox(minWidth, minHeight, ratio);
  if (width < min.width)
    width = min.width;
  if (height < min.height)
    height = min.height;

  if (constrain) {
    if (width > bounds.width)
      width = bounds.width;
    if (height > bounds.height)
      height = bounds.height;
    x = clamp(x, 0, Math.max(0, bounds.width - width));
    y = clamp(y, 0, Math.max(0, bounds.height - height));
  }
  return { x, y, width, height };
}

export function resolveAspectRatio(
  aspectRatio: number | null,
  units: 'normalized' | 'pixels',
  mediaWidth: number,
  mediaHeight: number,
): number | null {
  if (aspectRatio === null || !(aspectRatio > 0) || !Number.isFinite(aspectRatio))
    return null;
  if (units === 'pixels')
    return aspectRatio;
  if (mediaWidth <= 0 || mediaHeight <= 0)
    return aspectRatio;
  return aspectRatio * (mediaHeight / mediaWidth);
}
