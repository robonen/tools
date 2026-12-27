import type { MaybeRefOrGetter } from 'vue';
import type { UseAccordionReturn } from './useAccordion';
import { useId } from '@robonen/vue';
import { computed, toValue } from 'vue';
import { definePart } from '../../../core/parts';
import { useCollapsible } from '../../collapsible/composables/useCollapsible';

/** What an item needs from its accordion (`useAccordion`). */
export type AccordionMembership = Pick<UseAccordionReturn, 'values' | 'collapsible' | 'disabled' | 'orientation' | 'unmountOnHide' | 'setItemOpen' | 'roving'>;

export interface UseAccordionItemOptions {
  /** The accordion it belongs to (`useAccordion`). */
  accordion: AccordionMembership;
  /** Its value, unique in the accordion. */
  value: MaybeRefOrGetter<string>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Overrides the accordion's `unmountOnHide` for this item. */
  unmountOnHide?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * One section of an accordion: a `useCollapsible` whose open state is the
 * accordion's. Parts: `item`, `header` (a heading around the trigger),
 * `trigger` (`aria-disabled` while it cannot close its open panel), and
 * `content` (a `region` named by the trigger, with
 * `--accordion-content-height`/`-width` for CSS animations). Render the
 * content while `rendered` is true.
 *
 * @example
 * const { rendered, parts: { header, trigger, content } } = useAccordionItem({ accordion, value: 'shipping' });
 */
export function useAccordionItem(options: UseAccordionItemOptions) {
  const { accordion } = options;
  const value = computed(() => toValue(options.value));
  const triggerId = useId(undefined, 'accordion-trigger');
  const open = computed(() => accordion.values.value.includes(value.value));

  const collapsible = useCollapsible({
    open,
    disabled: () => accordion.disabled.value || toValue(options.disabled) === true,
    unmountOnHide: () => toValue(options.unmountOnHide) ?? accordion.unmountOnHide.value,
    varName: 'accordion',
    onBeforeChange: (next, details) => {
      if (!next && !accordion.collapsible.value)
        details.cancel();
    },
    onChange: (next, details) => {
      accordion.setItemOpen(value.value, next, { reason: details.reason === 'api' ? undefined : details.reason, source: details.source, event: details.event });
    },
  });

  const { disabled } = collapsible;
  /** Open, and the accordion does not let it close. */
  const locked = computed(() => open.value && !accordion.collapsible.value);

  const stop = accordion.roving.item({ key: () => value.value, disabled: () => disabled.value });

  const state = () => ({
    'data-state': open.value ? 'open' : 'closed',
    'data-disabled': disabled.value ? '' : undefined,
    'data-orientation': accordion.orientation.value,
  });

  const item = definePart(() => ({ ...collapsible.parts.root.value, ...state() }));
  const header = definePart(() => state());

  // A stable setter: a new function per render would unbind and rebind the element each time.
  const setTriggerRef = (el: unknown) => {
    (collapsible.parts.trigger.value.ref as (el: unknown) => void)(el);
    stop.ref(el);
  };

  const trigger = definePart(() => {
    const own = collapsible.parts.trigger.value;
    const keydown = own.onKeydown as ((event: KeyboardEvent) => void) | undefined;

    return {
      ...own,
      ...state(),
      id: triggerId.value,
      'aria-disabled': locked.value || own['aria-disabled'] ? true : undefined,
      onKeydown: (event: KeyboardEvent) => {
        if (!stop.onKeydown(event))
          keydown?.(event);
      },
      onFocus: stop.onFocus,
      onBlur: stop.onBlur,
    };
  }, setTriggerRef);

  const content = definePart(() => ({
    ...collapsible.parts.content.value,
    ...state(),
    role: 'region',
    'aria-labelledby': triggerId.value,
  }));

  return {
    value,
    open,
    disabled,
    /** Whether the content is in the page (open, leaving, or kept by `unmountOnHide: false`). */
    rendered: collapsible.rendered,
    size: collapsible.size,
    triggerElement: collapsible.triggerElement,
    contentElement: collapsible.contentElement,
    /** Opens or closes it (through the accordion's rules). */
    setOpen: collapsible.setOpen,
    toggle: collapsible.toggle,
    parts: { item, header, trigger, content },
  };
}

export type UseAccordionItemReturn = ReturnType<typeof useAccordionItem>;
