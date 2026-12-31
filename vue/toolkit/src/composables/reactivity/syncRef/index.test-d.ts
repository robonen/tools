import { describe, it } from 'vitest';
import { ref } from 'vue';
import { syncRef } from '.';

describe('syncRef types', () => {
  it('enforces transform types when left and right types differ', () => {
    const num = ref(0);
    const str = ref('0');
    const nullableNum = ref<number | null>(null);

    // Valid calls
    syncRef(num, str, { transform: { ltr: String, rtl: Number } });
    syncRef(num, str, { direction: 'ltr', transform: { ltr: String } });
    syncRef(num, str, { direction: 'rtl', transform: { rtl: Number } });
    syncRef(num, nullableNum, { direction: 'ltr' });
    syncRef(num, nullableNum, { transform: { rtl: v => v ?? 0 } });

    // Compile-time rejections
    // @ts-expect-error options with transform is required when L !== R
    syncRef(num, str);
    // @ts-expect-error transform is required for direction: 'both'
    syncRef(num, str, {});
    // @ts-expect-error transform.rtl is missing for direction: 'both'
    syncRef(num, str, { transform: { ltr: String } });
    // @ts-expect-error transform.ltr is missing for direction: 'ltr'
    syncRef(num, str, { direction: 'ltr' });
    // @ts-expect-error transform.rtl is missing for direction: 'rtl'
    syncRef(num, str, { direction: 'rtl', transform: { ltr: String } });
    // @ts-expect-error nullable -> non-nullable requires transform.rtl
    syncRef(num, nullableNum, { direction: 'rtl' });
  });
});
