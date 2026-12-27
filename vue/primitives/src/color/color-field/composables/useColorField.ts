import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import type { HSV, HSVA, RGB } from '../../../internal/color';
import type { ColorChangeReason, ColorFieldContext, ColorFormat } from './context';
import { useControllable, useId } from '@robonen/vue';
import { computed, isReadonly as isReadonlyRef, isRef, onScopeDispose, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { formatHsva, hsvToRgb, hsvaToCss, parseColor } from '../../../internal/color';
import { DEFAULT_HSVA, cloneHsva, createHsvaSetters, sameHsva } from './useColorState';

function normalizeToHsva(input: HSVA | string | null | undefined): HSVA | null {
  if (input === null || input === undefined)
    return null;
  if (typeof input === 'string')
    return parseColor(input);
  return cloneHsva(input);
}

export interface UseColorFieldOptions {
  /** Controlled color value (`HSVA` object or CSS color string; `undefined` leaves uncontrolled). */
  modelValue?: MaybeRefOrGetter<HSVA | string | null | undefined>;
  /** Initial uncontrolled color (`HSVA` object or CSS color string; `form.reset()` target). @default '#ff0000' */
  defaultValue?: HSVA | string;
  /** Serialization format emitted by `onChange` / `update:modelValue`. @default 'hex' */
  format?: MaybeRefOrGetter<ColorFormat | undefined>;
  /** Disable all sub-pickers and inputs inside the cluster. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Read-only mode across the cluster. @default false */
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  /** Mark `ColorFieldInput` / hidden `<form>` input as required. @default false */
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** Hidden `<input>` field name for native `<form>` submission (`#rrggbbaa`). */
  name?: MaybeRefOrGetter<string | undefined>;
  /** Target `<form>` id attribute. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** Explicit id forwarded to `ColorFieldInput`. */
  id?: MaybeRefOrGetter<string | undefined>;
  onBeforeChange?: (value: HSVA | string, details: ChangeDetails<ColorChangeReason>) => void;
  onChange?: (value: HSVA | string, details: ChangeDetails<ColorChangeReason>) => void;
  onCommit?: (value: HSVA | string) => void;
}

/**
 * Composite coordinator of a color-picker cluster. Owns the canonical `HSVA`
 * color without RGB round-tripping, provides shared channel setters with
 * preserve-hue behavior to descendant `ColorArea`, `HueSlider`, and
 * `AlphaSlider` instances, and wires `ColorFieldInput`, `ColorFieldLabel`,
 * `ColorFieldSwatch`, native `<form>` submission, and an agent descriptor.
 */
export function useColorField(options: UseColorFieldOptions = {}) {
  const element = useElement<HTMLElement>();
  const textInputCount = shallowRef(0);
  const hasTextInput = computed<boolean>(() => textInputCount.value > 0);
  let getInputElement: (() => HTMLInputElement | HTMLElement | null) | undefined;

  function registerInput(getter: () => HTMLInputElement | HTMLElement | null): () => void {
    textInputCount.value++;
    getInputElement = getter;
    let active = true;
    return () => {
      if (active) {
        active = false;
        textInputCount.value--;
        if (getInputElement === getter)
          getInputElement = undefined;
      }
    };
  }

  const format = computed<ColorFormat>(() => toValue(options.format) ?? 'hex');
  const disabled = computed<boolean>(() => toValue(options.disabled) === true);
  const isReadonly = computed<boolean>(() => toValue(options.readonly) === true);
  const required = computed<boolean>(() => toValue(options.required) === true);
  const inputId = useId(() => toValue(options.id), 'color-field-input');

  const initialHsva = normalizeToHsva(options.defaultValue ?? '#ff0000') ?? cloneHsva(DEFAULT_HSVA);
  const source = options.modelValue;
  const writable = isRef(source) && !isReadonlyRef(source)
    ? (source as Ref<HSVA | string | null | undefined>)
    : undefined;

  function serialize(c: HSVA): HSVA | string {
    const fmt = format.value;
    return fmt === 'hsva' ? cloneHsva(c) : formatHsva(c, fmt);
  }

  let currentCanonical: HSVA = initialHsva;

  const model = useControllable<HSVA, ColorChangeReason>({
    value: () => {
      const raw = toValue(source);
      if (raw === undefined || raw === null)
        return undefined;
      if (typeof raw === 'string') {
        const parsed = parseColor(raw);
        if (!parsed)
          return currentCanonical;
        // Preserve sub-degree hue & grey-corner `lastHue` when a string round-trip
        // represents the exact same 8-bit RGBA color already in `currentCanonical`.
        if (formatHsva(currentCanonical, 'hex8') === formatHsva(parsed, 'hex8'))
          return currentCanonical;
        return parsed;
      }
      return cloneHsva(raw);
    },
    defaultValue: initialHsva,
    equals: sameHsva,
    onBeforeChange: options.onBeforeChange
      ? (nextHsva, details) => {
          options.onBeforeChange!(serialize(nextHsva), details);
        }
      : undefined,
    onChange: (nextHsva, details) => {
      currentCanonical = nextHsva;
      const out = serialize(nextHsva);
      if (writable)
        writable.value = out;
      options.onChange?.(out, details);
    },
  });

  const hsva = model.value;
  watch(hsva, (c) => {
    currentCanonical = c;
  }, { immediate: true, flush: 'sync' });

  const setters = createHsvaSetters(hsva, (next, details) => {
    if (disabled.value || isReadonly.value)
      return false;
    return model.set(next, details);
  });

  const rgb = computed<RGB>(() => hsvToRgb(hsva.value));
  const hsv = computed<HSV>(() => ({ h: hsva.value.h, s: hsva.value.s, v: hsva.value.v }));
  const cssColor = computed<string>(() => hsvaToCss(hsva.value));
  const hex = computed<string>(() => formatHsva(hsva.value, 'hex'));
  const hex8 = computed<string>(() => formatHsva(hsva.value, 'hex8'));
  const rgbaString = computed<string>(() => formatHsva(hsva.value, 'rgba'));
  const hslaString = computed<string>(() => formatHsva(hsva.value, 'hsla'));
  const formatted = computed<string>(() =>
    formatHsva(hsva.value, format.value === 'hsva' ? 'rgba' : format.value));

  const labelGetters = shallowRef<Array<() => string>>([]);
  const labelId = computed<string | undefined>(() => {
    const first = labelGetters.value[0];
    return first ? first() : undefined;
  });

  function registerLabel(getId: () => string): () => void {
    labelGetters.value = [...labelGetters.value, getId];
    return () => {
      labelGetters.value = labelGetters.value.filter(g => g !== getId);
    };
  }

  function commit(): void {
    options.onCommit?.(serialize(hsva.value));
  }

  function reset(): boolean {
    return model.set(cloneHsva(initialHsva), { reason: 'reset', source: 'user' });
  }

  function setColor(next: HSVA | string, details?: ChangeInit<ColorChangeReason>): boolean {
    const parsed = normalizeToHsva(next);
    if (!parsed)
      return false;
    return setters.setHsva(parsed, details);
  }

  const formControl = useFormControl({
    name: () => toValue(options.name),
    value: () => hex8.value,
    required: () => required.value && !hasTextInput.value,
    disabled: () => disabled.value,
    form: () => toValue(options.form),
    onReset: () => {
      reset();
    },
  });

  const root = definePart(() => ({
    'aria-disabled': disabled.value || undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-readonly': isReadonly.value ? '' : undefined,
  }), element.setRef);

  useAgentDescriptor({
    kind: 'color-field',
    element: () => getInputElement?.() ?? element.el.value,
    owns: () => [element.el.value].filter((el): el is HTMLElement => el !== null),
    disabled: () => disabled.value || isReadonly.value,
    state: () => ({
      value: hex.value,
      formatted: formatted.value,
      hex: hex.value,
      alpha: hsva.value.a,
    }),
    actions: {
      setValue: (next: string | HSVA) => {
        const changed = setColor(next, { reason: 'api', source: 'agent' });
        if (changed)
          commit();
        return changed;
      },
    },
  });

  const api = {
    hsva,
    rgb,
    hsv,
    cssColor,
    hex,
    hex8,
    rgbaString,
    hslaString,
    formatted,
    format,
    disabled,
    readonly: isReadonly,
    required,
    labelId: labelId as unknown as Ref<string | undefined>,
    inputId,
    hasTextInput,
    element: element.el,
    hasInput: formControl.hasInput,
    setColor,
    setHsva: setters.setHsva,
    setHue: setters.setHue,
    setSaturation: setters.setSaturation,
    setValue: setters.setValue,
    setAlpha: setters.setAlpha,
    setSaturationValue: setters.setSaturationValue,
    commit,
    reset,
    registerLabel,
    registerInput,
    parts: {
      root,
      input: formControl.input,
    },
  };

  return api satisfies ColorFieldContext & typeof api;
}

export type UseColorFieldReturn = ReturnType<typeof useColorField>;

export interface UseColorFieldInputOptions {
  field: Pick<
    UseColorFieldReturn,
    | 'hsva' | 'disabled' | 'readonly' | 'required' | 'labelId' | 'inputId'
    | 'registerInput' | 'setHsva' | 'commit'
  >;
  /** Format displayed and edited in the text input. @default 'hex' */
  format?: MaybeRefOrGetter<Exclude<ColorFormat, 'hsva'> | undefined>;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
}

export function useColorFieldInput(options: UseColorFieldInputOptions) {
  const { field } = options;
  const element = useElement<HTMLInputElement>();
  const unregisterInput = field.registerInput(() => element.el.value);
  onScopeDispose(unregisterInput);

  const displayFormat = computed<Exclude<ColorFormat, 'hsva'>>(() => toValue(options.format) ?? 'hex');
  const canonical = computed<string>(() => formatHsva(field.hsva.value, displayFormat.value));

  const draft = shallowRef<string>(canonical.value);
  const focused = shallowRef<boolean>(false);

  watch(canonical, (next) => {
    if (!focused.value)
      draft.value = next;
  });

  const parsed = computed(() => parseColor(draft.value));
  const invalid = computed<boolean>(() => parsed.value === null);

  function onInput(event: Event): void {
    if (field.disabled.value || field.readonly.value)
      return;
    draft.value = (event.target as HTMLInputElement).value;
    const result = parseColor(draft.value);
    if (result)
      field.setHsva(result, { reason: 'input', source: 'user', event });
  }

  function onFocus(): void {
    focused.value = true;
  }

  function onBlur(): void {
    focused.value = false;
    draft.value = canonical.value;
    field.commit();
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !invalid.value) {
      draft.value = canonical.value;
      field.commit();
    }
  }

  const input = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;
    const sharedLabelId = !isLabelled ? field.labelId.value : undefined;

    return {
      id: field.inputId.value,
      type: 'text' as const,
      value: draft.value,
      disabled: field.disabled.value || undefined,
      readonly: field.readonly.value || undefined,
      required: field.required.value || undefined,
      'aria-label': !isLabelled && !sharedLabelId ? 'Color' : undefined,
      'aria-labelledby': sharedLabelId,
      'aria-invalid': invalid.value || undefined,
      'data-disabled': field.disabled.value ? '' : undefined,
      'data-readonly': field.readonly.value ? '' : undefined,
      'data-invalid': invalid.value ? '' : undefined,
      onInput,
      onFocus,
      onBlur,
      onKeydown,
    };
  }, element.setRef);

  return {
    draft,
    invalid,
    focused,
    element: element.el,
    parts: { input },
  };
}

