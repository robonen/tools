import type { ChangeDetails, ChangeInit, KeymapOverrides, MaskOptionInput, OverwriteMode } from '@robonen/vue';
import type { ComponentPublicInstance, MaybeRefOrGetter } from 'vue';
import type { Direction } from '../../../utilities/config-provider';
import { useControllable, useId, useKeymap, useMaskedInput as useMaskEngine } from '@robonen/vue';
import { computed, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useFormControl } from '../../../core/behaviors/useFormControl';
import { useNativeButton } from '../../../core/behaviors/useNativeButton';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider';

export type MaskedInputValueMode = 'masked' | 'unmasked';
export type MaskedInputChangeReason = 'input' | 'clear' | 'reset' | 'programmatic';
export type MaskedInputKeyAction = 'clear';
export type MaskedInputState = 'empty' | 'incomplete' | 'complete';

const DEFAULT_MASKED_KEYMAP: Record<string, MaskedInputKeyAction> = {
  Escape: 'clear',
};

export interface UseMaskedInputOptions {
  /**
   * Mask pattern string (e.g. `'+1 (###) ###-####'`), RegExp, dynamic mask, or
   * toolkit mask options (e.g. `maskNumberOptions(...)`).
   */
  mask: MaybeRefOrGetter<MaskOptionInput>;
  /** Insert vs overwrite behavior under a collapsed caret. @default 'shift' */
  overwriteMode?: OverwriteMode;
  /** Which representation `modelValue` binds to (`'masked' | 'unmasked'`). @default 'masked' */
  valueMode?: MaybeRefOrGetter<MaskedInputValueMode | undefined>;
  /** Controlled value (`v-model`). */
  modelValue?: MaybeRefOrGetter<string | undefined>;
  /** Initial uncontrolled value. @default '' */
  defaultValue?: string;
  /** Reading direction (`'ltr' | 'rtl'`, inherits from `ConfigProvider`). */
  dir?: MaybeRefOrGetter<Direction | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  required?: MaybeRefOrGetter<boolean | undefined>;
  invalid?: MaybeRefOrGetter<boolean | undefined>;
  /** Clear value when pressing Escape (can be overridden via `keymap`). @default false */
  clearOnEscape?: MaybeRefOrGetter<boolean | undefined>;
  /** Form field name; enables hidden `<input>` submission and `form.reset()`. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** Associated `<form>` id. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** Optional explicit DOM id for the `<input>` element. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Custom keyboard mapping. */
  keymap?: MaybeRefOrGetter<KeymapOverrides<MaskedInputKeyAction> | undefined>;
  onBeforeChange?: (value: string, details: ChangeDetails<MaskedInputChangeReason>) => void;
  onChange?: (value: string, details: ChangeDetails<MaskedInputChangeReason>) => void;
  /** Fires whenever the mask engine accepts a conformed value, providing both views. */
  onAccept?: (payload: { masked: string; unmasked: string; complete: boolean }) => void;
}

