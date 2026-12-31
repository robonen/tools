import { describe, expect, it, vi } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useForm } from '../index';

describe('useForm (logic)', () => {
  it('validates via resolver and submits valid values', async () => {
    const onSubmit = vi.fn();
    const onInvalid = vi.fn();

    const { result, stop } = runComposable(() =>
      useForm({
        initialValues: { email: '' },
        resolver: values => ({
          values,
          errors: values.email.includes('@') ? {} : { email: ['Invalid'] },
        }),
        onSubmit,
        onInvalid,
      }));

    await result.submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onInvalid).toHaveBeenCalledTimes(1);

    result.values.email = 'ada@example.com';
    await result.submit();
    expect(onSubmit).toHaveBeenCalledWith({ email: 'ada@example.com' }, undefined);
    stop();
  });
});
