import type { Point } from '@robonen/stdlib';

export type { Point };

const TAU = Math.PI * 2;
const DEG_TO_RAD = TAU / 360;

export interface TransformBoxValue {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

export type TransformBoxHandlePosition =
  | 'top'
  | 'right'
  | 'bottom'
  | 'left'
  | 'top-left'
  | 'top-right'
  | 'bottom-right'
  | 'bottom-left';

export type TransformBoxPivot = 'center' | Point;

export interface HandleAxes {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
}

export function handleAxes(position: TransformBoxHandlePosition): HandleAxes {
  let x: -1 | 0 | 1 = 0;
  let y: -1 | 0 | 1 = 0;
  if (position.includes('left'))
    x = -1;
  else if (position.includes('right'))
    x = 1;
  if (position.includes('top'))
    y = -1;
  else if (position.includes('bottom'))
    y = 1;
  return { x, y };
}

export function handleLabel(position: TransformBoxHandlePosition): string {
  return `Resize ${position}`;
}

export function rotatePoint(point: Point, angleDeg: number, origin: Point = { x: 0, y: 0 }): Point {
  const rad = angleDeg * DEG_TO_RAD;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = point.x - origin.x;
  const dy = point.y - origin.y;
  return {
    x: origin.x + dx * cos - dy * sin,
    y: origin.y + dx * sin + dy * cos,
  };
}

export function rotateVector(vec: Point, angleDeg: number): Point {
  return rotatePoint(vec, angleDeg);
}

export function resolvePivot(box: TransformBoxValue, pivot: TransformBoxPivot): Point {
  if (pivot === 'center')
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  return { x: box.x + box.width * pivot.x, y: box.y + box.height * pivot.y };
}

export function boxCenter(box: TransformBoxValue): Point {
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

export function localToWorld(box: TransformBoxValue, local: Point): Point {
  return rotatePoint(local, box.rotation, boxCenter(box));
}

export function worldToLocal(box: TransformBoxValue, world: Point): Point {
  return rotatePoint(world, -box.rotation, boxCenter(box));
}

export interface ResizeEdgeOptions {
  minWidth?: number;
  minHeight?: number;
  aspectRatio?: number | null;
  symmetric?: boolean;
  pivot?: TransformBoxPivot;
  allowFlip?: boolean;
}

export function applyAspectRatio(
  width: number,
  height: number,
  ratio: number,
  axes: HandleAxes,
): { width: number; height: number } {
  if (!(ratio > 0) || !Number.isFinite(ratio))
    return { width, height };

  const horizontal = axes.x !== 0;
  const vertical = axes.y !== 0;

  if (horizontal && vertical) {
    const wFromH = Math.abs(height) * ratio;
    if (Math.abs(width) >= wFromH) {
      const h = (Math.abs(width) / ratio) * Math.sign(height || 1);
      return { width, height: h };
    }
    const w = (Math.abs(height) * ratio) * Math.sign(width || 1);
    return { width: w, height };
  }

  if (horizontal)
    return { width, height: (Math.abs(width) / ratio) * Math.sign(height || 1) };
  return { width: (Math.abs(height) * ratio) * Math.sign(width || 1), height };
}

export function constrainRect(
  box: TransformBoxValue,
  minWidth = 1,
  minHeight = 1,
): TransformBoxValue {
  let { x, y, width, height } = box;

  if (width < 0) {
    x += width;
    width = -width;
  }
  if (height < 0) {
    y += height;
    height = -height;
  }
  if (width < minWidth)
    width = minWidth;
  if (height < minHeight)
    height = minHeight;

  return { x, y, width, height, rotation: box.rotation };
}

export interface ResizeResult {
  box: TransformBoxValue;
  flippedX: boolean;
  flippedY: boolean;
}

function pivotFrac(pivot: TransformBoxPivot, axis: 'x' | 'y'): number {
  if (pivot === 'center')
    return 0.5;
  return axis === 'x' ? pivot.x : pivot.y;
}

export function resizeEdge(
  box: TransformBoxValue,
  handle: TransformBoxHandlePosition,
  deltaLocal: Point,
  options: ResizeEdgeOptions = {},
): ResizeResult {
  const {
    minWidth = 1,
    minHeight = 1,
    aspectRatio = null,
    symmetric = false,
    pivot = 'center',
    allowFlip = true,
  } = options;

  const axes = handleAxes(handle);
  const startCenter = boxCenter(box);
  const anchorLocal = symmetric
    ? resolvePivot(box, pivot)
    : {
        x: box.x + (axes.x === 0 ? box.width / 2 : axes.x < 0 ? box.width : 0),
        y: box.y + (axes.y === 0 ? box.height / 2 : axes.y < 0 ? box.height : 0),
      };
  const anchorWorld = rotatePoint(anchorLocal, box.rotation, startCenter);

  const scale = symmetric ? 2 : 1;
  let newWidth = box.width + axes.x * deltaLocal.x * scale;
  let newHeight = box.height + axes.y * deltaLocal.y * scale;

  if (aspectRatio !== null && aspectRatio !== undefined) {
    const applied = applyAspectRatio(newWidth, newHeight, aspectRatio, axes);
    newWidth = applied.width;
    newHeight = applied.height;
  }

  const flippedX = allowFlip && axes.x !== 0 && newWidth < 0;
  const flippedY = allowFlip && axes.y !== 0 && newHeight < 0;

  if (!allowFlip) {
    if (newWidth < minWidth)
      newWidth = minWidth;
    if (newHeight < minHeight)
      newHeight = minHeight;
  }
  else {
    if (Math.abs(newWidth) < minWidth)
      newWidth = minWidth * Math.sign(newWidth || 1);
    if (Math.abs(newHeight) < minHeight)
      newHeight = minHeight * Math.sign(newHeight || 1);
  }

  const anchorFracX = symmetric
    ? pivotFrac(pivot, 'x')
    : axes.x === 0 ? 0.5 : axes.x < 0 ? 1 : 0;
  const anchorFracY = symmetric
    ? pivotFrac(pivot, 'y')
    : axes.y === 0 ? 0.5 : axes.y < 0 ? 1 : 0;

  const provisional: TransformBoxValue = { x: 0, y: 0, width: newWidth, height: newHeight, rotation: box.rotation };
  const provCenter = boxCenter(provisional);
  const provAnchorLocal = { x: newWidth * anchorFracX, y: newHeight * anchorFracY };
  const provAnchorWorld = rotatePoint(provAnchorLocal, box.rotation, provCenter);

  const placed: TransformBoxValue = {
    x: anchorWorld.x - provAnchorWorld.x,
    y: anchorWorld.y - provAnchorWorld.y,
    width: newWidth,
    height: newHeight,
    rotation: box.rotation,
  };

  const box2 = constrainRect(placed, minWidth, minHeight);
  return { box: box2, flippedX, flippedY };
}

export function moveBox(box: TransformBoxValue, delta: Point): TransformBoxValue {
  return { ...box, x: box.x + delta.x, y: box.y + delta.y };
}

export function pointerAngle(point: Point, center: Point): number {
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  if (dx === 0 && dy === 0)
    return 0;
  const rad = Math.atan2(dx, -dy);
  let deg = rad * (360 / TAU);
  if (deg < 0)
    deg += 360;
  return deg;
}

export function shortestAngleDelta(from: number, to: number): number {
  let d = (to - from) % 360;
  if (d > 180)
    d -= 360;
  else if (d <= -180)
    d += 360;
  return d;
}

export function rotationFromPointer(
  point: Point,
  pivotWorld: Point,
  startPointerAngle: number,
  startRotation: number,
): number {
  const current = pointerAngle(point, pivotWorld);
  return startRotation + shortestAngleDelta(startPointerAngle, current);
}

export function normalizeRotation(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

export function snapRotation(deg: number, increment: number): number {
  if (!(increment > 0))
    return deg;
  return Math.round(deg / increment) * increment;
}

export function decomposeTransform(box: TransformBoxValue): {
  rect: { x: number; y: number; width: number; height: number };
  center: Point;
  rotation: number;
  corners: [Point, Point, Point, Point];
} {
  const norm = constrainRect(box, 0, 0);
  const center = { x: norm.x + norm.width / 2, y: norm.y + norm.height / 2 };
  const rotation = normalizeRotation(box.rotation);

  const tl = rotatePoint({ x: norm.x, y: norm.y }, box.rotation, center);
  const tr = rotatePoint({ x: norm.x + norm.width, y: norm.y }, box.rotation, center);
  const br = rotatePoint({ x: norm.x + norm.width, y: norm.y + norm.height }, box.rotation, center);
  const bl = rotatePoint({ x: norm.x, y: norm.y + norm.height }, box.rotation, center);

  return {
    rect: { x: norm.x, y: norm.y, width: norm.width, height: norm.height },
    center,
    rotation,
    corners: [tl, tr, br, bl],
  };
}
