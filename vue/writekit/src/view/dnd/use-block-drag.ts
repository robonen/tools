import type { ShallowRef } from 'vue';
import { onBeforeUnmount, shallowReactive, shallowRef } from 'vue';
import { getOwnerWindow } from '@robonen/platform/browsers';
import { defaultWindow, useRafFn, useStateMachine } from '@robonen/vue';
import { nodeSelection } from '../../model';
import { moveBlocks } from '../../commands';
import { createTransaction } from '../../state';
import type { WritekitContextValue } from '../context';
import type { BlockRow } from './geometry';
import { autoscrollSpeed, boundaryY, distance, dropIndexAt } from './geometry';

export interface DragIndicator {
  readonly x: number;
  readonly y: number;
  readonly width: number;
}

/** A live drag: what the ghost and the drop indicator render from. Mutated per frame. */
export interface DragSession {
  readonly ids: readonly string[];
  pointer: { x: number; y: number };
  /** Boundary index under the pointer; `null` while the drop would change nothing. */
  dropIndex: number | null;
  indicator: DragIndicator | null;
}

export interface UseBlockDragOptions {
  /** Pointer travel before a press becomes a drag; below it, releasing is a click. @default 4 */
  readonly threshold?: number;
  /** Distance from a scroll edge at which the editor starts scrolling. @default 48 */
  readonly scrollEdge?: number;
  /** Top scroll speed, px per frame. @default 20 */
  readonly scrollSpeed?: number;
}

export interface UseBlockDragReturn {
  readonly session: ShallowRef<DragSession | null>;
  /** Reactive: a press has been made but not resolved into a drag or a click. */
  readonly armed: () => boolean;
  /**
   * Begin from a handle's `pointerdown`. Releasing without travelling past the
   * threshold calls `onClick` — the same handle opens a menu on click and
   * moves the block on drag.
   */
  readonly press: (event: PointerEvent, blockId: string, onClick?: (blockId: string) => void) => void;
  readonly cancel: () => void;
}

function scrollParentOf(el: HTMLElement): HTMLElement {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight)
      return node;
  }
  return (el.ownerDocument.scrollingElement ?? el.ownerDocument.documentElement) as HTMLElement;
}

/**
 * O(N) no-op check without allocating copied block arrays per frame: moving a
 * contiguous selection to any boundary inside or immediately adjacent to itself
 * changes nothing; for non-contiguous selections, moving only changes nothing
 * if the ids are already contiguous at `toIndex`.
 */
function isMoveNoop(content: ReadonlyArray<{ readonly id: string }>, idSet: ReadonlySet<string>, toIndex: number): boolean {
  let firstIdx = -1;
  let lastIdx = -1;
  let count = 0;

  for (let i = 0; i < content.length; i++) {
    if (idSet.has(content[i]!.id)) {
      if (firstIdx === -1)
        firstIdx = i;
      lastIdx = i;
      count++;
    }
  }

  if (count === 0)
    return true;

  // Contiguous block run: dropping anywhere from `firstIdx` to `lastIdx + 1` is a no-op.
  return lastIdx - firstIdx + 1 === count && toIndex >= firstIdx && toIndex <= lastIdx + 1;
}

/**
 * Pointer-driven block reordering. No native drag and drop: it cannot be
 * styled, has no drop indicator, ignores touch on iOS, and a `draggable`
 * child inside a contenteditable fights text selection.
 */
