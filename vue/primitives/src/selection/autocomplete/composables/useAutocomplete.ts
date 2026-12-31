import type { ChangeDetails, ChangeInit, KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { PartRef } from '../../../core/parts';
import type { UsePopperContentOptions } from '../../../overlays/popper/composables/usePopperContent';
import type { Direction } from '../../../utilities/config-provider';
import { wrapIndex } from '@robonen/stdlib';
import { useControllable, useId, useKeymap } from '@robonen/vue';
import { computed, shallowRef, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useFormControl } from '../../../core/behaviors/useFormControl';
import { nativeButtonAttrs, useNativeButton } from '../../../core/behaviors/useNativeButton';
import { definePart, mergeParts, useElement } from '../../../core/parts';
import { usePopper } from '../../../overlays/popper/composables/usePopper';
import { usePopperAnchor } from '../../../overlays/popper/composables/usePopperAnchor';
import { usePopperPopupContent } from '../../../overlays/popper/composables/usePopperPopupContent';
import { useDirection } from '../../../utilities/config-provider';

export type AutocompleteChangeReason = 'input' | 'select' | 'create' | 'clear' | 'reset' | 'programmatic';
export type AutocompleteKeyAction = 'next' | 'prev' | 'select' | 'close';

const DEFAULT_AUTOCOMPLETE_KEYMAP: Record<string, AutocompleteKeyAction> = {
  ArrowDown: 'next',
  ArrowUp: 'prev',
  Enter: 'select',
  Escape: 'close',
};

export interface AutocompleteOption {
  value: string;
  label?: string;
  disabled?: boolean;
}

export interface UseAutocompleteOptions {
  /** Controlled text value (`v-model`). */
  modelValue?: MaybeRefOrGetter<string | undefined>;
  defaultValue?: string;
  /** Suggestion options (strings or `{ value, label?, disabled? }`). */
  options?: MaybeRefOrGetter<ReadonlyArray<string | AutocompleteOption> | undefined>;
  /** Custom filter predicate; defaults to case-insensitive substring match. */
  filter?: (option: AutocompleteOption, query: string) => boolean;
  /** Allow creating/committing a custom value not present in `options`. @default true */
  creatable?: MaybeRefOrGetter<boolean | undefined>;
  /** Open suggestions on focus. @default true */
  openOnFocus?: MaybeRefOrGetter<boolean | undefined>;
  open?: MaybeRefOrGetter<boolean | undefined>;
  defaultOpen?: boolean;
  dir?: MaybeRefOrGetter<Direction | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  required?: MaybeRefOrGetter<boolean | undefined>;
  name?: MaybeRefOrGetter<string | undefined>;
  form?: MaybeRefOrGetter<string | undefined>;
  id?: MaybeRefOrGetter<string | undefined>;
  keymap?: MaybeRefOrGetter<KeymapOverrides<AutocompleteKeyAction> | undefined>;
  onBeforeChange?: (value: string, details: ChangeDetails<AutocompleteChangeReason>) => void;
  onChange?: (value: string, details: ChangeDetails<AutocompleteChangeReason>) => void;
  onSelect?: (option: AutocompleteOption) => void;
  onCreate?: (value: string) => void;
  onOpenChange?: (open: boolean) => void;
}

interface IndexedAutocompleteOption {
  option: AutocompleteOption;
  labelLower: string;
  valueLower: string;
}

function normalizeOption(opt: string | AutocompleteOption): IndexedAutocompleteOption {
  const normalized: AutocompleteOption = typeof opt === 'string'
    ? { value: opt, label: opt, disabled: false }
    : { value: opt.value, label: opt.label ?? opt.value, disabled: opt.disabled === true };
  return {
    option: normalized,
    labelLower: (normalized.label ?? normalized.value).toLowerCase(),
    valueLower: normalized.value.toLowerCase(),
  };
}

export function useAutocomplete(options: UseAutocompleteOptions = {}) {
  const rootEl = useElement<HTMLElement>();
  const inputEl = useElement<HTMLInputElement>();
  const clearEl = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'autocomplete');
  const listboxId = useId(undefined, 'autocomplete-listbox');
  const dir = useDirection(computed(() => toValue(options.dir)));
  const disabled = computed(() => toValue(options.disabled) === true);
  const readonly = computed(() => toValue(options.readonly) === true);
  const required = computed(() => toValue(options.required) === true);
  const creatable = computed(() => toValue(options.creatable) !== false);
  const openOnFocus = computed(() => toValue(options.openOnFocus) !== false);

  const initialDefault = options.defaultValue ?? '';
  const model = useControllable<string, AutocompleteChangeReason>({
    value: options.modelValue,
    defaultValue: initialDefault,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const openModel = useControllable<boolean, 'programmatic'>({
    value: options.open,
    defaultValue: options.defaultOpen ?? false,
    onChange: next => options.onOpenChange?.(next),
  });

  const value = computed<string>(() => model.value.value);
  const open = computed<boolean>(() => openModel.value.value);
  const highlightedIndex = shallowRef<number>(-1);

  const indexedOptions = computed<IndexedAutocompleteOption[]>(() => {
    const raw = toValue(options.options);
    if (!raw || raw.length === 0)
      return [];
    const out: IndexedAutocompleteOption[] = [];
    for (let i = 0; i < raw.length; i++)
      out.push(normalizeOption(raw[i]!));
    return out;
  });

  const allOptions = computed<AutocompleteOption[]>(() => {
    const indexed = indexedOptions.value;
    const out: AutocompleteOption[] = [];
    for (let i = 0; i < indexed.length; i++)
      out.push(indexed[i]!.option);
    return out;
  });

  const optionLookupSet = computed<Set<string>>(() => {
    const set = new Set<string>();
    const indexed = indexedOptions.value;
    for (let i = 0; i < indexed.length; i++) {
      set.add(indexed[i]!.valueLower);
      set.add(indexed[i]!.labelLower);
    }
    return set;
  });

  const filteredOptions = computed<AutocompleteOption[]>(() => {
    const q = value.value.trim().toLowerCase();
    if (!q)
      return allOptions.value;
    const customFilter = options.filter;
    const indexed = indexedOptions.value;
    const out: AutocompleteOption[] = [];
    if (customFilter) {
      for (let i = 0; i < indexed.length; i++) {
        const opt = indexed[i]!.option;
        if (customFilter(opt, q))
          out.push(opt);
      }
    }
    else {
      for (let i = 0; i < indexed.length; i++) {
        const entry = indexed[i]!;
        if (entry.labelLower.includes(q) || entry.valueLower.includes(q))
          out.push(entry.option);
      }
    }
    return out;
  });

  const canCreate = computed<boolean>(() => {
    const q = value.value.trim();
    if (!creatable.value || !q)
      return false;
    return !optionLookupSet.value.has(q.toLowerCase());
  });

  const activeOptionId = computed<string | undefined>(() => {
    const idx = highlightedIndex.value;
    if (!open.value || idx < 0 || idx >= filteredOptions.value.length)
      return undefined;
    return `${listboxId.value}-opt-${idx}`;
  });

  function setOpen(next: boolean): void {
    if (disabled.value && next)
      return;
    openModel.set(next, { reason: 'programmatic', source: 'user' });
    if (!next)
      highlightedIndex.value = -1;
  }

  function setValue(next: string, init?: ChangeInit<AutocompleteChangeReason>): boolean {
    if (disabled.value || readonly.value)
      return false;
    return model.set(next, init ?? { reason: 'programmatic', source: 'api' });
  }

  function selectOption(opt: AutocompleteOption, event?: Event): void {
    if (disabled.value || readonly.value || opt.disabled)
      return;
    if (opt.value !== value.value) {
      const accepted = model.set(opt.value, { reason: 'select', source: 'user', event });
      if (!accepted)
        return;
    }
    options.onSelect?.(opt);
    setOpen(false);
  }

  function createCurrent(event?: Event): void {
    const q = value.value.trim();
    if (!canCreate.value || disabled.value || readonly.value || !q)
      return;
    if (q !== value.value) {
      const accepted = model.set(q, { reason: 'create', source: 'user', event });
      if (!accepted)
        return;
    }
    options.onCreate?.(q);
    setOpen(false);
  }

  function clear(init?: ChangeInit<AutocompleteChangeReason>): boolean {
    const accepted = setValue('', init ?? { reason: 'clear', source: 'api' });
    if (accepted)
      highlightedIndex.value = -1;
    return accepted;
  }

  function moveHighlight(step: 1 | -1): void {
    const list = filteredOptions.value;
    if (list.length === 0) {
      highlightedIndex.value = -1;
      return;
    }
    let idx = highlightedIndex.value;
    for (let i = 0; i < list.length; i++) {
      idx = wrapIndex(idx + step, list.length);
      if (!list[idx]!.disabled) {
        highlightedIndex.value = idx;
        return;
      }
    }
  }

  const { resolve: resolveKey } = useKeymap(DEFAULT_AUTOCOMPLETE_KEYMAP, () => toValue(options.keymap));

  function onInputKeydown(event: KeyboardEvent): void {
    if (disabled.value)
      return;
    const action = resolveKey(event);
    if (!action)
      return;

    if (action === 'next') {
      event.preventDefault();
      if (!open.value)
        setOpen(true);
      moveHighlight(1);
    }
    else if (action === 'prev') {
      event.preventDefault();
      if (!open.value)
        setOpen(true);
      moveHighlight(-1);
    }
    else if (action === 'select' && open.value) {
      const idx = highlightedIndex.value;
      if (idx >= 0 && idx < filteredOptions.value.length) {
        event.preventDefault();
        selectOption(filteredOptions.value[idx]!, event);
      }
      else if (canCreate.value) {
        event.preventDefault();
        createCurrent(event);
      }
    }
    else if (action === 'close' && open.value) {
      event.preventDefault();
      setOpen(false);
    }
  }

  const popper = usePopper();
  const anchor = usePopperAnchor({ popper });

  const formControl = useFormControl({
    name: options.name,
    form: options.form,
    disabled,
    required,
    value: () => value.value,
    onReset: () => {
      model.set(initialDefault, { reason: 'reset', source: 'user' });
    },
  });

  const isClearNativeButton = useNativeButton(clearEl.el);

  function onInputFocus(): void {
    if (!disabled.value && !readonly.value && openOnFocus.value)
      setOpen(true);
  }

  function onInputChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const accepted = model.set(target.value, { reason: 'input', source: 'user', event });
    if (!accepted) {
      target.value = value.value;
      return;
    }
    highlightedIndex.value = -1;
    if (!open.value)
      setOpen(true);
  }

  function onClearClick(event: MouseEvent): void {
    if (!disabled.value && !readonly.value) {
      clear({ reason: 'clear', source: 'user', event });
      inputEl.el.value?.focus({ preventScroll: true });
    }
  }

  const root = definePart(() => mergeParts(anchor.parts.anchor.value, {
    dir: dir.value,
    'data-autocomplete': '',
    'data-state': open.value ? 'open' : 'closed',
    'data-disabled': disabled.value ? '' : undefined,
  }), rootEl.setRef);

  const input = definePart(() => ({
    id: id.value,
    type: 'text' as const,
    role: 'combobox' as const,
    value: value.value,
    autocomplete: 'off',
    disabled: disabled.value || undefined,
    readonly: readonly.value || undefined,
    'aria-autocomplete': 'list' as const,
    'aria-expanded': open.value,
    'aria-controls': open.value ? listboxId.value : undefined,
    'aria-activedescendant': activeOptionId.value,
    'aria-required': required.value || undefined,
    onFocus: onInputFocus,
    onInput: onInputChange,
    onKeydown: onInputKeydown,
  }), inputEl.setRef);

  const isEmpty = computed(() => value.value.length === 0);

  const clearButton = definePart(() => ({
    ...nativeButtonAttrs(isClearNativeButton.value, disabled.value || readonly.value || isEmpty.value),
    'aria-label': 'Clear',
    onClick: onClearClick,
  }), clearEl.setRef);

  useAgentDescriptor({
    kind: 'autocomplete',
    element: () => inputEl.el.value ?? rootEl.el.value,
    disabled: () => disabled.value,
    state: () => ({
      value: value.value,
      open: open.value,
      count: filteredOptions.value.length,
    }),
    actions: {
      setValue: (raw: unknown) => {
        if (typeof raw === 'string') {
          setValue(raw, { reason: 'input', source: 'agent' });
          setOpen(false);
        }
      },
      clear: () => {
        clear({ reason: 'clear', source: 'agent' });
      },
    },
  });

  return {
    id,
    listboxId,
    dir,
    value,
    open,
    disabled,
    readonly,
    required,
    filteredOptions,
    highlightedIndex,
    canCreate,
    hasInput: formControl.hasInput,
    popper,
    element: rootEl.el,
    inputElement: inputEl.el,
    setOpen,
    setValue,
    selectOption,
    createCurrent,
    clear,
    parts: {
      root,
      input,
      clear: clearButton,
      formInput: formControl.input,
    },
  };
}

export type UseAutocompleteReturn = ReturnType<typeof useAutocomplete>;

export interface UseAutocompleteContentOptions extends Omit<UsePopperContentOptions, 'popper'> {
  autocomplete: UseAutocompleteReturn;
  presenceRef?: PartRef;
}

export function useAutocompleteContent(options: UseAutocompleteContentOptions) {
  const { autocomplete, presenceRef, ...popperOptions } = options;
  return usePopperPopupContent({
    popper: autocomplete.popper,
    open: autocomplete.open,
    ignoreOutside: autocomplete.inputElement,
    onDismiss: () => {
      autocomplete.setOpen(false);
    },
    focusScope: false,
    extraRef: presenceRef,
    ...popperOptions,
    attrs: () => ({
      id: autocomplete.listboxId.value,
      role: 'listbox' as const,
      'aria-label': 'Suggestions',
      'data-state': autocomplete.open.value ? 'open' : 'closed',
    }),
  });
}

export interface UseAutocompleteItemOptions {
  autocomplete: UseAutocompleteReturn;
  option: MaybeRefOrGetter<AutocompleteOption>;
  index: MaybeRefOrGetter<number>;
}

function onOptionMousedown(event: MouseEvent): void {
  // Prevent input blur before selection completes.
  event.preventDefault();
}

export function useAutocompleteItem(options: UseAutocompleteItemOptions) {
  const { autocomplete } = options;
  const opt = computed(() => toValue(options.option));
  const idx = computed(() => toValue(options.index));
  const highlighted = computed(() => autocomplete.highlightedIndex.value === idx.value);
  const selected = computed(() => autocomplete.value.value === opt.value.value);

  function onPointerenter(): void {
    if (!opt.value.disabled && autocomplete.highlightedIndex.value !== idx.value)
      autocomplete.highlightedIndex.value = idx.value;
  }

  function onClick(event: MouseEvent): void {
    autocomplete.selectOption(opt.value, event);
  }

  const item = definePart(() => ({
    id: `${autocomplete.listboxId.value}-opt-${idx.value}`,
    role: 'option' as const,
    'aria-selected': selected.value,
    'aria-disabled': opt.value.disabled || undefined,
    'data-highlighted': highlighted.value ? '' : undefined,
    'data-state': selected.value ? 'selected' : 'unselected',
    'data-disabled': opt.value.disabled ? '' : undefined,
    onPointerenter,
    onMousedown: onOptionMousedown,
    onClick,
  }));

  return {
    highlighted,
    selected,
    parts: { item },
  };
}
