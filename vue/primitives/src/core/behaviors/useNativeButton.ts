import type { MaybeRefOrGetter, Ref } from 'vue';
import { computed, toValue } from 'vue';

// Resolves whether a part renders a native <button> (bound tagName wins; falls back to hint on SSR).
export function useNativeButton(
  element: Readonly<Ref<HTMLElement | null>>,
  nativeButton?: MaybeRefOrGetter<boolean | undefined>,
) {
  return computed(() => {
    const el = element.value;
    return el ? el.tagName === 'BUTTON' : toValue(nativeButton) !== false;
  });
}

export interface NativeButtonPartAttrs {
  type: 'button' | 'submit' | 'reset' | undefined;
  role: 'button' | undefined;
  tabindex: number | undefined;
  disabled: true | undefined;
  'aria-disabled': 'true' | undefined;
}

/**
 * Monomorphic attribute shape for interactive button parts that may render as either
 * a native `<button>` or a custom element (`as="div"` / `as="template"`).
 */
export function nativeButtonAttrs(
  isNative: boolean,
  disabled: boolean,
  type: 'button' | 'submit' | 'reset' = 'button',
): NativeButtonPartAttrs {
  return {
    type: isNative ? type : undefined,
    role: isNative ? undefined : 'button',
    tabindex: isNative ? undefined : (disabled ? undefined : 0),
    disabled: isNative && disabled ? true : undefined,
    'aria-disabled': !isNative && disabled ? 'true' : undefined,
  };
}
