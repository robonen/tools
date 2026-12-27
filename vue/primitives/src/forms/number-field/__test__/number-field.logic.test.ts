import { afterEach, describe, expect, it, vi } from 'vitest';
import { effectScope, ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useNumberField } from '../composables/useNumberField';
import { useNumberFieldStepper } from '../composables/useNumberFieldStepper';

const field = (options: Parameters<typeof useNumberField>[0] = {}) => runComposable(() => useNumberField(options));

afterEach(() => {
  vi.useRealTimers();
});

describe('useNumberField (logic)', () => {
  it('is empty by default; steps from min (else 0) when empty', () => {
    const { result, stop } = field({ min: 5 });
    expect(result.value.value).toBeNull();
    expect(result.textValue.value).toBe('');
    result.increment();
    expect(result.value.value).toBe(6);
    stop();

    const plain = field();
    plain.result.decrement();
    expect(plain.result.value.value).toBe(-1);
    plain.stop();
  });

  it('clamps and snaps a set value, unless exact', () => {
    const { result, stop } = field({ min: 0, max: 100, step: 5, defaultValue: 10 });
    result.setValue(23);
    expect(result.value.value).toBe(25);
    result.setValue(500);
    expect(result.value.value).toBe(100);
    result.setValue(23, undefined, true);
    expect(result.value.value).toBe(23);
    stop();
  });

  it('only clamps without step snapping', () => {
    const { result, stop } = field({ max: 10, step: 5, stepSnapping: false });
    result.setValue(7);
    expect(result.value.value).toBe(7);
    result.setValue(12);
    expect(result.value.value).toBe(10);
    stop();
  });

  it('steps decimals without float noise', () => {
    const { result, stop } = field({ step: 0.1, defaultValue: 0.2 });
    result.increment();
    expect(result.value.value).toBe(0.3);
    result.stepBy(10);
    expect(result.value.value).toBe(1.3);
    stop();
  });

  it('knows when the bounds stop stepping', () => {
    const { result, stop } = field({ min: 0, max: 2, defaultValue: 2 });
    expect(result.canIncrement.value).toBe(false);
    expect(result.canDecrement.value).toBe(true);
    stop();
  });

  it('refuses changes while disabled or readonly', () => {
    const readonly = ref(true);
    const { result, stop } = field({ readonly, defaultValue: 1 });
    expect(result.increment()).toBe(false);
    expect(result.canIncrement.value).toBe(false);
    readonly.value = false;
    expect(result.increment()).toBe(true);
    stop();
  });

  it('follows and writes back a controlling ref', () => {
    const model = ref<number | null>(3);
    const { result, stop } = field({ modelValue: model });
    model.value = 8;
    expect(result.value.value).toBe(8);
    result.increment();
    expect(model.value).toBe(9);
    result.setValue(null);
    expect(model.value).toBeNull();
    stop();
  });

  it('formats and reads the text with formatOptions and the locale', () => {
    const { result, stop } = field({ defaultValue: 1234.5, locale: 'de-DE', formatOptions: { style: 'currency', currency: 'EUR' } });
    // Intl puts a no-break space before the sign.
    expect(result.textValue.value).toMatch(/^1\.234,50\s€$/);
    expect(result.parts.input.value['aria-valuetext']).toBe(result.textValue.value);
    expect(result.parts.input.value.inputmode).toBe('decimal');
    stop();
  });

  it('renders a form input only with a name', () => {
    const name = ref<string>();
    const { result, stop } = field({ name, defaultValue: 4 });
    expect(result.hasInput.value).toBe(false);
    name.value = 'qty';
    expect(result.hasInput.value).toBe(true);
    expect(result.parts.hiddenInput.value.value).toBe('4');
    stop();
  });
});

describe('useNumberFieldStepper (logic)', () => {
  it('a held press steps, then repeats until released', () => {
    vi.useFakeTimers();
    const { result: { api, plus }, stop } = runComposable(() => {
      const api = useNumberField({ defaultValue: 0, max: 100 });
      const plus = effectScope().run(() => useNumberFieldStepper({ field: api, direction: 1 }))!;
      return { api, plus };
    });
    const event = { button: 0, preventDefault: () => {} } as PointerEvent;
    const button = plus.parts.button.value as Record<string, (e: unknown) => void>;
    button.onPointerdown!(event);
    expect(api.value.value).toBe(1);
    expect(plus.pressed.value).toBe(true);
    vi.advanceTimersByTime(400);
    expect(api.value.value).toBe(2);
    vi.advanceTimersByTime(120);
    expect(api.value.value).toBe(4);
    button.onPointerup!(event);
    vi.advanceTimersByTime(1000);
    expect(api.value.value).toBe(4);
    expect(plus.pressed.value).toBe(false);
    // The click after the press does not step again; the next one does.
    button.onClick!(event);
    expect(api.value.value).toBe(4);
    button.onClick!(event);
    expect(api.value.value).toBe(5);
    stop();
  });

  it('stops repeating at the bound and is disabled there, or on its own', () => {
    vi.useFakeTimers();
    const own = ref(false);
    const { result: { api, minus }, stop } = runComposable(() => {
      const api = useNumberField({ defaultValue: 2, min: 0 });
      const minus = effectScope().run(() => useNumberFieldStepper({ field: api, direction: -1, disabled: own }))!;
      return { api, minus };
    });
    const button = minus.parts.button.value as Record<string, (e: unknown) => void>;
    button.onPointerdown!({ button: 0, preventDefault: () => {} });
    vi.advanceTimersByTime(2000);
    expect(api.value.value).toBe(0);
    expect(minus.enabled.value).toBe(false);
    expect(minus.parts.button.value.disabled).toBe(true);
    api.setValue(5);
    own.value = true;
    expect(minus.enabled.value).toBe(false);
    stop();
  });
});
