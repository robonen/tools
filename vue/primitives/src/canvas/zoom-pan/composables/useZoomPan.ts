import type { MaybeRefOrGetter, Ref } from 'vue';
import type { DragAxis } from '../../../internal/pointer-drag';
import type { Viewport, ViewportContext, ZoomPanAxis, ZoomPanOptions } from './types';
import { useEventListener } from '@robonen/vue';
import { computed, onScopeDispose, shallowRef, toValue } from 'vue';
import { usePointerDrag } from '../../../internal/pointer-drag';
import { clampZoom, wheelToZoomFactor, zoomAtPointer } from './utils';

export interface UseZoomPanReturn {
  isPanning: Readonly<Ref<boolean>>;
  isZooming: Readonly<Ref<boolean>>;
}

function toDragAxis(axis: ZoomPanAxis): DragAxis {
  return axis === 'xy' ? 'both' : axis;
}

function activationHeld(event: WheelEvent, key: ZoomPanOptions['zoomActivationKey']): boolean {
  switch (key) {
    case null:
    case undefined: return true;
    case 'Alt': return event.altKey;
    case 'Control': return event.ctrlKey;
    case 'Meta': return event.metaKey;
    case 'Shift': return event.shiftKey;
  }
}

const EDITABLE = /^(?:input|textarea|select)$/i;

const ARROW_UNITS: Record<string, readonly [number, number]> = {
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
  ArrowLeft: [1, 0],
  ArrowRight: [-1, 0],
};

function isTyping(): boolean {
  const el = globalThis.document?.activeElement as HTMLElement | null | undefined;
  return !!el && (EDITABLE.test(el.tagName) || el.isContentEditable);
}

/**
 * Wires wheel zoom-at-pointer, pinch, optional scroll-pan, drag-pan, double-click
 * zoom, and keyboard pan/zoom onto `target` with RAF-batched viewport writes.
 */
