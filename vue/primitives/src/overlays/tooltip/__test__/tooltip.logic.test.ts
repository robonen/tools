import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useTooltip } from '../composables/useTooltip';
import { useTooltipProvider } from '../composables/useTooltipProvider';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useTooltip (logic)', () => {
  it('opens after the delay, delayed; a leave cancels a pending open', () => {
    const onChange = vi.fn();
    const { result, stop } = runComposable(() => useTooltip({ delayDuration: 100, onChange }));
    result.show({ reason: 'hover', source: 'user' });
    vi.advanceTimersByTime(50);
    result.leave();
    vi.advanceTimersByTime(100);
    expect(result.open.value).toBe(false);
    result.show({ reason: 'hover', source: 'user' });
    vi.advanceTimersByTime(100);
    expect(result.open.value).toBe(true);
    expect(result.state.value).toBe('delayed-open');
    expect(onChange).toHaveBeenLastCalledWith(true, expect.objectContaining({ reason: 'hover', source: 'user' }));
    stop();
  });

  it('the next tooltip of a group opens at once, until the skip window passes', async () => {
    const { result, stop } = runComposable(() => {
      const provider = useTooltipProvider({ delayDuration: 100, skipDelayDuration: 50 });
      return { a: useTooltip({ provider }), b: useTooltip({ provider }) };
    });
    result.a.show();
    vi.advanceTimersByTime(100);
    await Promise.resolve();
    result.a.setOpen(false);
    await Promise.resolve();
    vi.advanceTimersByTime(20);
    result.b.show();
    expect(result.b.state.value).toBe('instant-open');
    result.b.setOpen(false);
    await Promise.resolve();
    vi.advanceTimersByTime(50);
    result.a.show();
    expect(result.a.open.value).toBe(false);
    stop();
  });

  it('setOpen opens at once, instant, and cancels a pending open', () => {
    const onChange = vi.fn();
    const { result, stop } = runComposable(() => useTooltip({ delayDuration: 100, onChange }));
    result.show({ reason: 'hover' });
    result.setOpen(true, { reason: 'focus', source: 'user' });
    expect(result.state.value).toBe('instant-open');
    vi.advanceTimersByTime(100);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(true, expect.objectContaining({ reason: 'focus' }));
    stop();
  });

  it('takes the provider settings unless its own are set; a non-hoverable one closes on leave', () => {
    const { result, stop } = runComposable(() => {
      const provider = useTooltipProvider({ disabled: true, disableHoverableContent: true });
      return { shared: useTooltip({ provider, defaultOpen: true }), own: useTooltip({ provider, disabled: false }) };
    });
    expect(result.shared.disabled.value).toBe(true);
    expect(result.own.disabled.value).toBe(false);
    expect(result.shared.delayDuration.value).toBe(700);
    result.shared.leave({ reason: 'leave' });
    expect(result.shared.open.value).toBe(false);
    stop();
  });
});
