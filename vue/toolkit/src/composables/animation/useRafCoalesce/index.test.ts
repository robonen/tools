import { describe, expect, it, vi } from 'vitest';
import { effectScope } from 'vue';
import { useRafCoalesce } from '.';

describe(useRafCoalesce, () => {
  it('coalesces calls per frame, flushes latest args, and cancels on scope dispose', () => {
    const calls: number[] = [];
    const origRaf = globalThis.requestAnimationFrame;
    const origCancel = globalThis.cancelAnimationFrame;
    let queued: FrameRequestCallback | null = null;
    globalThis.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
      queued = cb;
      return 7;
    });
    globalThis.cancelAnimationFrame = vi.fn(() => {
      queued = null;
    });

    try {
      const scope = effectScope();
      const scheduler = scope.run(() => useRafCoalesce((x: number) => calls.push(x)))!;

      scheduler.schedule(1);
      scheduler.schedule(2);
      expect(calls).toEqual([]);

      scheduler.flush();
      expect(calls).toEqual([2]);

      scheduler.schedule(3);
      expect(scheduler.isScheduled()).toBeTruthy();
      scope.stop();
      expect(scheduler.isScheduled()).toBeFalsy();
      queued?.(0);
      expect(calls).toEqual([2]);
    }
    finally {
      globalThis.requestAnimationFrame = origRaf;
      globalThis.cancelAnimationFrame = origCancel;
    }
  });
});
