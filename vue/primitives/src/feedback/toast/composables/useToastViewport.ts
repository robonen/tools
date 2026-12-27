import type { MaybeRefOrGetter } from 'vue';
import type { UseToastProviderReturn } from './useToastProvider';
import { focusFirst, getActiveElement, getTabbableCandidates } from '@robonen/platform/browsers';
import { computed, toValue, watch } from 'vue';
import { dismissableLayerStack } from '../../../core/behaviors/dismissableStack';
import { definePart, useElement } from '../../../core/parts';
import { VIEWPORT_PAUSE, VIEWPORT_RESUME } from './utils';

const DEFAULT_HOTKEY = ['F8'];

export interface UseToastViewportOptions {
  /** Owning `useToastProvider` instance. */
  provider: UseToastProviderReturn;
  /**
   * Accessible label overriding `provider.label`. Replaces `{hotkey}` with the
   * formatted shortcut, or accepts `(hotkey) => string`.
   */
  label?: MaybeRefOrGetter<string | ((hotkey: string) => string) | undefined>;
  /** Keyboard shortcut focusing the viewport (`[]` disables). @default ['F8'] */
  hotkey?: MaybeRefOrGetter<string[] | undefined>;
}

/**
 * Landmark region (`role="region"`, default `<div>`) hosting active toasts:
 * registers as a `dismissableLayerStack` branch so interacting with toasts does
 * not close open popovers/dialogs, pauses timers on hover/focus/window-blur,
 * focuses on `hotkey`, and reverses `Tab` order newest-to-oldest.
 */
export function useToastViewport(options: UseToastViewportOptions) {
  const { provider } = options;
  const element = useElement<HTMLElement>();

  const hotkey = computed<string[]>(() => toValue(options.hotkey) ?? DEFAULT_HOTKEY);
  const hasToasts = computed<boolean>(() => provider.toastCount.value > 0);

  const hotkeyMessage = computed<string>(() =>
    hotkey.value.join('+').replaceAll('Key', '').replaceAll('Digit', ''));

  const viewportLabel = computed<string>(() => {
    const base = toValue(options.label) ?? provider.label.value;
    if (typeof base === 'function')
      return base(hotkeyMessage.value);
    return base.replace('{hotkey}', hotkeyMessage.value);
  });

  function dispatchPause(): void {
    if (provider.isClosePausedRef.value)
      return;
    provider.isClosePausedRef.value = true;
    element.el.value?.dispatchEvent(new CustomEvent(VIEWPORT_PAUSE, { bubbles: true }));
  }

  function dispatchResume(): void {
    if (!provider.isClosePausedRef.value)
      return;
    provider.isClosePausedRef.value = false;
    element.el.value?.dispatchEvent(new CustomEvent(VIEWPORT_RESUME, { bubbles: true }));
  }

  function handlePointerEnter(): void {
    dispatchPause();
  }

  function handlePointerLeave(): void {
    const el = element.el.value;
    if (el?.contains(getActiveElement()))
      return;
    dispatchResume();
  }

  function handleFocusIn(): void {
    dispatchPause();
  }

  function handleFocusOut(event: FocusEvent): void {
    const el = element.el.value;
    if (el?.contains(event.relatedTarget as Node | null))
      return;
    dispatchResume();
  }

  function getSortedTabbableCandidates(direction: 'forwards' | 'backwards'): HTMLElement[] {
    const toastNodes = provider.collection
      .items()
      .map(item => item.element)
      .filter((el): el is HTMLElement => el !== null);

    const perToast = toastNodes.map((node) => {
      const candidates = [node, ...getTabbableCandidates(node)];
      return direction === 'forwards' ? candidates : candidates.reverse();
    });
    return (direction === 'forwards' ? perToast.reverse() : perToast).flat();
  }

  function handleKeyDown(event: KeyboardEvent): void {
    const el = element.el.value;
    if (!el)
      return;

    const isModifier = event.altKey || event.ctrlKey || event.metaKey;
    if (event.key !== 'Tab' || isModifier)
      return;

    const focused = getActiveElement();
    const isTabbingBackwards = event.shiftKey;
    if (event.target === el && isTabbingBackwards)
      return;

    const direction = isTabbingBackwards ? 'backwards' : 'forwards';
    const sorted = getSortedTabbableCandidates(direction);
    if (sorted.length === 0)
      return;

    const index = focused ? sorted.indexOf(focused) : -1;
    if (focusFirst(sorted.slice(index + 1))) {
      event.preventDefault();
    }
    else if (isTabbingBackwards) {
      // Park focus at the leading viewport container so native Shift+Tab exits before it without looping.
      if (focused !== el)
        el.focus();
    }
    else {
      // Park focus at the last DOM tabbable inside the viewport so native Tab exits after it without looping.
      const lastDom = getTabbableCandidates(el).at(-1);
      if (lastDom && focused !== lastDom)
        lastDom.focus();
    }
  }

  // Register viewport element on provider, as a dismissable branch, and attach
  // global hotkey + window blur/focus listeners only while mounted in DOM.
  watch(
    element.el,
    (el, _prev, onCleanup) => {
      provider.onViewportChange(el);
      if (!el)
        return;

      dismissableLayerStack.addBranch(el);

      const doc = el.ownerDocument;
      const win = doc.defaultView;

      const onGlobalKeyDown = (event: KeyboardEvent) => {
        const keys = hotkey.value;
        if (!keys || keys.length === 0)
          return;
        const matched = keys.every((key) => {
          if (key === event.key || key === event.code)
            return true;
          if (key === 'altKey')
            return event.altKey;
          if (key === 'ctrlKey')
            return event.ctrlKey;
          if (key === 'shiftKey')
            return event.shiftKey;
          if (key === 'metaKey')
            return event.metaKey;
          return false;
        });
        if (matched) {
          event.preventDefault();
          el.focus();
        }
      };

      const onWindowBlur = () => {
        dispatchPause();
      };

      const onWindowFocus = () => {
        if (el.contains(getActiveElement()))
          return;
        dispatchResume();
      };

      doc.addEventListener('keydown', onGlobalKeyDown);
      win?.addEventListener('blur', onWindowBlur);
      win?.addEventListener('focus', onWindowFocus);

      onCleanup(() => {
        doc.removeEventListener('keydown', onGlobalKeyDown);
        win?.removeEventListener('blur', onWindowBlur);
        win?.removeEventListener('focus', onWindowFocus);
        dismissableLayerStack.removeBranch(el);
        if (provider.viewportElement.value === el)
          provider.onViewportChange(null);
      });
    },
    { immediate: true, flush: 'post' },
  );

  const viewportStyle = computed(() =>
    hasToasts.value ? undefined : ({ pointerEvents: 'none' as const }));

  const viewport = definePart(() => ({
    role: 'region' as const,
    'aria-label': viewportLabel.value,
    tabindex: -1,
    'data-primitives-toast-viewport': '',
    style: viewportStyle.value,
    onPointerenter: handlePointerEnter,
    onPointermove: handlePointerEnter,
    onPointerleave: handlePointerLeave,
    onFocusin: handleFocusIn,
    onFocusout: handleFocusOut,
    onKeydown: handleKeyDown,
  }), element.setRef);

  return {
    hasToasts,
    hotkeyMessage,
    viewportLabel,
    element: element.el,
    focusForwards: () => focusFirst(getSortedTabbableCandidates('forwards')),
    focusBackwards: () => focusFirst(getSortedTabbableCandidates('backwards')),
    parts: { viewport },
  };
}

export type UseToastViewportReturn = ReturnType<typeof useToastViewport>;
