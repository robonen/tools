import type { CommandMembership } from './useCommand';
import { computed, onScopeDispose, watch } from 'vue';
import { definePart, useElement } from '../../../core/parts';

export interface UseCommandListOptions {
  /** The command palette whose items this list renders (`useCommand`). */
  command: CommandMembership;
}

/**
 * Scrollable option container for a `useCommand` palette: publishes
 * `--primitives-command-list-height` for smooth animated height changes,
 * switches cleanly from `role="listbox"` to `role="region"` when empty/loading
 * messages replace all visible options, and accepts direct keyboard focus when
 * no `CommandInput` is mounted.
 */
export function useCommandList(options: UseCommandListOptions) {
  const { command } = options;
  const element = useElement<HTMLElement>();

  watch(element.el, (el) => {
    command.listElement.value = el;
  }, { immediate: true, flush: 'sync' });

  onScopeDispose(() => {
    if (command.listElement.value === element.el.value)
      command.listElement.value = null;
  });

  watch(
    () => [element.el.value, command.filteredCount.value] as const,
    ([list], _prev, onCleanup) => {
      if (!list)
        return;

      let ro: ResizeObserver | undefined;
      let observedSizer: Element | null = null;

      const syncSizerAndHeight = () => {
        const single = list.children.length === 1 ? (list.firstElementChild as HTMLElement | null) : null;
        if (ro && single !== observedSizer) {
          if (observedSizer)
            ro.unobserve(observedSizer);
          observedSizer = single;
          if (single)
            ro.observe(single);
        }
        const height = single ? single.offsetHeight : list.scrollHeight;
        list.style.setProperty('--primitives-command-list-height', `${height}px`);
      };

      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(syncSizerAndHeight);
        ro.observe(list);
      }

      syncSizerAndHeight();

      let mo: MutationObserver | undefined;
      if (typeof MutationObserver !== 'undefined') {
        mo = new MutationObserver(syncSizerAndHeight);
        mo.observe(list, { childList: true });
      }

      onCleanup(() => {
        ro?.disconnect();
        mo?.disconnect();
      });
    },
    { immediate: true, flush: 'post' },
  );

  const isStatusRegion = computed(() =>
    !command.hasVisibleOptions.value && (command.emptyVisibleCount.value > 0 || command.loadingCount.value > 0));

  const list = definePart(() => ({
    id: command.listId.value,
    role: isStatusRegion.value ? 'region' : 'listbox',
    'aria-label': command.label.value,
    'aria-multiselectable': !isStatusRegion.value && command.multiple.value ? true : undefined,
    'aria-busy': command.loadingCount.value > 0 ? 'true' : undefined,
    tabindex: command.hasInput.value ? undefined : (command.disabled.value ? -1 : 0),
    'aria-activedescendant': command.hasInput.value || isStatusRegion.value ? undefined : command.activeOptionId.value,
    'data-primitives-command-list': '',
    onKeydown: (event: KeyboardEvent) => {
      if (!command.hasInput.value)
        command.onKeydown(event, false);
    },
    onCompositionstart: command.onCompositionStart,
    onCompositionend: command.onCompositionEnd,
  }), element.setRef);

  return {
    element: element.el,
    parts: { list },
  };
}

export type UseCommandListReturn = ReturnType<typeof useCommandList>;
