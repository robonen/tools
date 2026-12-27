import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick, shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import {
  isDeltaInDirection,
  useToast,
  useToastAction,
  useToastProvider,
  useToastViewport,
} from '../index';

describe('toast composables & gesture math (logic)', () => {
  it('evaluates isDeltaInDirection across all four swipe axes and thresholds', () => {
    expect(isDeltaInDirection({ x: 30, y: 4 }, 'right', 20)).toBe(true);
    expect(isDeltaInDirection({ x: 15, y: 4 }, 'right', 20)).toBe(false);
    expect(isDeltaInDirection({ x: -35, y: 5 }, 'left', 20)).toBe(true);
    expect(isDeltaInDirection({ x: 10, y: 25 }, 'left', 20)).toBe(false);
    expect(isDeltaInDirection({ x: 3, y: -30 }, 'up', 20)).toBe(true);
    expect(isDeltaInDirection({ x: 3, y: 30 }, 'down', 20)).toBe(true);
    expect(isDeltaInDirection({ x: 30, y: 30 }, 'down', 10)).toBe(true);
    expect(isDeltaInDirection({ x: 30, y: 30 }, 'right', 10)).toBe(false);
  });

  it('validates ToastProvider label, ToastRoot type, and ToastAction altText', () => {
    expect(() => runComposable(() => useToastProvider({ label: '   ' }))).toThrow(
      /Invalid prop `label` supplied to `ToastProvider`/,
    );

    const { result: provider, stop: stopProvider } = runComposable(() => useToastProvider());
    expect(() =>
      runComposable(() =>
        useToast({
          provider,
          type: 'urgent' as 'foreground',
        }))).toThrow(/Invalid prop `type` supplied to `ToastRoot`/);

    expect(() =>
      runComposable(() =>
        useToastAction({
          altText: '',
        }))).toThrow(/Missing required prop `altText` on `ToastAction`/);

    stopProvider();
  });

  it('interpolates {hotkey} and function labels in useToastViewport', () => {
    const hotkey = shallowRef<string[]>(['altKey', 'KeyT']);
    const { result, stop } = runComposable(() => {
      const provider = useToastProvider({ label: 'Alerts ({hotkey})' });
      const templated = useToastViewport({ provider, hotkey });
      const fnLabel = useToastViewport({
        provider,
        hotkey,
        label: () => (hk: string) => `Press ${hk}`,
      });
      return { templated, fnLabel };
    });

    expect(result.templated.hotkeyMessage.value).toBe('alt+T');
    expect(result.templated.viewportLabel.value).toBe('Alerts (alt+T)');
    expect(result.fnLabel.viewportLabel.value).toBe('Press alt+T');

    hotkey.value = ['F8'];
    expect(result.templated.viewportLabel.value).toBe('Alerts (F8)');
    expect(result.fnLabel.viewportLabel.value).toBe('Press F8');

    stop();
  });

  describe('timer, reactive duration, and elapsed-time-preserving pause/resume', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('manages controlled/uncontrolled open, onBeforeOpenChange cancel(), reactive duration restart, and pause/resume', async () => {
      const duration = shallowRef<number>(1000);
      let vetoClose = false;
      const reasons: string[] = [];

      const { result, stop } = runComposable(() => {
        const provider = useToastProvider({ duration: 5000 });
        const toast = useToast({
          provider,
          duration,
          onBeforeOpenChange: (next, details) => {
            if (!next && vetoClose)
              details.cancel();
          },
          onOpenChange: (_next, details) => {
            reasons.push(details.reason);
          },
        });
        return { provider, toast };
      });

      // Start timer in Node (without DOM Element) via resume().
      result.toast.resume();
      await nextTick();

      expect(result.toast.open.value).toBe(true);

      // Advance 600ms of 1000ms, then pause (banks ~400ms remaining).
      vi.advanceTimersByTime(600);
      result.toast.pause();
      expect(result.provider.isClosePausedRef.value).toBe(true);
      expect(result.toast.remaining.value).toBeLessThanOrEqual(400);

      // While paused, advancing 5000ms must not dismiss.
      vi.advanceTimersByTime(5000);
      expect(result.toast.open.value).toBe(true);

      // Resume -> closes after remaining ~400ms (vetoed first via onBeforeOpenChange).
      vetoClose = true;
      result.toast.resume();
      vi.advanceTimersByTime(450);
      expect(result.toast.open.value).toBe(true);

      // Allow close, bump duration reactively while open: restarts with new duration.
      vetoClose = false;
      duration.value = 800;
      await nextTick();
      vi.advanceTimersByTime(500);
      expect(result.toast.open.value).toBe(true);

      duration.value = 2000;
      await nextTick();
      vi.advanceTimersByTime(1000);
      expect(result.toast.open.value).toBe(true);

      vi.advanceTimersByTime(1050);
      expect(result.toast.open.value).toBe(false);
      expect(reasons).toContain('timer');

      // Re-open with Infinity duration -> never auto-dismisses.
      duration.value = Infinity;
      await nextTick();
      result.toast.setOpen(true);
      await nextTick();
      vi.advanceTimersByTime(60_000);
      expect(result.toast.open.value).toBe(true);

      stop();
    });
  });
});
