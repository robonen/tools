import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { SelectionBehavior, SelectionBy } from '../../../core/behaviors/useListSelection';
import { getAccessibleName } from '@robonen/platform/browsers';
import { useId, useKeymap } from '@robonen/vue';
import { computed, nextTick, shallowRef, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { toFormValue } from '../../../core/behaviors/useFormControl';
import { useCollection } from '../../../core/behaviors/useCollection';
import { useListSelection } from '../../../core/behaviors/useListSelection';
import { useTypeahead } from '../../../core/behaviors/useTypeahead';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';

export type ListboxChangeReason = 'press' | 'keyboard';
export type ListboxOrientation = 'vertical' | 'horizontal';

export interface UseListboxOptions<V = unknown> {
  /** The controlled selection (an array when `multiple`); a writable ref is written back. */
  modelValue?: MaybeRefOrGetter<V | V[] | undefined>;
  defaultValue?: V | V[];
  multiple?: MaybeRefOrGetter<boolean | undefined>;
  /** How values are compared: a property key, or a function. @default deep equality */
  by?: SelectionBy<V>;
  /**
   * `'toggle'`: a click toggles the option. `'replace'`: a click selects
   * only that option; in multiple mode Ctrl/Cmd+click toggles and Shift
   * selects a range.
   *
   * @default 'toggle'
   */
  selectionBehavior?: MaybeRefOrGetter<SelectionBehavior | undefined>;
  /** @default 'vertical' */
  orientation?: MaybeRefOrGetter<ListboxOrientation | undefined>;
  /** Reading direction for horizontal arrows. @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: MaybeRefOrGetter<'ltr' | 'rtl' | undefined>;
  /** Wrap arrow navigation at the ends. @default false */
  loop?: MaybeRefOrGetter<boolean | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Highlight the option under the pointer. */
  highlightOnHover?: MaybeRefOrGetter<boolean | undefined>;
  /** Form field name; each selected value is submitted under it. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** The id of a `<form>` elsewhere on the page. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** Key bindings for moving the highlight, on top of the arrows, Home/End and PageUp/PageDown. */
  keymap?: MaybeRefOrGetter<Keymap<RovingAction> | undefined>;
  /** The base of the option ids. */
  id?: MaybeRefOrGetter<string | undefined>;
  onBeforeChange?: (value: V | V[] | undefined, details: ChangeDetails<ListboxChangeReason>) => void;
  onChange?: (value: V | V[] | undefined, details: ChangeDetails<ListboxChangeReason>) => void;
  /** The highlighted option changed (`undefined`: none). */
  onHighlight?: (value: V | undefined) => void;
}

/** What an option registers in the collection: its typeahead text and its id. */
export interface ListboxOptionData {
  text: () => string;
  id: () => string;
}

const KEYMAP: Keymap<RovingAction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  Home: 'first',
  End: 'last',
  PageUp: 'first',
  PageDown: 'last',
  // With Shift the same moves extend the selection (multiple replace mode).
  'Shift+ArrowLeft': 'left',
  'Shift+ArrowRight': 'right',
  'Shift+ArrowUp': 'up',
  'Shift+ArrowDown': 'down',
  'Shift+Home': 'first',
  'Shift+End': 'last',
  'Shift+PageUp': 'first',
  'Shift+PageDown': 'last',
};

/**
 * A list of options to choose one or several of (WAI-ARIA listbox). Focus
 * stays on the list (or a filter input) and the highlighted option is
 * announced with `aria-activedescendant`: arrows, Home/End and
 * PageUp/PageDown move the highlight, typing jumps to an option by its text,
 * Enter and Space select, Ctrl/Cmd+A selects all in multiple mode, and
 * Shift+arrows extend the selection in multiple `replace` mode. Options,
 * groups and the filter join it with `useListboxOption`, `useListboxGroup`
 * and `useListboxFilter`.
 *
 * @example
 * const listbox = useListbox({ modelValue: fruit });
 * const apple = useListboxOption({ listbox, value: 'apple' });
 */
