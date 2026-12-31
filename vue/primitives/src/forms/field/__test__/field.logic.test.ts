import { describe, expect, it } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useField } from '../index';

describe('useField (logic)', () => {
  it('links label/control/error ARIA ids and exposes invalid state', () => {
    const { result, stop } = runComposable(() =>
      useField({ name: 'email', required: true, error: 'Required' }));

    expect(result.invalid.value).toBe(true);
    expect(result.parts.label.value.for).toBe(result.controlId.value);
    expect(result.parts.control.value['aria-invalid']).toBe(true);
    expect(result.parts.control.value['aria-required']).toBe(true);
    stop();
  });
});
