import type { ChangeDetails } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { DialogChangeReason } from '../../dialog/composables/useDialog';
import type { DrawerDirection } from '../engine/types';
import { isClient } from '@robonen/platform/multi';
import { useControllable, useEventListener, useStyleTag } from '@robonen/vue';
import { computed, toValue, watch } from 'vue';
import { useDialog } from '../../dialog/composables/useDialog';
import { CLOSE_THRESHOLD, SCROLL_LOCK_TIMEOUT, TRANSITIONS } from '../engine/constants';
import { DRAWER_STYLES, DRAWER_STYLE_ID, registerDrawerCssProperties } from '../engine/style';
import { useDrawerEngine } from '../engine/useDrawerEngine';

/** What changed the open state: the dialog's reasons, a swipe, or a tap on the handle. */
export type DrawerChangeReason = DialogChangeReason | 'swipe' | 'handle';

export type DrawerSnapPoint = number | string;

export interface UseDrawerOptions {
  /** The controlled open state; a writable ref is written back. `undefined` leaves it uncontrolled. */
  open?: MaybeRefOrGetter<boolean | undefined>;
  /** The initial open state while uncontrolled (it starts open without the enter animation). @default false */
  defaultOpen?: boolean;
  /** A modal drawer traps focus, hides and locks the page, and has an overlay. @default true */
  modal?: MaybeRefOrGetter<boolean | undefined>;
  /** Whether a swipe, a click outside, Escape or a tap on the handle closes it. @default true */
  dismissible?: MaybeRefOrGetter<boolean | undefined>;
  /** The edge it is anchored to and slides in from. @default 'bottom' */
  direction?: MaybeRefOrGetter<DrawerDirection | undefined>;
  /**
   * Snap points from least to most visible: fractions (0–1) of the screen,
   * pixel numbers (> 1), or `'Npx'` / `'Nrem'` strings, e.g. `[0.2, '148px', 0.8]`.
   */
  snapPoints?: MaybeRefOrGetter<DrawerSnapPoint[] | undefined>;
  /** The controlled active snap point; a writable ref is written back. */
  activeSnapPoint?: MaybeRefOrGetter<DrawerSnapPoint | null | undefined>;
  /** The snap point from which the overlay fades. @default the last one */
  fadeFromIndex?: MaybeRefOrGetter<number | undefined>;
  /** Settle on the snap point next to the active one instead of the nearest. @default false */
  snapToSequentialPoints?: MaybeRefOrGetter<boolean | undefined>;
  /** The fraction (0–1) of the drawer to swipe away before it closes. @default 0.25 */
  closeThreshold?: MaybeRefOrGetter<number | undefined>;
  /** How long (ms) dragging stays off after scrolling inside the drawer. @default 100 */
  scrollLockTimeout?: MaybeRefOrGetter<number | undefined>;
  /** Scale the page (the `data-drawer-wrapper` element) back while open. */
  shouldScaleBackground?: MaybeRefOrGetter<boolean | undefined>;
  /** Make the body background black during the scale effect. @default true */
  setBackgroundColorOnScale?: MaybeRefOrGetter<boolean | undefined>;
  /** Keep the drawer in place when the on-screen keyboard opens. */
  fixed?: MaybeRefOrGetter<boolean | undefined>;
  /** Skip all styles on `<body>`. @default false */
  noBodyStyles?: MaybeRefOrGetter<boolean | undefined>;
  /** Drag only by the handle. @default false */
  handleOnly?: MaybeRefOrGetter<boolean | undefined>;
  /** Don't restore the scroll position after a navigation closes it. @default false */
  preventScrollRestoration?: MaybeRefOrGetter<boolean | undefined>;
  /** The base of the ids of the content, title and description. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** The drawer this one opens from: it recedes as this one opens and is dragged. */
  parent?: UseDrawerReturn;
  onBeforeChange?: (open: boolean, details: ChangeDetails<DrawerChangeReason>) => void;
  onChange?: (open: boolean, details: ChangeDetails<DrawerChangeReason>) => void;
  /** The active snap point changed (by a drag, the handle, or the reset on close). */
  onActiveSnapPointChange?: (value: DrawerSnapPoint) => void;
  /** During a drag, with the fraction (0–1) dragged. */
  onDrag?: (fraction: number) => void;
  /** The pointer was released, with whether it stays open. */
  onRelease?: (open: boolean) => void;
  /** It starts closing, whatever closed it. */
  onClose?: () => void;
  /** The open or close animation ended, with the open state. */
  onAnimationEnd?: (open: boolean) => void;
}

