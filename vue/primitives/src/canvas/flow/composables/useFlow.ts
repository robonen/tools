import type { Ref, ShallowRef } from 'vue';
import type { FlowContext, FlowSelection } from './context';
import type { Viewport } from './types';
import type { FlowApi } from './useViewportApi';
import { useFlowContext } from './context';
import { useViewportApi } from './useViewportApi';

/** Everything a consumer needs to drive a flow imperatively from app code. */
export interface UseFlowReturn extends FlowApi {
  /** Reactive viewport. */
  viewport: Ref<Viewport>;
  /** Reactive selection sets. */
  selection: ShallowRef<FlowSelection>;
  selectNode: (id: string, additive?: boolean) => void;
  selectEdge: (id: string, additive?: boolean) => void;
  setSelection: (nodes: string[], edges: string[]) => void;
  clearSelection: () => void;
  removeSelected: () => void;
}

/**
 * Public consumer hook. Call from any component inside a `FlowRoot` (or pass
 * `flow.context` when composing inside the same setup) to read reactive state
 * and drive the canvas.
 */
export function useFlow(context?: FlowContext): UseFlowReturn {
  const ctx = context ?? useFlowContext();
  const api = useViewportApi(ctx);
  return {
    ...api,
    viewport: ctx.viewport,
    selection: ctx.selection,
    selectNode: ctx.selectNode,
    selectEdge: ctx.selectEdge,
    setSelection: ctx.setSelection,
    clearSelection: ctx.clearSelection,
    removeSelected: ctx.removeSelected,
  };
}
