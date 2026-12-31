import { describe, expect, it, vi } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useMaskedInput } from '../index';

describe('useMaskedInput (logic)', () => {
  it('conforms values, tracks masked/unmasked/complete, and honors onBeforeChange cancel()', () => {
    const cancelNext = { current: false };
    const onChange = vi.fn();

    const { result, stop } = runComposable(() =>
      useMaskedInput({
        mask: '+1 (###) ###-####',
        defaultValue: '5551234',
        onBeforeChange: (_val, details) => {
          if (cancelNext.current)
            details.cancel();
        },
        onChange,
      }));

    expect(result.masked.value).toBe('+1 (555) 123-4');
    expect(result.unmasked.value).toBe('5551234');
    expect(result.complete.value).toBe(false);
    expect(result.state.value).toBe('incomplete');

    result.setValue('5551234567');
    expect(result.masked.value).toBe('+1 (555) 123-4567');
    expect(result.unmasked.value).toBe('5551234567');
    expect(result.complete.value).toBe(true);
    expect(result.state.value).toBe('complete');
    expect(onChange).toHaveBeenCalledTimes(1);

    cancelNext.current = true;
    result.setValue('9990001111');
    expect(result.masked.value).toBe('+1 (555) 123-4567');

    cancelNext.current = false;
    result.clear();
    expect(result.masked.value).toBe('');
    expect(result.isEmpty.value).toBe(true);
    expect(result.state.value).toBe('empty');

    stop();
  });

  it('supports unmasked valueMode', () => {
    const { result, stop } = runComposable(() =>
      useMaskedInput({
        mask: '##/##/####',
        valueMode: 'unmasked',
        defaultValue: '12312026',
      }));

    expect(result.masked.value).toBe('12/31/2026');
    expect(result.unmasked.value).toBe('12312026');
    expect(result.value.value).toBe('12312026');
    expect(result.complete.value).toBe(true);
    stop();
  });
});
