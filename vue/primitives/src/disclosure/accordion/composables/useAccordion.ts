import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { CollapsibleChangeReason } from '../../collapsible/composables/useCollapsible';
import { useControllable } from '@robonen/vue';
import { computed, isReadonly, isRef, toValue } from 'vue';
import { useRovingFocus } from '../../../core/behaviors/useRovingFocus';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';

export type AccordionType = 'single' | 'multiple';
export type AccordionValue = string | string[] | undefined;
export type AccordionChangeReason = CollapsibleChangeReason;

const asList = (value: AccordionValue): string[] => (value === undefined ? [] : (Array.isArray(value) ? value : [value]));

export interface UseAccordionOptions {
  /** The controlled open item(s): a value (single) or a list (multiple); a writable ref is written back. */
  modelValue?: MaybeRefOrGetter<AccordionValue>;
  /** The initially open item(s) while uncontrolled. */
  defaultValue?: AccordionValue;
  /** One open item, or any number. @default from the value's shape: a list is `'multiple'` */
  type?: MaybeRefOrGetter<AccordionType | undefined>;
  /** Single: the open item can be closed too, leaving none. */
  collapsible?: MaybeRefOrGetter<boolean | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Which arrow keys move between the triggers. @default 'vertical' */
  orientation?: MaybeRefOrGetter<'horizontal' | 'vertical' | undefined>;
  /** @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: MaybeRefOrGetter<'ltr' | 'rtl' | undefined>;
  /** The arrows wrap around. @default true */
  loop?: MaybeRefOrGetter<boolean | undefined>;
  /** Unmount closed content (`false`: keep it as `hidden="until-found"`); items can override. @default true */
  unmountOnHide?: MaybeRefOrGetter<boolean | undefined>;
  /** Extra key bindings for the triggers; `null` removes one. */
  keymap?: MaybeRefOrGetter<Keymap<RovingAction> | undefined>;
  onBeforeChange?: (value: AccordionValue, details: ChangeDetails<AccordionChangeReason>) => void;
  onChange?: (value: AccordionValue, details: ChangeDetails<AccordionChangeReason>) => void;
}

/**
 * Stacked sections whose headers show and hide their panels (WAI-ARIA
 * accordion). Holds which items are open: one (`single`; `collapsible` lets it
 * close too) or any (`multiple`). The triggers stay in the tab order; arrows,
 * Home and End move between them. Each item is a `useAccordionItem`, built on
 * `useCollapsible`. Returns the open `values`, `isOpen`, `setItemOpen`,
 * `toggle`, and the `root` part.
 *
 * @example
 * const accordion = useAccordion({ defaultValue: 'shipping', collapsible: true });
 */
export function useAccordion(options: UseAccordionOptions = {}) {
  const element = useElement<HTMLElement>();
  const orientation = computed(() => toValue(options.orientation) ?? 'vertical');
  const dir = useDirection(() => toValue(options.dir));
  const disabled = computed(() => toValue(options.disabled) === true);
  const unmountOnHide = computed(() => toValue(options.unmountOnHide) !== false);

  const source = options.modelValue;
  const writable = isRef(source) && !isReadonly(source) ? source as Ref<AccordionValue> : undefined;

  const model = useControllable<AccordionValue, AccordionChangeReason>({
    value: source,
    defaultValue: options.defaultValue,
    equals: (a, b) => {
      const x = asList(a);
      const y = asList(b);
      return Array.isArray(a) === Array.isArray(b) && x.length === y.length && x.every((value, i) => value === y[i]);
    },
    onBeforeChange: options.onBeforeChange,
    onChange: (value, details) => {
      if (writable)
        writable.value = value;

      options.onChange?.(value, details);
    },
  });

  const type = computed<AccordionType>(() => toValue(options.type) ?? (Array.isArray(model.value.value) ? 'multiple' : 'single'));
  const multiple = computed(() => type.value === 'multiple');
  /** Single without `collapsible`: the open item cannot be closed. */
  const collapsible = computed(() => multiple.value || toValue(options.collapsible) === true);

  /** The open items' values. */
  const values = computed(() => asList(model.value.value));
  const isOpen = (value: string) => values.value.includes(value);

  /** Opens or closes the item `value`. Returns whether anything changed. */
  function setItemOpen(value: string, open: boolean, details?: ChangeInit<AccordionChangeReason>): boolean {
    if (disabled.value || isOpen(value) === open || (!open && !collapsible.value))
      return false;

    let next: AccordionValue;

    if (multiple.value)
      next = open ? [...values.value, value] : values.value.filter(other => other !== value);
    else
      next = open ? value : undefined;

    return model.set(next, details);
  }

  const toggle = (value: string, details?: ChangeInit<AccordionChangeReason>) => setItemOpen(value, !isOpen(value), details);

  const roving = useRovingFocus<string>({
    orientation,
    dir,
    loop: () => toValue(options.loop) !== false,
    disabled,
    keymap: () => toValue(options.keymap),
  });

  const root = definePart(() => ({
    'data-orientation': orientation.value,
    'data-disabled': disabled.value ? '' : undefined,
  }), element.setRef);

  return {
    /** The open item(s), as given: a value, a list, or `undefined`. */
    value: model.value,
    values,
    type,
    multiple,
    collapsible,
    disabled,
    orientation,
    dir,
    unmountOnHide,
    /** The root element once bound. */
    element: element.el,
    isOpen,
    setItemOpen,
    toggle,
    roving,
    parts: { root },
  };
}

export type UseAccordionReturn = ReturnType<typeof useAccordion>;
