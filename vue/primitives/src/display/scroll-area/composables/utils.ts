import { clamp, scaleLinear } from '@robonen/stdlib';

export type ScrollDirection = 'ltr' | 'rtl';

export type ScrollAreaType = 'auto' | 'always' | 'scroll' | 'hover' | 'glimpse';

export type ScrollAreaOrientation = 'horizontal' | 'vertical';

export interface ScrollAreaSizes {
  content: number;
  viewport: number;
  scrollbar: {
    size: number;
    paddingStart: number;
    paddingEnd: number;
  };
}

export { clamp };

export function toInt(value?: string | null): number {
  return value ? Number.parseInt(value, 10) || 0 : 0;
}

export function getThumbRatio(viewport: number, content: number): number {
  if (!content || viewport >= content)
    return 1;
  const r = viewport / content;
  return Number.isFinite(r) ? r : 0;
}

export function getThumbSize(sizes: ScrollAreaSizes): number {
  const ratio = getThumbRatio(sizes.viewport, sizes.content);
  const trackPadding = sizes.scrollbar.paddingStart + sizes.scrollbar.paddingEnd;
  const trackSize = sizes.scrollbar.size - trackPadding;
  const thumb = trackSize * ratio;
  return Math.max(thumb, 18);
}

export function getThumbOffsetFromScroll(
  scrollPos: number,
  sizes: ScrollAreaSizes,
  dir: ScrollDirection = 'ltr',
): number {
  const thumbSize = getThumbSize(sizes);
  const trackPadding = sizes.scrollbar.paddingStart + sizes.scrollbar.paddingEnd;
  const trackSize = sizes.scrollbar.size - trackPadding;
  const maxScroll = Math.max(0, sizes.content - sizes.viewport);
  const maxThumbPos = Math.max(0, trackSize - thumbSize);
  const clamped = dir === 'ltr' ? clamp(scrollPos, 0, maxScroll) : clamp(scrollPos, -maxScroll, 0);
  return scaleLinear(dir === 'ltr' ? clamped : clamped + maxScroll, 0, maxScroll, 0, maxThumbPos);
}

export function getScrollPositionFromPointer(
  pointerPos: number,
  pointerOffset: number,
  sizes: ScrollAreaSizes,
  dir: ScrollDirection = 'ltr',
): number {
  const thumbSize = getThumbSize(sizes);
  const offset = pointerOffset || thumbSize / 2;
  const remainder = thumbSize - offset;
  const minPointer = sizes.scrollbar.paddingStart + offset;
  const maxPointer = sizes.scrollbar.size - sizes.scrollbar.paddingEnd - remainder;
  const maxScroll = Math.max(0, sizes.content - sizes.viewport);
  return dir === 'ltr'
    ? scaleLinear(pointerPos, minPointer, maxPointer, 0, maxScroll)
    : scaleLinear(pointerPos, minPointer, maxPointer, -maxScroll, 0);
}

export function isScrollingWithinScrollbarBounds(scrollPos: number, maxScrollPos: number): boolean {
  return scrollPos > 0 && scrollPos < maxScrollPos;
}

export function addUnlinkedScrollListener(node: HTMLElement, handler: () => void): () => void {
  let prevLeft = node.scrollLeft;
  let prevTop = node.scrollTop;
  let raf = 0;
  const loop = () => {
    const left = node.scrollLeft;
    const top = node.scrollTop;
    if (prevLeft !== left || prevTop !== top)
      handler();
    prevLeft = left;
    prevTop = top;
    raf = globalThis.requestAnimationFrame(loop);
  };
  raf = globalThis.requestAnimationFrame(loop);
  return () => globalThis.cancelAnimationFrame(raf);
}
