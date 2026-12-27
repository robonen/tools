import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { SelectionBehavior, SelectionBy } from '../../../core/behaviors/useListSelection';
import type { Direction } from '../../../utilities/config-provider';
import { useControllable, useEventListener, useId } from '@robonen/vue';
import { computed, shallowRef, toValue, triggerRef, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { HIDDEN_STYLE, toFormValue } from '../../../core/behaviors/useFormControl';
import { useListSelection } from '../../../core/behaviors/useListSelection';
import { definePart, useElement } from '../../../core/parts';
import { usePopper } from '../../../overlays/popper/composables/usePopper';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { useIsUsingKeyboard } from '../../../core/behaviors/useIsUsingKeyboard';

export type SelectAcceptableValue = string | number | boolean | Record<string, unknown> | null;
export type SelectValueChangeReason = 'select' | 'keyboard' | 'autofill' | 'reset';
export type SelectOpenChangeReason = 'trigger' | 'select' | 'keyboard' | 'escape' | 'outside';

export interface SelectOptionItem<V = unknown> {
  value: V;
  label: string;
  disabled?: boolean;
}

export interface SelectOptionGroup<V = unknown> {
  label?: string;
  items: ReadonlyArray<SelectOptionInput<V>>;
}

export type SelectOptionInput<V = unknown> = SelectOptionItem<V> | SelectOptionGroup<V> | V;

export interface RegisteredSelectOption<V = unknown> {
  id: string;
  value: () => V;
  label: () => string;
  disabled: () => boolean;
}

export interface FormSelectOption<V = unknown> {
  serialized: string;
  label: string;
  selected: boolean;
  disabled: boolean;
  raw: V;
}

export interface UseSelectOptions<V = string> {
  /** Controlled selected value (`v-model`): a value, or `V[]` when `multiple` is true. */
  modelValue?: MaybeRefOrGetter<V | V[] | undefined>;
  /** Initial uncontrolled value. */
  defaultValue?: V | V[];
  /** Allow selecting multiple options (`modelValue` becomes `V[]` and stays open on select). @default false */
  multiple?: MaybeRefOrGetter<boolean | undefined>;
  /** How values are compared: a property key or comparator. @default deep equality */
  by?: SelectionBy<V>;
  /** Selection behavior (`'replace'` by default for single, `'toggle'` for `multiple`). */
  selectionBehavior?: MaybeRefOrGetter<SelectionBehavior | undefined>;
  /** Controlled open state (`v-model:open`). */
  open?: MaybeRefOrGetter<boolean | undefined>;
  /** Initial uncontrolled open state. @default false */
  defaultOpen?: MaybeRefOrGetter<boolean | undefined>;
  /**
   * Trap focus, block outside pointer events, and isolate background content
   * while open.
   *
   * @default true
   */
  modal?: MaybeRefOrGetter<boolean | undefined>;
  /**
   * Known options (flat items, primitives, or `{ label, items }` groups) so
   * `SelectValue`, closed-trigger typeahead, native `<form>`, and the agent
   * bridge know labels on SSR and before the popup ever mounts.
   */
  items?: MaybeRefOrGetter<ReadonlyArray<SelectOptionInput<V>> | undefined>;
  /** Custom formatter turning a selected value into its visible label. */
  displayValue?: (value: V) => string;
  /** Reading direction (`'ltr'` or `'rtl'`), falling back to `ConfigProvider`. */
  dir?: MaybeRefOrGetter<Direction | undefined>;
  /** Disable the entire select. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Mark the field required for ARIA and native `<form>` validation. @default false */
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** Native `<form>` field name; renders an inert hidden `<select>` when set. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** External `<form>` id to associate the hidden `<select>` with. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** Native `autocomplete` forwarded to the hidden `<select>`. */
  autocomplete?: MaybeRefOrGetter<string | undefined>;
  /** Base id for generated ARIA element ids. */
  id?: MaybeRefOrGetter<string | undefined>;
  onBeforeChange?: (value: V | V[] | undefined, details: ChangeDetails<SelectValueChangeReason>) => void;
  onChange?: (value: V | V[] | undefined, details: ChangeDetails<SelectValueChangeReason>) => void;
  onBeforeOpenChange?: (open: boolean, details: ChangeDetails<SelectOpenChangeReason>) => void;
  onOpenChange?: (open: boolean, details: ChangeDetails<SelectOpenChangeReason>) => void;
}

function isOptionGroup<V>(entry: SelectOptionInput<V>): entry is SelectOptionGroup<V> {
  return typeof entry === 'object' && entry !== null && 'items' in entry && Array.isArray((entry as SelectOptionGroup<V>).items);
}

function isOptionItem<V>(entry: SelectOptionInput<V>): entry is SelectOptionItem<V> {
  return typeof entry === 'object' && entry !== null && 'value' in entry && 'label' in entry;
}

function flattenOptionInputs<V>(inputs: ReadonlyArray<SelectOptionInput<V>> | undefined): Array<SelectOptionItem<V>> {
  if (!inputs || inputs.length === 0)
    return [];

  const out: Array<SelectOptionItem<V>> = [];
  const walk = (list: ReadonlyArray<SelectOptionInput<V>>) => {
    for (const item of list) {
      if (isOptionGroup(item))
        walk(item.items);
      else if (isOptionItem(item))
        out.push(item);
      else
        out.push({ value: item, label: toFormValue(item) });
    }
  };
  walk(inputs);
  return out;
}

export function isSelectValueEmpty(value: unknown): boolean {
  return value === undefined
    || value === null
    || value === ''
    || (Array.isArray(value) && value.length === 0);
}

/**
 * Root state of a custom `<select>` replacement: coordinates `open` state,
 * single/multiple `useListSelection` with `by` equality, `usePopper` anchor,
 * SSR-safe option label resolution (`items`, `displayValue`, and live cached
 * `SelectItemText` labels), native `<select>` form participation & autofill,
 * and an agent bridge descriptor.
 */
export function useSelect<V = string>(options: UseSelectOptions<V> = {}) {
  const initialValue = options.defaultValue;
  const isUsingKeyboard = useIsUsingKeyboard();
  const popper = usePopper();

  const selection = useListSelection<V, SelectValueChangeReason>({
    modelValue: options.modelValue,
    defaultValue: initialValue,
    multiple: options.multiple,
    by: options.by,
    behavior: () => toValue(options.selectionBehavior) ?? (toValue(options.multiple) === true ? 'toggle' : 'replace'),
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const openModel = useControllable<boolean, SelectOpenChangeReason>({
    value: options.open,
    defaultValue: toValue(options.defaultOpen) === true,
    onBeforeChange: options.onBeforeOpenChange,
    onChange: options.onOpenChange,
  });

  const open = computed(() => openModel.value.value);
  const modal = computed(() => toValue(options.modal) !== false);
  const dir = useDirection(() => toValue(options.dir));
  const disabled = computed(() => toValue(options.disabled) === true);
  const required = computed(() => toValue(options.required) === true);

  const baseId = useId(() => toValue(options.id), 'select');
  const triggerId = computed(() => `${baseId.value}-trigger`);
  const contentId = computed(() => `${baseId.value}-content`);
  const valueId = computed(() => `${baseId.value}-value`);

  const triggerElement = shallowRef<HTMLElement | null>(null);
  const valueElement = shallowRef<HTMLElement | null>(null);
  const contentElement = shallowRef<HTMLElement | null>(null);
  const nativeSelectElement = useElement<HTMLSelectElement>();
  const triggerPointerDownPos = shallowRef<{ x: number; y: number } | null>(null);

  // Presence tracking so SelectPortal stays mounted during exit animations without rendering while closed.
  const presences = shallowRef<Array<() => boolean>>([]);
  function registerPresence(getter: () => boolean) {
    presences.value = [...presences.value, getter];
    return () => {
      presences.value = presences.value.filter(fn => fn !== getter);
    };
  }

  const contentRendered = computed(() => open.value || presences.value.some(fn => fn()));

  // Option & label knowledge: declarative `items`, live mounted items, and persisted history.
  const liveOptions = shallowRef(new Map<string, RegisteredSelectOption<V>>());
  const cachedOptions = shallowRef<Array<SelectOptionItem<V>>>([]);

  function rememberOption(val: V, label: string, isDisabled = false) {
    if (!label)
      return;
    const list = cachedOptions.value;
    const existingIndex = list.findIndex(opt => selection.same(opt.value, val));
    if (existingIndex !== -1) {
      const prev = list[existingIndex]!;
      if (prev.label === label && Boolean(prev.disabled) === isDisabled)
        return;
      const copy = [...list];
      copy[existingIndex] = { value: val, label, disabled: isDisabled };
      cachedOptions.value = copy;
    }
    else {
      cachedOptions.value = [...list, { value: val, label, disabled: isDisabled }];
    }
  }

  function registerLiveOption(entry: RegisteredSelectOption<V>) {
    liveOptions.value.set(entry.id, entry);
    triggerRef(liveOptions);
    rememberOption(entry.value(), entry.label(), entry.disabled());
  }

  function updateLiveOption(entry: RegisteredSelectOption<V>) {
    triggerRef(liveOptions);
    rememberOption(entry.value(), entry.label(), entry.disabled());
  }

  function unregisterLiveOption(id: string) {
    if (liveOptions.value.delete(id))
      triggerRef(liveOptions);
  }

  const knownOptions = computed<Array<SelectOptionItem<V>>>(() => {
    const out: Array<SelectOptionItem<V>> = [];
    const pushUnique = (opt: SelectOptionItem<V>) => {
      const idx = out.findIndex(existing => selection.same(existing.value, opt.value));
      if (idx === -1)
        out.push(opt);
      else if (!out[idx]!.label && opt.label)
        out[idx] = opt;
    };

    for (const opt of flattenOptionInputs(toValue(options.items)))
      pushUnique(opt);

    for (const live of liveOptions.value.values())
      pushUnique({ value: live.value(), label: live.label(), disabled: live.disabled() });

    for (const cached of cachedOptions.value)
      pushUnique(cached);

    return out;
  });

  function labelForValue(val: V): string {
    if (options.displayValue)
      return options.displayValue(val);

    const match = knownOptions.value.find(opt => selection.same(opt.value, val));
    if (match?.label)
      return match.label;

    if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean')
      return String(val);

    return '';
  }

  const selectedLabels = computed<string[]>(() =>
    selection.values.value.map(labelForValue).filter(Boolean));

  const isEmpty = computed(() => isSelectValueEmpty(selection.value.value));

  function setOpen(next: boolean, details?: ChangeInit<SelectOpenChangeReason>): boolean {
    if (next && disabled.value)
      return false;
    if (!next)
      triggerPointerDownPos.value = null;
    return openModel.set(next, details ?? { reason: 'trigger', source: 'api' });
  }

  function selectValue(
    val: V,
    details?: ChangeInit<SelectValueChangeReason>,
    optionsArg: { closeOnSelect?: boolean; label?: string } = {},
  ): boolean {
    if (disabled.value)
      return false;

    if (optionsArg.label)
      rememberOption(val, optionsArg.label);

    const init = details ?? { reason: 'select', source: 'api' };
    const changed = selection.select(val, init);

    const shouldClose = optionsArg.closeOnSelect ?? !selection.multiple.value;
    if (shouldClose && open.value)
      setOpen(false, { reason: 'select', source: init.source, event: init.event });

    return changed;
  }

  // Native <select> form participation, autofill, change bubbling & reset ----

  const name = computed(() => toValue(options.name));
  const hasFormControl = computed(() => Boolean(name.value));

  const formOptions = computed<Array<FormSelectOption<V>>>(() => {
    const out: Array<FormSelectOption<V>> = [];
    const seen = new Set<string>();

    const addOpt = (val: V, label: string, optDisabled = false) => {
      const serialized = toFormValue(val);
      if (serialized === '' || seen.has(serialized))
        return;
      seen.add(serialized);
      out.push({
        serialized,
        label: label || serialized,
        selected: selection.isSelected(val),
        disabled: optDisabled,
        raw: val,
      });
    };

    for (const opt of knownOptions.value)
      addOpt(opt.value, opt.label, Boolean(opt.disabled));

    for (const val of selection.values.value)
      addOpt(val, labelForValue(val), false);

    return out;
  });

  function syncFromNativeSelect(selectEl: HTMLSelectElement, event: Event) {
    if (disabled.value)
      return;

    const opts = formOptions.value;
    if (selection.multiple.value) {
      const chosen: V[] = [];
      for (const optionEl of selectEl.selectedOptions) {
        const match = opts.find(o => o.serialized === optionEl.value);
        if (match)
          chosen.push(match.raw);
      }
      selection.set(chosen, { reason: 'autofill', source: 'user', event });
    }
    else {
      const rawStr = selectEl.value;
      if (rawStr === '') {
        selection.set(undefined, { reason: 'autofill', source: 'user', event });
        return;
      }
      const match = opts.find(o => o.serialized === rawStr);
      if (match)
        selection.set(match.raw, { reason: 'autofill', source: 'user', event });
      else
        selection.set(rawStr as unknown as V, { reason: 'autofill', source: 'user', event });
    }
  }

  let dispatchingNativeChange = false;
  watch(
    () => selection.values.value.map(toFormValue).join('\u0000'),
    (_cur, prev) => {
      const el = nativeSelectElement.el.value;
      if (!el || prev === undefined)
        return;

      const selectedSet = new Set(selection.values.value.map(toFormValue));
      for (const optEl of el.options)
        optEl.selected = optEl.value === '' ? (!selection.multiple.value && selectedSet.size === 0) : selectedSet.has(optEl.value);

      dispatchingNativeChange = true;
      try {
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      finally {
        dispatchingNativeChange = false;
      }
    },
    { flush: 'post' },
  );

  const owningForm = () => {
    const formId = toValue(options.form);
    if (formId)
      return globalThis.document?.getElementById(formId);
    return nativeSelectElement.el.value?.form ?? triggerElement.value?.closest('form') ?? null;
  };

  useEventListener<Event>(() => (hasFormControl.value ? owningForm() : undefined), 'reset', () => {
    selection.set(initialValue, { reason: 'reset', source: 'user' });
  });

  const nativeSelect = definePart(() => ({
    name: name.value,
    form: toValue(options.form),
    multiple: selection.multiple.value || undefined,
    required: required.value || undefined,
    disabled: disabled.value || undefined,
    autocomplete: toValue(options.autocomplete),
    'aria-hidden': 'true',
    tabindex: -1,
    inert: true,
    style: HIDDEN_STYLE,
    onInput: (event: Event) => {
      syncFromNativeSelect(event.target as HTMLSelectElement, event);
    },
    onChange: (event: Event) => {
      if (!dispatchingNativeChange)
        syncFromNativeSelect(event.target as HTMLSelectElement, event);
    },
  }), nativeSelectElement.setRef);

  // Agent bridge -------------------------------------------------------------

  useAgentDescriptor({
    kind: 'select',
    element: () => triggerElement.value,
    owns: () => (contentElement.value ? [contentElement.value] : []),
    disabled: () => disabled.value,
    state: () => ({
      value: selection.value.value ?? (selection.multiple.value ? [] : null),
      open: open.value,
    }),
    items: () => knownOptions.value.map(opt => ({
      value: opt.value,
      label: opt.label,
      disabled: opt.disabled,
    })),
    actions: {
      setOpen: (next: boolean) => setOpen(Boolean(next), { reason: 'trigger', source: 'agent' }),
      setValue: (next: V) => {
        if (disabled.value)
          return false;
        if (selection.multiple.value && Array.isArray(next))
          return selection.set(next, { reason: 'select', source: 'agent' });
        return selectValue(next, { reason: 'select', source: 'agent' });
      },
    },
  });

  return {
    value: selection.value,
    values: selection.values,
    multiple: selection.multiple,
    open,
    modal,
    dir,
    disabled,
    required,
    isEmpty,
    selectedLabels,
    knownOptions,
    isUsingKeyboard,
    popper,
    baseId,
    triggerId,
    contentId,
    valueId,
    triggerElement,
    valueElement,
    contentElement,
    triggerPointerDownPos,
    contentRendered,
    rendered: contentRendered,
    hasFormControl,
    formOptions,
    registerPresence,
    registerLiveOption,
    updateLiveOption,
    unregisterLiveOption,
    rememberOption,
    labelForValue,
    isSelected: selection.isSelected,
    same: selection.same,
    setOpen,
    select: selectValue,
    set: selection.set,
    parts: { nativeSelect },
  };
}

export type UseSelectReturn<V = string> = ReturnType<typeof useSelect<V>>;

/** Value-agnostic view of `useSelect` consumed by non-option child composables. */
export type SelectMembership = Pick<
  UseSelectReturn<unknown>,
  | 'open'
  | 'modal'
  | 'multiple'
  | 'dir'
  | 'disabled'
  | 'required'
  | 'isEmpty'
  | 'selectedLabels'
  | 'isUsingKeyboard'
  | 'popper'
  | 'baseId'
  | 'triggerId'
  | 'contentId'
  | 'valueId'
  | 'triggerElement'
  | 'valueElement'
  | 'contentElement'
  | 'triggerPointerDownPos'
  | 'contentRendered'
  | 'rendered'
  | 'registerPresence'
  | 'setOpen'
>;