/**
 * A panel that slides in from an edge and can be swiped away (a bottom sheet
 * on phones, a side panel), with snap points. A `useDialog` (modal by default)
 * plus the drag engine: the content (`useDrawerContent`) follows the pointer,
 * settles on a snap point or closes past the threshold, and the overlay
 * (`useDrawerOverlay`) fades with it; the handle (`useDrawerHandle`) cycles
 * snap points on a tap. Injects the drawer stylesheet (enter/exit keyframes)
 * once per page.
 *
 * @example
 * const drawer = useDrawer({ snapPoints: [0.4, 1] });
 * const { rendered, parts: { content } } = useDrawerContent({ drawer });
 */
export function useDrawer(options: UseDrawerOptions = {}) {
  const { parent } = options;

  useStyleTag(DRAWER_STYLES, { id: DRAWER_STYLE_ID });

  if (isClient)
    registerDrawerCssProperties();

  const dialog = useDialog<DrawerChangeReason>({
    open: options.open,
    defaultOpen: options.defaultOpen,
    modal: options.modal,
    id: options.id,
    kind: 'drawer',
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const snapPoints = computed(() => {
    const points = toValue(options.snapPoints);
    return points && points.length > 0 ? points : undefined;
  });

  const snapModel = useControllable<DrawerSnapPoint | null>({
    value: options.activeSnapPoint,
    defaultValue: snapPoints.value?.[0] ?? null,
    onChange: (value) => {
      if (value !== null)
        options.onActiveSnapPointChange?.(value);
    },
  });

  const activeSnapPoint = computed<DrawerSnapPoint | null | undefined>({
    get: () => snapModel.value.value,
    set: value => snapModel.set(value ?? null),
  });

  const engine = useDrawerEngine({
    open: dialog.open,
    close: reason => dialog.setOpen(false, { reason, source: 'user' }),
    snapPoints,
    activeSnapPoint,
    dismissible: computed(() => toValue(options.dismissible) !== false),
    nested: computed(() => parent !== undefined),
    modal: dialog.modal,
    direction: computed(() => toValue(options.direction) ?? 'bottom'),
    fadeFromIndex: computed(() => toValue(options.fadeFromIndex) ?? (snapPoints.value && snapPoints.value.length - 1)),
    snapToSequentialPoints: computed(() => toValue(options.snapToSequentialPoints) === true),
    closeThreshold: computed(() => toValue(options.closeThreshold) ?? CLOSE_THRESHOLD),
    scrollLockTimeout: computed(() => toValue(options.scrollLockTimeout) ?? SCROLL_LOCK_TIMEOUT),
    shouldScaleBackground: computed(() => toValue(options.shouldScaleBackground)),
    setBackgroundColorOnScale: computed(() => toValue(options.setBackgroundColorOnScale) !== false),
    noBodyStyles: computed(() => toValue(options.noBodyStyles) === true),
    handleOnly: computed(() => toValue(options.handleOnly) === true),
    preventScrollRestoration: computed(() => toValue(options.preventScrollRestoration) === true),
    emitDrag: (fraction) => {
      parent?.onNestedDrag(fraction);
      options.onDrag?.(fraction);
    },
    emitRelease: (open) => {
      parent?.onNestedRelease(open);
      options.onRelease?.(open);
    },
    emitClose: () => {
      parent?.onNestedOpenChange(false);
      options.onClose?.();
    },
  });

  if (parent) {
    watch(dialog.open, (open) => {
      if (open)
        parent.onNestedOpenChange(true);
    });
  }

  // The open or close settles on the drawer's own slide keyframes (or, with
  // snap points, its transform transition); a timeout covers reduced motion and
  // animation-less pages.
  let pendingSettle: boolean | null = null;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;

  function settle() {
    if (pendingSettle === null)
      return;

    const open = pendingSettle;

    pendingSettle = null;
    clearTimeout(settleTimer);
    // The phase first, so `onAnimationEnd` sees the settled state (the snap point reset after a close).
    engine.notifySettled();
    options.onAnimationEnd?.(open);
  }

  useEventListener(engine.drawerRef, ['transitionend', 'animationend'], (event) => {
    // Only the drawer's own settle counts, not a bubbled child's.
    if (event.target !== event.currentTarget)
      return;

    if (event.type === 'transitionend') {
      // A transform transition settles only a snap-point drawer; a plain one also sees
      // transform transitions of a nested child or a drag settle.
      if (!engine.hasSnapPoints.value || (event as TransitionEvent).propertyName !== 'transform')
        return;
    }
    else if (!(event as AnimationEvent).animationName.startsWith('slide')) {
      return;
    }

    settle();
  });

  watch(dialog.open, (open, _previous, onCleanup) => {
    pendingSettle = open;
    settleTimer = setTimeout(settle, TRANSITIONS.DURATION * 1000);
    onCleanup(() => clearTimeout(settleTimer));
  });

  return {
    ...engine,
    ...dialog,
    activeSnapPoint,
    /** Moves to a snap point. */
    setActiveSnapPoint: (value: DrawerSnapPoint) => snapModel.set(value),
  };
}

export type UseDrawerReturn = ReturnType<typeof useDrawer>;