export function useListbox<V = unknown>(options: UseListboxOptions<V> = {}) {
  const selection = useListSelection<V, ListboxChangeReason>({
    modelValue: options.modelValue,
    defaultValue: options.defaultValue,
    multiple: options.multiple,
    by: options.by,
    behavior: options.selectionBehavior,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const collection = useCollection<V, ListboxOptionData>();
  const typeahead = useTypeahead<V>({
    items: () => collection.enabledKeys(),
    text: value => collection.find(value)?.data.text() ?? '',
  });

  const orientation = computed<ListboxOrientation>(() => toValue(options.orientation) ?? 'vertical');
  const dir = useDirection(() => toValue(options.dir));
  const disabled = computed(() => toValue(options.disabled) === true);
  const baseId = useId(() => toValue(options.id), 'listbox');
  const listElement = useElement<HTMLElement>();

  /** The highlighted option's value. */
  const highlighted = shallowRef<V>();
  /** Where a Shift range starts (multiple replace mode). */
  let anchor: V | undefined;
  /** Whether a filter input owns keyboard focus. */
  const filtered = shallowRef(false);
  /** IME composition in progress (Safari sends Enter right after it ends, hence the tick). */
  let composing = false;
  const onCompositionStart = () => {
    composing = true;
  };
  const onCompositionEnd = () => {
    void nextTick(() => {
      composing = false;
    });
  };

  const { resolve } = useKeymap<RovingAction>(KEYMAP, () => toValue(options.keymap));

  const optionId = (value: V) => collection.find(value)?.data.id();

  function highlight(value: V | undefined, scroll = true) {
    if (Object.is(highlighted.value, value))
      return;

    highlighted.value = value;
    options.onHighlight?.(value);

    if (scroll && value !== undefined)
      collection.find(value)?.element?.scrollIntoView?.({ block: 'nearest' });
  }

  /** Selects an option the way a click does; Shift extends a range, the modifier key toggles (multiple replace mode). */
  function selectOption(value: V, details?: ChangeInit<ListboxChangeReason>, modifiers: { shift?: boolean; toggle?: boolean } = {}): boolean {
    if (disabled.value || collection.find(value)?.disabled)
      return false;

    highlight(value, false);

    if (selection.multiple.value && selection.behavior.value === 'replace' && modifiers.shift && anchor !== undefined)
      return selection.selectRange(collection.enabledKeys(), anchor, value, details);

    anchor = value;
    return selection.select(value, details, modifiers.toggle);
  }

  function stepOf(action: RovingAction): -1 | 1 | 'first' | 'last' | undefined {
    if (action === 'first' || action === 'last')
      return action;

    const horizontal = action === 'left' || action === 'right';

    if (horizontal !== (orientation.value === 'horizontal'))
      return undefined;

    if (horizontal) {
      const forward = action === 'right';
      return (dir.value === 'rtl' ? !forward : forward) ? 1 : -1;
    }

    return action === 'down' ? 1 : -1;
  }

  function move(step: -1 | 1 | 'first' | 'last'): V | undefined {
    const keys = collection.enabledKeys();

    if (keys.length === 0)
      return undefined;

    if (step === 'first')
      return keys[0];

    if (step === 'last')
      return keys.at(-1);

    const index = highlighted.value === undefined ? -1 : keys.findIndex(key => selection.same(key, highlighted.value as V));

    if (index === -1)
      return step === 1 ? keys[0] : keys.at(-1);

    let next = index + step;

    if (next < 0 || next >= keys.length) {
      if (toValue(options.loop) !== true)
        return keys[index];

      next = (next + keys.length) % keys.length;
    }

    return keys[next];
  }

  /** Highlights the first selected option, else the first enabled one (focus entering the list). */
  function highlightEntry() {
    const current = highlighted.value;

    if (current !== undefined && collection.enabledKeys().some(key => selection.same(key, current)))
      return;

    const keys = collection.enabledKeys();
    highlight(keys.find(key => selection.isSelected(key)) ?? keys[0]);
  }

  /**
   * Keyboard handling for the element that has focus (the list, or a filter
   * input with `fromInput`, where Space and typeahead belong to typing).
   * Returns whether it handled the key.
   */
  function onKeydown(event: KeyboardEvent, fromInput = false): boolean {
    if (disabled.value || event.isComposing || composing)
      return false;

    const action = resolve(event);
    const step = action && stepOf(action);

    if (step !== undefined) {
      event.preventDefault();
      const next = move(step);

      if (next !== undefined) {
        highlight(next);

        if (event.shiftKey && selection.multiple.value && selection.behavior.value === 'replace')
          selectOption(next, { reason: 'keyboard', source: 'user', event }, { shift: true });
      }

      return true;
    }

    if (event.key === 'Enter' || (event.key === ' ' && !fromInput)) {
      if (highlighted.value === undefined)
        return false;

      event.preventDefault();
      selectOption(highlighted.value, { reason: 'keyboard', source: 'user', event }, { toggle: event.key === ' ' || event.ctrlKey || event.metaKey });
      return true;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a' && selection.multiple.value && !fromInput) {
      event.preventDefault();
      selection.set(collection.enabledKeys(), { reason: 'keyboard', source: 'user', event });
      return true;
    }

    if (!fromInput && typeahead.isTypeaheadKey(event)) {
      const match = typeahead.type(event.key, highlighted.value);

      if (match !== undefined)
        highlight(match);

      return match !== undefined;
    }

    return false;
  }

  const list = definePart(() => {
    const active = highlighted.value === undefined ? undefined : optionId(highlighted.value);

    return {
      id: `${baseId.value}-list`,
      role: 'listbox',
      // With a filter input, it has focus and points at the highlight; the list leaves Tab to it.
      tabindex: filtered.value ? -1 : (disabled.value ? -1 : 0),
      'aria-activedescendant': filtered.value ? undefined : active,
      'aria-multiselectable': selection.multiple.value || undefined,
      'aria-orientation': orientation.value,
      'aria-disabled': disabled.value || undefined,
      'data-orientation': orientation.value,
      'data-disabled': disabled.value ? '' : undefined,
      onKeydown: (event: KeyboardEvent) => {
        onKeydown(event);
      },
      onFocus: () => {
        highlightEntry();
      },
      onCompositionstart: onCompositionStart,
      onCompositionend: onCompositionEnd,
    };
  }, listElement.setRef);

  const root = definePart(() => ({
    dir: dir.value,
    'data-disabled': disabled.value ? '' : undefined,
  }));

  /** One hidden input per selected value, for forms. */
  const inputs = computed(() => {
    const name = toValue(options.name);

    if (!name)
      return [];

    return selection.values.value.map(value => ({
      type: 'hidden',
      name,
      value: toFormValue(value),
      form: toValue(options.form),
      disabled: disabled.value || undefined,
    }));
  });

  useAgentDescriptor({
    kind: 'listbox',
    element: () => listElement.el.value,
    state: () => ({ value: selection.value.value }),
    disabled: () => disabled.value,
    items: () => collection.items().map(item => ({
      value: item.key,
      label: item.element ? getAccessibleName(item.element) : item.data.text(),
      disabled: item.disabled,
    })),
    actions: {
      setValue: (value: V) => selection.multiple.value
        ? selection.set(Array.isArray(value) ? value : [value], { reason: 'press', source: 'agent' })
        : selectOption(value, { reason: 'press', source: 'agent' }),
    },
  });

  return {
    /** The selection: a value, or an array when `multiple`. */
    value: selection.value,
    values: selection.values,
    multiple: selection.multiple,
    disabled,
    orientation,
    /** The highlighted option's value. */
    highlighted,
    /** The list element once bound. */
    listElement: listElement.el,
    listId: computed(() => `${baseId.value}-list`),
    baseId,
    collection,
    inputs,
    filtered,
    isSelected: selection.isSelected,
    same: selection.same,
    select: selectOption,
    /** Replaces the selection. */
    set: selection.set,
    highlight,
    highlightEntry,
    /** Highlights the first enabled option (after the filter changed the list). */
    highlightFirst: () => highlight(collection.enabledKeys()[0]),
    onKeydown,
    onCompositionStart,
    onCompositionEnd,
    highlightOnHover: () => toValue(options.highlightOnHover) === true,
    parts: { root, list },
  };
}

export type UseListboxReturn<V = unknown> = ReturnType<typeof useListbox<V>>;
