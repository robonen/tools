import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useHoverCard } from '../composables/useHoverCard';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useHoverCard (logic)', () => {
  it('opens after the open delay and closes after the close delay', () => {
    const onChange = vi.fn();
    const { result, stop } = runComposable(() => useHoverCard({ openDelay: 100, closeDelay: 50, onChange }));
    result.show({ reason: 'hover', source: 'user' });
    vi.advanceTimersByTime(99);
    expect(result.open.value).toBe(false);
    vi.advanceTimersByTime(1);
    expect(result.open.value).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(true, expect.objectContaining({ reason: 'hover', source: 'user' }));
    result.hide({ reason: 'leave', source: 'user' });
    vi.advanceTimersByTime(50);
    expect(result.open.value).toBe(false);
    expect(onChange).toHaveBeenLastCalledWith(false, expect.objectContaining({ reason: 'leave' }));
    stop();
  });

  it('a show cancels a pending hide, and a hide a pending show', () => {
    const { result, stop } = runComposable(() => useHoverCard({ defaultOpen: true, openDelay: 100, closeDelay: 100 }));
    result.hide();
    vi.advanceTimersByTime(50);
    result.show();
    vi.advanceTimersByTime(200);
    expect(result.open.value).toBe(true);
    result.setOpen(false);
    result.show();
    vi.advanceTimersByTime(50);
    result.hide();
    vi.advanceTimersByTime(200);
    expect(result.open.value).toBe(false);
    stop();
  });

  it('stays open while text in it is selected or a pointer is down on it', () => {
    const { result, stop } = runComposable(() => useHoverCard({ defaultOpen: true, closeDelay: 0 }));
    result.hasSelection.value = true;
    result.hide();
    expect(result.open.value).toBe(true);
    result.hasSelection.value = false;
    result.isPointerDownOnContent.value = true;
    result.hide();
    expect(result.open.value).toBe(true);
    stop();
  });

  it('a direct change cancels the timers, and so does disposal', () => {
    const { result, stop } = runComposable(() => useHoverCard({ openDelay: 100 }));
    result.show();
    result.setOpen(false);
    vi.advanceTimersByTime(200);
    expect(result.open.value).toBe(false);
    result.show();
    stop();
    vi.advanceTimersByTime(200);
    expect(result.open.value).toBe(false);
  });
});
