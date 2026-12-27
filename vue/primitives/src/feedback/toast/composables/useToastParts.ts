import type { MaybeRefOrGetter } from 'vue';
import type { UseToastReturn } from './useToast';
import type { UseToastProviderReturn } from './useToastProvider';
import { isClient } from '@robonen/platform/multi';
import { computed, onScopeDispose, shallowRef, toValue, watch } from 'vue';
import { HIDDEN_STYLE } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { ANNOUNCE_ALT_ATTR, ANNOUNCE_EXCLUDE_ATTR } from './utils';

export interface UseToastTitleOptions {
  toast?: Pick<UseToastReturn, 'titleId' | 'registerTitle'> | null;
}

export function useToastTitle(options: UseToastTitleOptions = {}) {
  const { toast } = options;
  const element = useElement<HTMLElement>();

  watch(
    element.el,
    (el, _prev, onCleanup) => {
      if (!el || !toast)
        return;
      const unregister = toast.registerTitle();
      onCleanup(unregister);
    },
    { immediate: true, flush: 'sync' },
  );

  const title = definePart(() => ({
    id: toast?.titleId.value,
    'data-primitives-toast-title': '',
  }), element.setRef);

  return {
    element: element.el,
    parts: { title },
  };
}

export type UseToastTitleReturn = ReturnType<typeof useToastTitle>;

export interface UseToastDescriptionOptions {
  toast?: Pick<UseToastReturn, 'descriptionId' | 'registerDescription'> | null;
}

export function useToastDescription(options: UseToastDescriptionOptions = {}) {
  const { toast } = options;
  const element = useElement<HTMLElement>();

  watch(
    element.el,
    (el, _prev, onCleanup) => {
      if (!el || !toast)
        return;
      const unregister = toast.registerDescription();
      onCleanup(unregister);
    },
    { immediate: true, flush: 'sync' },
  );

  const description = definePart(() => ({
    id: toast?.descriptionId.value,
    'data-primitives-toast-description': '',
  }), element.setRef);

  return {
    element: element.el,
    parts: { description },
  };
}

export type UseToastDescriptionReturn = ReturnType<typeof useToastDescription>;

export interface UseToastActionOptions {
  toast?: Pick<UseToastReturn, 'close'> | null;
  /** Required accessible description announced by screen readers in place of button text. */
  altText: MaybeRefOrGetter<string>;
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

export function useToastAction(options: UseToastActionOptions) {
  const initialAlt = toValue(options.altText);
  if (!initialAlt)
    throw new Error('Missing required prop `altText` on `ToastAction`.');

  const element = useElement<HTMLElement>();
  const altText = computed<string>(() => {
    const raw = toValue(options.altText);
    if (!raw)
      throw new Error('Missing required prop `altText` on `ToastAction`.');
    return raw;
  });

  const isButtonHost = computed<boolean>(() => {
    const el = element.el.value;
    if (el)
      return el.tagName === 'BUTTON';
    return toValue(options.nativeButton) !== false;
  });

  const action = definePart(() => ({
    type: isButtonHost.value ? ('button' as const) : undefined,
    'aria-label': altText.value,
    'data-primitives-toast-action': '',
    [ANNOUNCE_EXCLUDE_ATTR]: '',
    [ANNOUNCE_ALT_ATTR]: altText.value,
    onClick: (event: MouseEvent) => {
      if (!event.defaultPrevented)
        options.toast?.close('action', 'user', event);
    },
  }), element.setRef);

  return {
    altText,
    element: element.el,
    parts: { action },
  };
}

export type UseToastActionReturn = ReturnType<typeof useToastAction>;

export interface UseToastCloseOptions {
  toast: Pick<UseToastReturn, 'close'>;
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

export function useToastClose(options: UseToastCloseOptions) {
  const { toast } = options;
  const element = useElement<HTMLElement>();

  const isButtonHost = computed<boolean>(() => {
    const el = element.el.value;
    if (el)
      return el.tagName === 'BUTTON';
    return toValue(options.nativeButton) !== false;
  });

  const close = definePart(() => ({
    type: isButtonHost.value ? ('button' as const) : undefined,
    'data-primitives-toast-close': '',
    [ANNOUNCE_EXCLUDE_ATTR]: '',
    onClick: (event: MouseEvent) => {
      if (!event.defaultPrevented)
        toast.close('close', 'user', event);
    },
  }), element.setRef);

  return {
    element: element.el,
    parts: { close },
  };
}

export type UseToastCloseReturn = ReturnType<typeof useToastClose>;

export interface UseToastAnnounceExcludeOptions {
  altText?: MaybeRefOrGetter<string | undefined>;
}

export function useToastAnnounceExclude(options: UseToastAnnounceExcludeOptions = {}) {
  const element = useElement<HTMLElement>();

  const exclude = definePart(() => ({
    [ANNOUNCE_EXCLUDE_ATTR]: '',
    [ANNOUNCE_ALT_ATTR]: toValue(options.altText) || undefined,
  }), element.setRef);

  return {
    element: element.el,
    parts: { exclude },
  };
}

export type UseToastAnnounceExcludeReturn = ReturnType<typeof useToastAnnounceExclude>;

export interface UseToastAnnounceOptions {
  provider: Pick<UseToastProviderReturn, 'label'>;
  ariaLive?: MaybeRefOrGetter<'assertive' | 'polite' | undefined>;
}

export function useToastAnnounce(options: UseToastAnnounceOptions) {
  const element = useElement<HTMLElement>();
  const rendered = shallowRef(false);

  if (isClient) {
    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        rendered.value = true;
      });
    });
    const fallback = setTimeout(() => {
      rendered.value = true;
    }, 1000);

    onScopeDispose(() => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      clearTimeout(fallback);
    });
  }

  const announce = definePart(() => ({
    role: 'status' as const,
    'aria-live': toValue(options.ariaLive) ?? 'polite',
    'aria-atomic': true,
    'data-primitives-toast-announce': '',
    [ANNOUNCE_EXCLUDE_ATTR]: '',
    style: HIDDEN_STYLE,
  }), element.setRef);

  return {
    label: options.provider.label,
    rendered,
    element: element.el,
    parts: { announce },
  };
}

export type UseToastAnnounceReturn = ReturnType<typeof useToastAnnounce>;
