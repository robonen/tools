import type { Ref } from 'vue';
import type { FlowContext } from './context';
import type { XYPosition } from './types';
import type { FlowApi } from './useViewportApi';
import { useEventListener, useKeymap } from '@robonen/vue';

export interface KeyboardOptions {
  /** Keys that delete the selection. @default ['Backspace', 'Delete'] */
  deleteKeyCode?: string[];
  /** Pixel step for arrow-key node nudging. @default 5 */
  nudgeStep?: number;
}

const EDITABLE = /^(?:input|textarea|select)$/i;

/** True when focus is in a text field, so global shortcuts must stand down. */
function isTyping(): boolean {
  const el = globalThis.document?.activeElement as HTMLElement | null | undefined;
  return !!el && (EDITABLE.test(el.tagName) || el.isContentEditable);
}

/**
 * Canvas keyboard layer (scoped to the pane, suppressed while typing): Delete /
 * Backspace removes the selection, ⌘/Ctrl+A selects all, Arrows nudge selected
 * nodes (Shift = ×4), ⌘/Ctrl +/-/0 zoom-in/out/fit, Escape clears selection and
 * cancels an in-progress connection. Disabled via `disableKeyboardA11y`.
 */
export function useKeyboard(
  target: Ref<HTMLElement | null | undefined>,
  ctx: FlowContext,
  api: FlowApi,
  options: KeyboardOptions = {},
): void {
  const deleteKeys = options.deleteKeyCode ?? ['Backspace', 'Delete'];
  const step = options.nudgeStep ?? 5;

  const { resolve: resolveKey } = useKeymap({
    Escape: 'escape',
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    'Shift+ArrowUp': 'shiftUp',
    'Shift+ArrowDown': 'shiftDown',
    'Shift+ArrowLeft': 'shiftLeft',
    'Shift+ArrowRight': 'shiftRight',
  });

  function nudge(dx: number, dy: number): void {
    const sel = ctx.selection.value.nodes;
    if (sel.size === 0)
      return;
    const moves = new Map<string, XYPosition>();
    for (const id of sel) {
      const node = ctx.nodeLookup.value.get(id);
      if (node && node.draggable !== false)
        moves.set(id, { x: node.position.x + dx, y: node.position.y + dy });
    }
    if (moves.size === 0)
      return;
    ctx.updateNodePositions(moves, false);
    ctx.commitNodeDrag();
  }

  useEventListener(target, 'keydown', (event: KeyboardEvent) => {
    if (ctx.disableKeyboardA11y.value || !ctx.interactive.value || isTyping())
      return;

    const mod = event.metaKey || event.ctrlKey;

    if (!mod && !event.altKey && deleteKeys.includes(event.key)) {
      event.preventDefault();
      ctx.removeSelected();
      return;
    }

    if (mod && !event.altKey) {
      if (event.key === 'a' || event.key === 'A') {
        event.preventDefault();
        ctx.setSelection(
          [...ctx.nodeLookup.value.keys()],
          ctx.elementsSelectable.value ? [...ctx.edgeLookup.value.keys()] : [],
        );
        return;
      }
      if (event.key === '=' || event.key === '+') {
        event.preventDefault();
        api.zoomIn();
        return;
      }
      if (event.key === '-') {
        event.preventDefault();
        api.zoomOut();
        return;
      }
      if (event.key === '0') {
        event.preventDefault();
        api.fitView();
        return;
      }
    }

    const action = resolveKey(event);
    if (!action)
      return;

    switch (action) {
      case 'escape':
        ctx.endConnection();
        ctx.clearSelection();
        break;
      case 'up':
        event.preventDefault();
        nudge(0, -step);
        break;
      case 'down':
        event.preventDefault();
        nudge(0, step);
        break;
      case 'left':
        event.preventDefault();
        nudge(-step, 0);
        break;
      case 'right':
        event.preventDefault();
        nudge(step, 0);
        break;
      case 'shiftUp':
        event.preventDefault();
        nudge(0, -step * 4);
        break;
      case 'shiftDown':
        event.preventDefault();
        nudge(0, step * 4);
        break;
      case 'shiftLeft':
        event.preventDefault();
        nudge(-step * 4, 0);
        break;
      case 'shiftRight':
        event.preventDefault();
        nudge(step * 4, 0);
        break;
    }
  });
}
