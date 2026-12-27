import type { ChangeDetails } from '@robonen/vue';
import type { DrawerChangeReason, DrawerSnapPoint, UseDrawerOptions } from '../composables/useDrawer';
import type { DrawerDirection } from '../engine/types';

export interface DrawerRootProps {
  /** The controlled open state (`v-model:open`). */
  open?: boolean;
  /** The initial open state while uncontrolled (it starts open without the enter animation). */
  defaultOpen?: boolean;
  /** A modal drawer traps focus, hides and locks the page, and has an overlay. @default true */
  modal?: boolean;
  /** Whether a swipe, a click outside, Escape or a tap on the handle closes it. @default true */
  dismissible?: boolean;
  /** The edge it is anchored to and slides in from. @default 'bottom' */
  direction?: DrawerDirection;
  /**
   * Snap points from least to most visible: fractions (0–1) of the screen,
   * pixel numbers (> 1), or `'Npx'` / `'Nrem'` strings, e.g. `[0.2, '148px', 0.8]`.
   */
  snapPoints?: DrawerSnapPoint[];
  /** The active snap point (`v-model:active-snap-point`). */
  activeSnapPoint?: DrawerSnapPoint | null;
  /** The snap point from which the overlay fades. @default the last one */
  fadeFromIndex?: number;
  /** Settle on the snap point next to the active one instead of the nearest. */
  snapToSequentialPoints?: boolean;
  /** The fraction (0–1) of the drawer to swipe away before it closes. @default 0.25 */
  closeThreshold?: number;
  /** How long (ms) dragging stays off after scrolling inside the drawer. @default 100 */
  scrollLockTimeout?: number;
  /** Scale the page (the `data-drawer-wrapper` element) back while open. */
  shouldScaleBackground?: boolean;
  /** Make the body background black during the scale effect. @default true */
  setBackgroundColorOnScale?: boolean;
  /** Keep the drawer in place when the on-screen keyboard opens. */
  fixed?: boolean;
  /** Skip all styles on `<body>`. */
  noBodyStyles?: boolean;
  /** Drag only by the handle. */
  handleOnly?: boolean;
  /** Don't restore the scroll position after a navigation closes it. */
  preventScrollRestoration?: boolean;
}

export interface DrawerRootEmits {
  /** `v-model:open`, with what changed it. */
  'update:open': [open: boolean, details: ChangeDetails<DrawerChangeReason>];
  /** `v-model:active-snap-point`. */
  'update:activeSnapPoint': [value: DrawerSnapPoint];
  /** During a drag, with the fraction (0–1) dragged. */
  drag: [fraction: number];
  /** The pointer was released, with whether it stays open. */
  release: [open: boolean];
  /** It starts closing, whatever closed it. */
  close: [];
  /** The open or close animation ended, with the open state. */
  animationEnd: [open: boolean];
}

/** Booleans left `undefined` so the composable's defaults apply. */
export const DRAWER_ROOT_DEFAULTS = {
  open: undefined,
  activeSnapPoint: undefined,
  modal: undefined,
  dismissible: undefined,
  snapToSequentialPoints: undefined,
  shouldScaleBackground: undefined,
  setBackgroundColorOnScale: undefined,
  fixed: undefined,
  noBodyStyles: undefined,
  handleOnly: undefined,
  preventScrollRestoration: undefined,
} as const;

interface DrawerRootEmit {
  (event: 'update:open', open: boolean, details: ChangeDetails<DrawerChangeReason>): void;
  (event: 'update:activeSnapPoint', value: DrawerSnapPoint): void;
  (event: 'drag', fraction: number): void;
  (event: 'release', open: boolean): void;
  (event: 'close'): void;
  (event: 'animationEnd', open: boolean): void;
}

/** The `useDrawer` options of a root shell: its props as getters, its emits as callbacks. */
export function drawerRootOptions(props: DrawerRootProps, emit: DrawerRootEmit): UseDrawerOptions {
  return {
    open: () => props.open,
    defaultOpen: props.defaultOpen,
    modal: () => props.modal,
    dismissible: () => props.dismissible,
    direction: () => props.direction,
    snapPoints: () => props.snapPoints,
    activeSnapPoint: () => props.activeSnapPoint,
    fadeFromIndex: () => props.fadeFromIndex,
    snapToSequentialPoints: () => props.snapToSequentialPoints,
    closeThreshold: () => props.closeThreshold,
    scrollLockTimeout: () => props.scrollLockTimeout,
    shouldScaleBackground: () => props.shouldScaleBackground,
    setBackgroundColorOnScale: () => props.setBackgroundColorOnScale,
    fixed: () => props.fixed,
    noBodyStyles: () => props.noBodyStyles,
    handleOnly: () => props.handleOnly,
    preventScrollRestoration: () => props.preventScrollRestoration,
    onChange: (open, details) => emit('update:open', open, details),
    onActiveSnapPointChange: value => emit('update:activeSnapPoint', value),
    onDrag: fraction => emit('drag', fraction),
    onRelease: open => emit('release', open),
    onClose: () => emit('close'),
    onAnimationEnd: open => emit('animationEnd', open),
  };
}
