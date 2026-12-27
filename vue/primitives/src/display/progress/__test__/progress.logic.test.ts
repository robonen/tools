import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useProgress } from '../composables/useProgress';

describe('useProgress (logic)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('derives loading, complete, and indeterminate states, progress/percentage, valueText, and accessibleLabel', () => {
    const val = shallowRef<number | null>(25);
    const max = shallowRef<number>(50);

    const { result, stop } = runComposable(() =>
      useProgress({
        modelValue: val,
        max,
        accessibleLabel: (v, m) => `Uploading (${v ?? '?'}/${m})`,
        getValueLabel: (v, m) => (v === null ? 'Waiting' : `${v} of ${m} MB`),
      }));

    expect(result.value.value).toBe(25);
    expect(result.max.value).toBe(50);
    expect(result.state.value).toBe('loading');
    expect(result.progress.value).toBe(0.5);
    expect(result.percentage.value).toBe(50);
    expect(result.valueText.value).toBe('25 of 50 MB');
    expect(result.ariaLabel.value).toBe('Uploading (25/50)');
    expect(result.parts.root.value['aria-valuenow']).toBe(25);

    val.value = 50;
    expect(result.state.value).toBe('complete');
    expect(result.percentage.value).toBe(100);

    val.value = null;
    expect(result.state.value).toBe('indeterminate');
    expect(result.progress.value).toBeNull();
    expect(result.percentage.value).toBeNull();
    expect(result.parts.root.value['aria-valuenow']).toBeUndefined();
    expect(result.valueText.value).toBe('Waiting');

    stop();
  });

  it('validates and clamps invalid value and max inputs without mutating a one-way source', () => {
    const rawValue = shallowRef<number | null>(150);
    const rawMax = shallowRef<number>(0);

    const { result, stop } = runComposable(() =>
      useProgress({
        modelValue: () => rawValue.value,
        max: () => rawMax.value,
      }));

    // max=0 falls back to 100 and warns; value=150 clamps to 100 -> complete
    expect(result.max.value).toBe(100);
    expect(result.value.value).toBe(100);
    expect(result.state.value).toBe('complete');
    expect(rawValue.value).toBe(150);
    expect(errorSpy).toHaveBeenCalled();

    rawValue.value = -20;
    expect(result.value.value).toBe(0);
    expect(result.state.value).toBe('loading');

    rawValue.value = Number.NaN;
    expect(result.value.value).toBeNull();
    expect(result.state.value).toBe('indeterminate');
    expect(result.parts.root.value['aria-valuenow']).toBeUndefined();

    rawValue.value = Number.POSITIVE_INFINITY;
    expect(result.value.value).toBeNull();
    expect(result.parts.root.value['aria-valuenow']).toBeUndefined();

    stop();
  });

  it('supports uncontrolled setValue / setMax and cancelable onBeforeChange', () => {
    let veto = true;
    const { result, stop } = runComposable(() =>
      useProgress({
        defaultValue: 10,
        defaultMax: 80,
        onBeforeChange: (_next, details) => {
          if (veto)
            details.cancel();
        },
      }));

    expect(result.value.value).toBe(10);
    expect(result.max.value).toBe(80);

    expect(result.setValue(40)).toBe(false);
    expect(result.value.value).toBe(10);

    veto = false;
    expect(result.setValue(40)).toBe(true);
    expect(result.value.value).toBe(40);
    expect(result.percentage.value).toBe(50);

    result.setMax(160);
    expect(result.max.value).toBe(160);
    expect(result.percentage.value).toBe(25);

    stop();
  });
});