export function useBlockDrag(ctx: WritekitContextValue, options: UseBlockDragOptions = {}): UseBlockDragReturn {
  const threshold = options.threshold ?? 4;
  const scrollEdge = options.scrollEdge ?? 48;
  const scrollSpeed = options.scrollSpeed ?? 20;

  const session = shallowRef<DragSession | null>(null);

  let pressedId = '';
  let pointerId = -1;
  let origin = { x: 0, y: 0 };
  let rawX = 0;
  let rawY = 0;
  let onClick: ((blockId: string) => void) | undefined;
  let rows: BlockRow[] = [];
  let draggedSet: ReadonlySet<string> = new Set();
  let rootTop = 0;
  let scroller: HTMLElement | null = null;
  let userSelect = '';
  let dragStarted = false;
  let boundWindow: Window | null = null;

  function attachListeners(): void {
    const win = getOwnerWindow(ctx.contentRoot.value) ?? defaultWindow;
    if (!win || boundWindow === win)
      return;
    boundWindow = win;
    win.addEventListener('pointermove', onPointerMove, { passive: false });
    win.addEventListener('pointerup', onPointerUp);
    win.addEventListener('pointercancel', onPointerCancel);
    win.addEventListener('blur', cancel);
    win.addEventListener('keydown', onKeydown, { capture: true });
  }

  function detachListeners(): void {
    const win = boundWindow;
    if (!win)
      return;
    boundWindow = null;
    win.removeEventListener('pointermove', onPointerMove);
    win.removeEventListener('pointerup', onPointerUp);
    win.removeEventListener('pointercancel', onPointerCancel);
    win.removeEventListener('blur', cancel);
    win.removeEventListener('keydown', onKeydown, { capture: true });
  }

  const machine = useStateMachine({
    initial: 'idle',
    states: {
      idle: { on: { PRESS: 'armed' } },
      armed: { on: { MOVE: 'dragging', RELEASE: 'idle', CANCEL: 'idle' } },
      dragging: { on: { RELEASE: 'idle', CANCEL: 'idle' } },
    },
  });

  const frame = useRafFn(update, { immediate: false });

  function ids(): readonly string[] {
    const sel = ctx.writekit.state.selection;
    if (sel.kind === 'node' && sel.ids.includes(pressedId)) {
      const selSet = new Set(sel.ids);
      return ctx.writekit.state.doc.content.filter(block => selSet.has(block.id)).map(block => block.id);
    }
    return [pressedId];
  }

  function measure(root: HTMLElement): void {
    rootTop = root.getBoundingClientRect().top;
    rows = [];

    for (const block of ctx.writekit.state.doc.content) {
      const el = ctx.blockViews.get(block.id);
      if (!el)
        continue;
      const rect = el.getBoundingClientRect();
      rows.push({ id: block.id, top: rect.top - rootTop, bottom: rect.bottom - rootTop });
    }
  }

  function begin(): void {
    const root = ctx.contentRoot.value;
    if (!root)
      return;

    measure(root);
    scroller = scrollParentOf(root);

    const dragged = ids();
    draggedSet = new Set(dragged);
    session.value = shallowReactive<DragSession>({ ids: dragged, pointer: { x: rawX, y: rawY }, dropIndex: null, indicator: null });

    ctx.dispatch(createTransaction(ctx.writekit.state).setSelection(nodeSelection(dragged)).setMeta('selectionOnly', true));
    root.setAttribute('data-writekit-dragging', '');
    userSelect = root.style.userSelect;
    root.style.userSelect = 'none';
    dragStarted = true;
    frame.resume();
  }

  function computeDrop(live: DragSession, root: HTMLElement, allowScroll: boolean): void {
    if (live.pointer.x !== rawX || live.pointer.y !== rawY)
      live.pointer = { x: rawX, y: rawY };

    // Read layout before any scroll mutation to avoid forced sync reflow.
    let scrollDelta = 0;
    if (allowScroll && scroller) {
      const win = getOwnerWindow(root);
      const bounds = scroller === root.ownerDocument.scrollingElement
        ? { top: 0, bottom: win?.innerHeight ?? 0 }
        : scroller.getBoundingClientRect();
      scrollDelta = autoscrollSpeed(rawY, bounds.top, bounds.bottom, scrollEdge, scrollSpeed);
    }

    const rootRect = root.getBoundingClientRect();
    const effectiveTop = rootRect.top - scrollDelta;
    const index = dropIndexAt(rows, rawY - effectiveTop);
    const noop = isMoveNoop(ctx.writekit.state.doc.content, draggedSet, index);
    const y = boundaryY(rows, index);

    live.dropIndex = noop ? null : index;

    if (noop || y === null) {
      if (live.indicator !== null)
        live.indicator = null;
    }
    else {
      const nextX = rootRect.left;
      const nextY = effectiveTop + y;
      const nextW = rootRect.width;
      const prev = live.indicator;
      if (!prev || prev.x !== nextX || prev.y !== nextY || prev.width !== nextW)
        live.indicator = { x: nextX, y: nextY, width: nextW };
    }

    if (scrollDelta && scroller)
      scroller.scrollTop += scrollDelta;
  }

  function update(): void {
    const live = session.value;
    const root = ctx.contentRoot.value;
    if (!live || !root)
      return;
    computeDrop(live, root, true);
  }

  function end(commit: boolean): void {
    const live = session.value;
    const root = ctx.contentRoot.value;

    frame.pause();
    detachListeners();

    // Flush the latest pointer position if the user released before the first rAF.
    if (live && commit && root && live.dropIndex === null)
      computeDrop(live, root, false);

    if (root && dragStarted) {
      root.removeAttribute('data-writekit-dragging');
      root.style.userSelect = userSelect;
    }

    dragStarted = false;
    session.value = null;

    if (live && commit && live.dropIndex !== null)
      ctx.exec(moveBlocks(live.ids, live.dropIndex));
  }

  function onPointerMove(event: PointerEvent): void {
    if (machine.matches('idle') || event.pointerId !== pointerId)
      return;

    rawX = event.clientX;
    rawY = event.clientY;

    if (machine.matches('armed')) {
      if (distance(origin.x, origin.y, rawX, rawY) < threshold)
        return;
      machine.send('MOVE');
      begin();
    }

    if (session.value)
      event.preventDefault();
  }

  function onPointerUp(event: PointerEvent): void {
    if (machine.matches('idle') || event.pointerId !== pointerId)
      return;

    rawX = event.clientX;
    rawY = event.clientY;

    const wasClick = machine.matches('armed');
    machine.send('RELEASE');
    end(!wasClick);

    if (wasClick)
      onClick?.(pressedId);
  }

  function onPointerCancel(event: PointerEvent): void {
    if (machine.matches('idle') || event.pointerId !== pointerId)
      return;
    cancel();
  }

  function cancel(): void {
    if (machine.matches('idle'))
      return;
    machine.send('CANCEL');
    end(false);
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && session.value) {
      event.preventDefault();
      event.stopPropagation();
      cancel();
    }
  }

  function press(event: PointerEvent, blockId: string, click?: (blockId: string) => void): void {
    if (event.button !== 0 || !ctx.config.editable || !machine.matches('idle'))
      return;

    pressedId = blockId;
    pointerId = event.pointerId;
    origin = { x: event.clientX, y: event.clientY };
    rawX = event.clientX;
    rawY = event.clientY;
    onClick = click;
    machine.send('PRESS');
    attachListeners();
  }

  onBeforeUnmount(cancel);

  return { session, armed: () => machine.matches('armed'), press, cancel };
}