export function useMaskedInput(options: UseMaskedInputOptions) {
  const rootEl = useElement<HTMLElement>();
  const inputEl = useElement<HTMLInputElement>();
  const clearEl = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'masked-input');
  const dir = useDirection(computed(() => toValue(options.dir)));
  const valueMode = computed<MaskedInputValueMode>(() =>
    toValue(options.valueMode) === 'unmasked' ? 'unmasked' : 'masked');
  const disabled = computed(() => toValue(options.disabled) === true);
  const readonly = computed(() => toValue(options.readonly) === true);
  const required = computed(() => toValue(options.required) === true);
  const invalid = computed(() => toValue(options.invalid) === true);
  const clearOnEscape = computed(() => toValue(options.clearOnEscape) === true);

  const { resolve: resolveKey } = useKeymap(DEFAULT_MASKED_KEYMAP, () => toValue(options.keymap));

  let syncingFromModel = false;

  const model = useControllable<string, MaskedInputChangeReason>({
    value: options.modelValue,
    defaultValue: options.defaultValue ?? '',
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const engine = useMaskEngine({
    mask: options.mask,
    overwriteMode: options.overwriteMode,
    initialCalibration: false,
    onAccept: ({ masked, unmasked }) => {
      if (syncingFromModel)
        return;
      const targetVal = valueMode.value === 'unmasked' ? unmasked : masked;
      if (targetVal !== model.value.value) {
        const accepted = model.set(targetVal, { reason: 'input', source: 'user' });
        if (!accepted) {
          syncingFromModel = true;
          engine.setValue(model.value.value);
          syncingFromModel = false;
          return;
        }
      }
      options.onAccept?.({ masked, unmasked, complete: engine.complete.value });
    },
  });

  // Synchronize initial and controlled external model updates into the mask engine.
  watch(
    () => model.value.value,
    (next) => {
      const currentView = valueMode.value === 'unmasked' ? engine.unmasked.value : engine.masked.value;
      if (next !== currentView) {
        syncingFromModel = true;
        engine.setValue(next);
        syncingFromModel = false;
      }
    },
    { immediate: true, flush: 'sync' },
  );

  // Re-conform when the reactive mask definition changes.
  watch(() => toValue(options.mask), () => {
    syncingFromModel = true;
    engine.setValue(model.value.value);
    syncingFromModel = false;
  });

  const value = computed<string>(() => model.value.value);
  const masked = computed<string>(() => engine.masked.value);
  const unmasked = computed<string>(() => engine.unmasked.value);
  const complete = computed<boolean>(() => engine.complete.value);
  const isEmpty = computed<boolean>(() => engine.masked.value.length === 0);
  const state = computed<MaskedInputState>(() =>
    isEmpty.value ? 'empty' : complete.value ? 'complete' : 'incomplete');

  function setValue(raw: string, init?: ChangeInit<MaskedInputChangeReason>): boolean {
    if (disabled.value || readonly.value)
      return false;
    syncingFromModel = true;
    engine.setValue(raw);
    syncingFromModel = false;
    const next = valueMode.value === 'unmasked' ? engine.unmasked.value : engine.masked.value;
    const accepted = model.set(next, init ?? { reason: 'programmatic', source: 'api' });
    if (!accepted) {
      syncingFromModel = true;
      engine.setValue(model.value.value);
      syncingFromModel = false;
      return false;
    }
    options.onAccept?.({
      masked: engine.masked.value,
      unmasked: engine.unmasked.value,
      complete: engine.complete.value,
    });
    return true;
  }

  function clear(init?: ChangeInit<MaskedInputChangeReason>): boolean {
    return setValue('', init ?? { reason: 'clear', source: 'api' });
  }

  const formControl = useFormControl({
    name: options.name,
    form: options.form,
    disabled,
    required,
    value: () => value.value,
    onReset: () => {
      const initial = options.defaultValue ?? '';
      syncingFromModel = true;
      engine.setValue(initial);
      syncingFromModel = false;
      model.set(
        valueMode.value === 'unmasked' ? engine.unmasked.value : engine.masked.value,
        { reason: 'reset', source: 'user' },
      );
    },
  });

  const isClearNativeButton = useNativeButton(clearEl.el);

  function setInputRef(node: Element | ComponentPublicInstance | null): void {
    inputEl.setRef(node);
    engine.bind.ref(node);
    // Sync DOM value upon mount / ref attachment so SSR and client match cleanly.
    const el = inputEl.el.value;
    if (el && el.value !== engine.masked.value)
      el.value = engine.masked.value;
  }

  const root = definePart(() => ({
    dir: dir.value,
    'data-state': state.value,
    'data-disabled': disabled.value ? '' : undefined,
    'data-readonly': readonly.value ? '' : undefined,
    'data-invalid': invalid.value ? '' : undefined,
    'data-complete': complete.value ? '' : undefined,
    'data-masked-input': '',
  }), rootEl.setRef);

  function onBeforeinput(event: InputEvent): void {
    if (disabled.value || readonly.value) {
      event.preventDefault();
      return;
    }
    engine.bind.onBeforeinput(event);
  }

  function onInput(): void {
    if (disabled.value || readonly.value)
      return;
    engine.bind.onInput();
  }

  function onCompositionend(): void {
    if (disabled.value || readonly.value)
      return;
    engine.bind.onCompositionend();
  }

  function onKeydown(event: KeyboardEvent): void {
    if (disabled.value || readonly.value || !clearOnEscape.value)
      return;
    if (resolveKey(event) === 'clear' && !isEmpty.value) {
      event.preventDefault();
      clear({ reason: 'clear', source: 'user', event });
    }
  }

  function onClearClick(event: MouseEvent): void {
    if (disabled.value || readonly.value || isEmpty.value)
      return;
    clear({ reason: 'clear', source: 'user', event });
    inputEl.el.value?.focus({ preventScroll: true });
  }

  const input = definePart(() => ({
    id: id.value,
    type: 'text' as const,
    value: masked.value,
    disabled: disabled.value || undefined,
    readonly: readonly.value || undefined,
    required: required.value && !formControl.hasInput.value ? true : undefined,
    'aria-invalid': invalid.value || undefined,
    'aria-required': required.value || undefined,
    'data-state': state.value,
    'data-disabled': disabled.value ? '' : undefined,
    'data-readonly': readonly.value ? '' : undefined,
    'data-invalid': invalid.value ? '' : undefined,
    onBeforeinput,
    onInput,
    onCompositionend,
    onKeydown,
  }), setInputRef);

  const clearButton = definePart(() => ({
    type: isClearNativeButton.value ? ('button' as const) : undefined,
    role: isClearNativeButton.value ? undefined : ('button' as const),
    tabindex: isClearNativeButton.value ? undefined : (disabled.value ? -1 : 0),
    disabled: isClearNativeButton.value && (disabled.value || readonly.value || isEmpty.value) ? true : undefined,
    'aria-disabled': !isClearNativeButton.value && (disabled.value || readonly.value || isEmpty.value) ? 'true' : undefined,
    'data-disabled': disabled.value || readonly.value || isEmpty.value ? '' : undefined,
    onClick: onClearClick,
  }), clearEl.setRef);

  useAgentDescriptor({
    kind: 'masked-input',
    element: () => inputEl.el.value ?? rootEl.el.value,
    disabled: () => disabled.value,
    state: () => ({
      value: value.value,
      masked: masked.value,
      unmasked: unmasked.value,
      complete: complete.value,
    }),
    actions: {
      setValue: (raw: unknown) => {
        if (typeof raw === 'string' || typeof raw === 'number')
          setValue(String(raw), { reason: 'input', source: 'agent' });
        else if (raw === null)
          clear({ reason: 'clear', source: 'agent' });
      },
      clear: () => {
        clear({ reason: 'clear', source: 'agent' });
      },
    },
  });

  return {
    id,
    dir,
    value,
    masked,
    unmasked,
    complete,
    isEmpty,
    state,
    disabled,
    readonly,
    required,
    invalid,
    hasInput: formControl.hasInput,
    element: rootEl.el,
    inputElement: inputEl.el,
    setValue,
    clear,
    ensureFitsMask: engine.ensureFitsMask,
    parts: {
      root,
      input,
      clear: clearButton,
      formInput: formControl.input,
    },
  };
}

export type UseMaskedInputReturn = ReturnType<typeof useMaskedInput>;