export type UseColorFieldInputReturn = ReturnType<typeof useColorFieldInput>;

export interface UseColorFieldLabelOptions {
  field: Pick<UseColorFieldReturn, 'disabled' | 'inputId' | 'hasTextInput' | 'registerLabel'>;
  id?: MaybeRefOrGetter<string | undefined>;
  nativeLabel?: MaybeRefOrGetter<boolean | undefined>;
}

export function useColorFieldLabel(options: UseColorFieldLabelOptions) {
  const { field } = options;
  const element = useElement<HTMLElement>();
  const resolvedId = useId(() => toValue(options.id), 'color-field-label');

  const unregister = field.registerLabel(() => resolvedId.value);
  onScopeDispose(unregister);

  const label = definePart(() => ({
    id: resolvedId.value,
    for: toValue(options.nativeLabel) !== false && field.hasTextInput.value ? field.inputId.value : undefined,
    'data-disabled': field.disabled.value ? '' : undefined,
  }), element.setRef);

  return {
    id: resolvedId,
    element: element.el,
    parts: { label },
  };
}

export type UseColorFieldLabelReturn = ReturnType<typeof useColorFieldLabel>;

export interface UseColorFieldSwatchOptions {
  field: Pick<UseColorFieldReturn, 'hsva' | 'disabled'>;
  /** Hide from assistive technology (`aria-hidden="true"`). @default false */
  decorative?: MaybeRefOrGetter<boolean | undefined>;
  /** Override accessible label (defaults to `#rrggbbaa`). */
  label?: MaybeRefOrGetter<string | undefined>;
}

