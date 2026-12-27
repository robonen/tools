import type { MaybeRefOrGetter, ShallowRef } from 'vue';
import type { ScrollAreaType, ScrollDirection } from './utils';
import { useId } from '@robonen/vue';
import { computed, readonly, shallowRef, toValue } from 'vue';
import { definePart, useElement } from '../../../core/parts';
import { useConfig } from '../../../utilities/config-provider';

export interface UseScrollAreaOptions {
  /**
   * Scrollbar visibility strategy:
   * - `'auto'`: visible whenever content overflows along that axis.
   * - `'always'`: always visible.
   * - `'scroll'`: visible while scrolling or interacting with the bar, hides after `scrollHideDelay`.
   * - `'hover'`: visible while pointer is inside the root, hides after `scrollHideDelay`.
   * - `'glimpse'`: briefly revealed on pointer enter, then behaves like `'scroll'`.
   * @default 'hover'
   */
  type?: MaybeRefOrGetter<ScrollAreaType | undefined>;
  /** Reading direction (`'ltr' | 'rtl'`). Inherits from `ConfigProvider` when omitted. */
  dir?: MaybeRefOrGetter<ScrollDirection | undefined>;
  /** Delay in ms before hiding scrollbars in `'hover'`, `'scroll'`, and `'glimpse'` modes. @default 600 */
  scrollHideDelay?: MaybeRefOrGetter<number | undefined>;
  /** Explicit id prefix for the viewport (`aria-controls` target of scrollbars). */
  id?: MaybeRefOrGetter<string | undefined>;
}

/**
 * Coordinates a headless scroll container with hidden native OS scrollbars,
 * one or two custom accessible scrollbars (`role="scrollbar"`), draggable
 * thumbs, and an optional corner junction.
 */
export function useScrollArea(options: UseScrollAreaOptions = {}) {
  const config = useConfig();
  const element = useElement<HTMLElement>();

  const defaultViewportId = useId(() => toValue(options.id), 'scroll-area-viewport');
  const customViewportId = shallowRef<string | undefined>(undefined);
  const viewportId = computed<string>(() => customViewportId.value ?? defaultViewportId.value);

  const type = computed<ScrollAreaType>(() => toValue(options.type) ?? 'hover');
  const dir = computed<ScrollDirection>(() => toValue(options.dir) ?? config.dir.value);
  const scrollHideDelay = computed<number>(() => toValue(options.scrollHideDelay) ?? 600);

  const viewportElement = shallowRef<HTMLElement | null>(null);
  const contentElement = shallowRef<HTMLElement | null>(null);
  const scrollbarXElement = shallowRef<HTMLElement | null>(null);
  const scrollbarYElement = shallowRef<HTMLElement | null>(null);
  const scrollbarXEnabled = shallowRef(false);
  const scrollbarYEnabled = shallowRef(false);
  const cornerWidth = shallowRef(0);
  const cornerHeight = shallowRef(0);

  function setViewportElement(el: HTMLElement | null): void {
    viewportElement.value = el;
  }

  function setContentElement(el: HTMLElement | null): void {
    contentElement.value = el;
  }

  function setViewportId(id: string | undefined): void {
    customViewportId.value = id;
  }

  function setScrollbarXEnabled(enabled: boolean): void {
    scrollbarXEnabled.value = enabled;
  }

  function setScrollbarYEnabled(enabled: boolean): void {
    scrollbarYEnabled.value = enabled;
  }

  function setScrollbarXElement(el: HTMLElement | null): void {
    scrollbarXElement.value = el;
  }

  function setScrollbarYElement(el: HTMLElement | null): void {
    scrollbarYElement.value = el;
  }

  function setCornerSize(width: number, height: number): void {
    cornerWidth.value = width;
    cornerHeight.value = height;
  }

  function scrollTop(): void {
    viewportElement.value?.scrollTo({ top: 0 });
  }

  function scrollTopLeft(): void {
    viewportElement.value?.scrollTo({ top: 0, left: 0 });
  }

  function scrollTo(scrollOptions: ScrollToOptions): void {
    viewportElement.value?.scrollTo(scrollOptions);
  }

  const root = definePart(() => ({
    dir: dir.value,
    'data-primitives-scroll-area': '',
    style: {
      position: 'relative' as const,
      '--scroll-area-corner-width': `${cornerWidth.value}px`,
      '--scroll-area-corner-height': `${cornerHeight.value}px`,
    },
  }), element.setRef);

  return {
    type,
    dir,
    scrollHideDelay,
    viewportId,
    element: element.el,
    viewport: viewportElement as Readonly<ShallowRef<HTMLElement | null>>,
    content: contentElement as Readonly<ShallowRef<HTMLElement | null>>,
    scrollbarX: scrollbarXElement as Readonly<ShallowRef<HTMLElement | null>>,
    scrollbarY: scrollbarYElement as Readonly<ShallowRef<HTMLElement | null>>,
    scrollbarXEnabled: readonly(scrollbarXEnabled),
    scrollbarYEnabled: readonly(scrollbarYEnabled),
    cornerWidth: readonly(cornerWidth),
    cornerHeight: readonly(cornerHeight),
    scrollTop,
    scrollTopLeft,
    scrollTo,
    setViewportElement,
    setContentElement,
    setViewportId,
    setScrollbarXEnabled,
    setScrollbarYEnabled,
    setScrollbarXElement,
    setScrollbarYElement,
    setCornerSize,
    parts: {
      root,
    },
  };
}

export type UseScrollAreaReturn = ReturnType<typeof useScrollArea>;