export function useZoomPan(
  target: MaybeRefOrGetter<HTMLElement | null | undefined>,
  ctx: ViewportContext,
  options?: MaybeRefOrGetter<ZoomPanOptions | undefined>,
): UseZoomPanReturn {
  const opts = computed(() => {
    const raw = toValue(options) ?? ctx.options.value;
    return {
      axis: raw.axis ?? ctx.axis.value,
      panOnDrag: raw.panOnDrag ?? true,
      zoomOnScroll: raw.zoomOnScroll ?? true,
      zoomOnPinch: raw.zoomOnPinch ?? true,
      panOnScroll: raw.panOnScroll ?? false,
      panOnScrollSpeed: raw.panOnScrollSpeed ?? 0.5,
      zoomOnDoubleClick: raw.zoomOnDoubleClick ?? true,
      doubleClickZoomFactor: raw.doubleClickZoomFactor ?? 1.2,
      zoomActivationKey: raw.zoomActivationKey ?? null,
      disabled: raw.disabled ?? false,
      disableKeyboard: raw.disableKeyboard ?? false,
      keyboardPanStep: raw.keyboardPanStep ?? 20,
    };
  });

  function enabled(): boolean {
    return ctx.interactive.value && !opts.value.disabled;
  }

  const isPanning = shallowRef(false);
  const isZooming = shallowRef(false);

  function constrain(next: Viewport, base: Viewport): Viewport {
    const axis = opts.value.axis;
    const locked: Viewport = {
      zoom: next.zoom,
      x: axis === 'y' ? base.x : next.x,
      y: axis === 'x' ? base.y : next.y,
    };
    return ctx.clampViewport(locked);
  }

  let rafId: number | null = null;
  let pending: Viewport | null = null;

  function flush(): void {
    rafId = null;
    if (pending) {
      ctx.viewport.value = pending;
      pending = null;
    }
  }

  function schedule(next: Viewport, base: Viewport): void {
    pending = constrain(next, base);
    if (rafId === null)
      rafId = requestAnimationFrame(flush);
  }

  function current(): Viewport {
    return pending ?? ctx.viewport.value;
  }

  function surfaceOffset(event: { clientX: number; clientY: number }): { x: number; y: number } {
    const rect = ctx.surfaceRect.value;
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  const targetGetter = () => toValue(target) ?? null;

  useEventListener(targetGetter, 'wheel', (event: WheelEvent) => {
    if (!enabled())
      return;
    const o = opts.value;

    const pinch = event.ctrlKey;
    const wantZoom = pinch
      ? o.zoomOnPinch
      : o.zoomOnScroll && !o.panOnScroll && activationHeld(event, o.zoomActivationKey);

    if (wantZoom) {
      const vp = current();
      const factor = wheelToZoomFactor(event);
      const newZoom = clampZoom(vp.zoom * factor, ctx.minZoom.value, ctx.maxZoom.value);
      if (newZoom === vp.zoom)
        return;
      event.preventDefault();
      isZooming.value = true;
      schedule(zoomAtPointer(vp, newZoom, surfaceOffset(event)), vp);
      return;
    }

    if (o.panOnScroll) {
      const vp = current();
      const next = constrain({
        zoom: vp.zoom,
        x: vp.x - event.deltaX * o.panOnScrollSpeed,
        y: vp.y - event.deltaY * o.panOnScrollSpeed,
      }, vp);
      if (next.x === vp.x && next.y === vp.y)
        return;
      event.preventDefault();
      isPanning.value = true;
      pending = next;
      if (rafId === null)
        rafId = requestAnimationFrame(flush);
    }
  }, { passive: false });

  let dragBase: Viewport = { x: 0, y: 0, zoom: 1 };
  const drag = usePointerDrag(targetGetter, {
    axis: toDragAxis(opts.value.axis),
    threshold: 0,
    buttons: [0, 1],
    disabled: () => !enabled() || !opts.value.panOnDrag,
    preventDefault: false,
    onStart: () => {
      dragBase = current();
      isPanning.value = true;
    },
    onMove: (state) => {
      const axis = opts.value.axis;
      schedule({
        zoom: dragBase.zoom,
        x: axis === 'y' ? dragBase.x : dragBase.x + state.total.x,
        y: axis === 'x' ? dragBase.y : dragBase.y + state.total.y,
      }, dragBase);
    },
    onEnd: () => {
      isPanning.value = false;
    },
  });

  useEventListener(targetGetter, 'dblclick', (event: MouseEvent) => {
    if (!enabled() || !opts.value.zoomOnDoubleClick)
      return;
    const vp = current();
    const newZoom = clampZoom(vp.zoom * opts.value.doubleClickZoomFactor, ctx.minZoom.value, ctx.maxZoom.value);
    if (newZoom === vp.zoom)
      return;
    event.preventDefault();
    isZooming.value = true;
    schedule(zoomAtPointer(vp, newZoom, surfaceOffset(event)), vp);
  });

  useEventListener(targetGetter, 'keydown', (event: KeyboardEvent) => {
    if (!enabled() || opts.value.disableKeyboard || isTyping())
      return;
    const step = event.shiftKey ? opts.value.keyboardPanStep * 4 : opts.value.keyboardPanStep;

    if (event.key === 'Escape') {
      if (drag.isDragging.value) {
        drag.cancel();
        isPanning.value = false;
      }
      return;
    }

    const axis = opts.value.axis;
    const unit = ARROW_UNITS[event.key];
    if (unit) {
      const dx = unit[0] * step;
      const dy = unit[1] * step;
      if ((axis === 'y' && dx !== 0) || (axis === 'x' && dy !== 0))
        return;
      event.preventDefault();
      const vp = current();
      schedule({ zoom: vp.zoom, x: vp.x + dx, y: vp.y + dy }, vp);
      return;
    }

    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      isZooming.value = true;
      ctx.api.zoomIn();
      return;
    }
    if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      isZooming.value = true;
      ctx.api.zoomOut();
      return;
    }
    if (event.key === '0') {
      event.preventDefault();
      isZooming.value = true;
      ctx.api.zoomTo(1);
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      ctx.api.reset();
    }
  });

  onScopeDispose(() => {
    if (rafId !== null)
      cancelAnimationFrame(rafId);
    drag.cancel();
  });

  return { isPanning, isZooming };
}