export function useColorFieldSwatch(options: UseColorFieldSwatchOptions) {
  const { field } = options;
  const element = useElement<HTMLElement>();

  const decorative = computed<boolean>(() => toValue(options.decorative) === true);
  const background = computed<string>(() => hsvaToCss(field.hsva.value));
  const accessibleLabel = computed<string>(() =>
    toValue(options.label) ?? formatHsva(field.hsva.value, 'hex8'));

  const swatch = definePart(() => ({
    role: decorative.value ? undefined : ('img' as const),
    'aria-hidden': decorative.value ? ('true' as const) : undefined,
    'aria-label': decorative.value ? undefined : accessibleLabel.value,
    'data-disabled': field.disabled.value ? '' : undefined,
    style: {
      background: background.value,
      backgroundColor: background.value,
    },
  }), element.setRef);

  return {
    background,
    accessibleLabel,
    decorative,
    element: element.el,
    parts: { swatch },
  };
}

export type UseColorFieldSwatchReturn = ReturnType<typeof useColorFieldSwatch>;

export interface UseColorFieldHiddenInputOptions {
  field: Pick<UseColorFieldReturn, 'hex8' | 'disabled' | 'reset'>;
  name?: MaybeRefOrGetter<string | undefined>;
  form?: MaybeRefOrGetter<string | undefined>;
  required?: MaybeRefOrGetter<boolean | undefined>;
}

export function useColorFieldHiddenInput(options: UseColorFieldHiddenInputOptions) {
  const { field } = options;
  const formControl = useFormControl({
    name: () => toValue(options.name),
    form: () => toValue(options.form),
    required: () => toValue(options.required) === true,
    disabled: () => field.disabled.value,
    value: () => field.hex8.value,
    onReset: () => {
      field.reset();
    },
  });

  return {
    hasInput: formControl.hasInput,
    parts: { input: formControl.input },
  };
}

export type UseColorFieldHiddenInputReturn = ReturnType<typeof useColorFieldHiddenInput>;
