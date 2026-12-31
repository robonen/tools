import { describe, expect, it, vi } from 'vitest';
import {
  byDocumentOrder,
  capturePointer,
  createRafScheduler,
  getOwnerDocument,
  getOwnerWindow,
  isEventTarget,
  releasePointer,
} from './index';

describe('browsers/dom', () => {
  it('checks EventTarget and resolves owner document/window safely', () => {
    expect(isEventTarget({ addEventListener: () => {} })).toBe(true);
    expect(isEventTarget(null)).toBe(false);
    expect(getOwnerDocument(null)).toBe(typeof document !== 'undefined' ? document : null);
    expect(getOwnerWindow(null)).toBe(globalThis.window ?? null);

    // Live iframe-like ownerDocument is returned verbatim
    const liveDoc = { defaultView: {} } as unknown as Document;
    expect(getOwnerDocument({ ownerDocument: liveDoc } as unknown as Node)).toBe(liveDoc);

    // Inert <template> ownerDocument (defaultView === null) falls back to live global document if present
    const inertDoc = { defaultView: null } as unknown as Document;
    expect(getOwnerDocument({ ownerDocument: inertDoc } as unknown as Node)).toBe(
      typeof document !== 'undefined' ? document : inertDoc,
    );
  });

  it('handles pointer capture/release without throwing on errors', () => {
    const throwingEl = {
      setPointerCapture: () => {
        throw new Error('no pointer');
      },
      releasePointerCapture: () => {
        throw new Error('not captured');
      },
    } as unknown as Element;

    expect(() => capturePointer(throwingEl, 1)).not.toThrow();
    expect(() => releasePointer(throwingEl, 1)).not.toThrow();
    expect(() => capturePointer(null, 1)).not.toThrow();
  });

  it('handles byDocumentOrder with equal or missing nodes', () => {
    expect(byDocumentOrder(null, null)).toBe(0);
  });

  it('coalesces calls in createRafScheduler and flushes latest args synchronously', () => {
    const calls: number[] = [];
    const origRaf = globalThis.requestAnimationFrame;
    const origCancel = globalThis.cancelAnimationFrame;
    let queued: FrameRequestCallback | null = null;
    globalThis.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      queued = cb;
      return 42;
    });
    globalThis.cancelAnimationFrame = vi.fn(() => {
      queued = null;
    });

    try {
      const sched = createRafScheduler((n: number) => calls.push(n));
      sched.schedule(1);
      sched.schedule(2);
      sched.schedule(3);
      expect(sched.isScheduled()).toBe(true);
      expect(calls).toEqual([]);

      sched.flush();
      expect(sched.isScheduled()).toBe(false);
      expect(calls).toEqual([3]);

      sched.schedule(9);
      sched.cancel();
      expect(sched.isScheduled()).toBe(false);
      queued?.(0);
      expect(calls).toEqual([3]);
    }
    finally {
      globalThis.requestAnimationFrame = origRaf;
      globalThis.cancelAnimationFrame = origCancel;
    }
  });
});
