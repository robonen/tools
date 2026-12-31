import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { Direction } from '../../../utilities/config-provider';
import { hsvaToCss, parseColor } from '@robonen/stdlib';
import { useControllable, useId } from '@robonen/vue';
import { computed, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useFormControl } from '../../../core/behaviors/useFormControl';
import { useNativeButton } from '../../../core/behaviors/useNativeButton';
import { useRovingFocus } from '../../../core/behaviors/useRovingFocus';
import { definePart, useElement } from '../../../core/parts';
import { COLOR_CHECKERBOARD, normalizeColorHex } from '../../../internal/color';
import { useDirection } from '../../../utilities/config-provider';

export type ColorSwatchPickerChangeReason = 'press' | 'keyboard' | 'reset' | 'programmatic';

export interface UseColorSwatchPickerOptions {
  modelValue?: MaybeRefOrGetter<string | undefined>;
  defaultValue?: string;
  orientation?: MaybeRefOrGetter<'horizontal' | 'vertical' | 'both' | undefined>;
  dir?: MaybeRefOrGetter<Direction | undefined>;
  loop?: MaybeRefOrGetter<boolean | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  required?: MaybeRefOrGetter<boolean | undefined>;
  name?: MaybeRefOrGetter<string | undefined>;
  form?: MaybeRefOrGetter<string | undefined>;
  id?: MaybeRefOrGetter<string | undefined>;
  onBeforeChange?: (value: string, details: ChangeDetails<ColorSwatchPickerChangeReason>) => void;
  onChange?: (value: string, details: ChangeDetails<ColorSwatchPickerChangeReason>) => void;
}

export function useColorSwatchPicker(options: UseColorSwatchPickerOptions = {}) {
  const element = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'color-swatch-picker');
  const dir = useDirection(computed(() => toValue(options.dir)));
  const disabled = computed(() => toValue(options.disabled) === true);
  const required = computed(() => toValue(options.required) === true);

  const initialDefault = options.defaultValue ?? '';
  const model = useControllable<string, ColorSwatchPickerChangeReason>({
    value: options.modelValue,
    defaultValue: initialDefault,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const value = computed<string>(() => model.value.value);
  const normalizedValue = computed<string>(() => (value.value ? normalizeColorHex(value.value) : ''));

  const roving = useRovingFocus<string>({
    orientation: () => toValue(options.orientation) ?? 'both',
    dir,
    loop: () => toValue(options.loop) !== false,
    preferred: () => normalizedValue.value || undefined,
  });

  function select(color: string, init?: ChangeInit<ColorSwatchPickerChangeReason>): boolean {
    if (disabled.value)
      return false;
    return model.set(color, init ?? { reason: 'programmatic', source: 'api' });
  }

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

  const root = definePart(() => ({
    id: id.value,
    role: 'listbox' as const,
    dir: dir.value,
    'aria-disabled': disabled.value || undefined,
    'aria-required': required.value || undefined,
    'data-color-swatch-picker': '',
    'data-disabled': disabled.value ? '' : undefined,
  }), element.setRef);

  useAgentDescriptor({
    kind: 'color-swatch-picker',
    element: () => element.el.value,
    disabled: () => disabled.value,
    state: () => ({ value: value.value }),
    actions: {
      setValue: (raw: unknown) => {
        if (typeof raw === 'string')
          select(raw, { reason: 'programmatic', source: 'agent' });
      },
    },
  });

  return {
    id,
    value,
    normalizedValue,
    dir,
    disabled,
    required,
    hasInput: formControl.hasInput,
    roving,
    element: element.el,
    select,
    parts: {
      root,
      input: formControl.input,
    },
  };
}

export type UseColorSwatchPickerReturn = ReturnType<typeof useColorSwatchPicker>;

export interface UseColorSwatchPickerItemOptions {
  picker: UseColorSwatchPickerReturn;
  value: MaybeRefOrGetter<string>;
  label?: MaybeRefOrGetter<string | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
}

export function useColorSwatchPickerItem(options: UseColorSwatchPickerItemOptions) {
  const { picker } = options;
  const rawValue = computed(() => toValue(options.value));
  const parsed = computed(() => parseColor(rawValue.value));
  const norm = computed(() => normalizeColorHex(rawValue.value));
  const disabled = computed(() => picker.disabled.value || toValue(options.disabled) === true);
  const selected = computed(() => norm.value !== '' && picker.normalizedValue.value === norm.value);
  const cssColor = computed(() => (parsed.value ? hsvaToCss(parsed.value) : rawValue.value));
  const hasAlpha = computed(() => (parsed.value ? parsed.value.a < 1 : false));

  const rovingItem = picker.roving.item({
    key: () => norm.value,
    disabled: () => disabled.value,
  });

  const isNativeButton = useNativeButton(rovingItem.element);

  function onClick(event: MouseEvent): void {
    if (!disabled.value)
      picker.select(rawValue.value, { reason: 'press', source: 'user', event });
  }

  function onKeydown(event: KeyboardEvent): void {
    if (disabled.value)
      return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      picker.select(rawValue.value, { reason: 'keyboard', source: 'user', event });
      return;
    }
    rovingItem.onKeydown(event);
  }

  const item = definePart(() => ({
    role: 'option' as const,
    tabindex: disabled.value ? undefined : rovingItem.tabindex.value,
    disabled: isNativeButton.value && disabled.value ? true : undefined,
    'aria-selected': selected.value,
    'aria-label': toValue(options.label) || rawValue.value || 'Color option',
    'aria-disabled': disabled.value || undefined,
    'data-color': rawValue.value,
    'data-state': selected.value ? 'checked' : 'unchecked',
    'data-disabled': disabled.value ? '' : undefined,
    style: {
      background: hasAlpha.value
        ? `linear-gradient(${cssColor.value}, ${cssColor.value}), ${COLOR_CHECKERBOARD}`
        : cssColor.value,
    },
    onClick,
    onFocus: rovingItem.onFocus,
    onBlur: rovingItem.onBlur,
    onKeydown,
  }), rovingItem.ref);

  return {
    selected,
    disabled,
    cssColor,
    parts: { item },
  };
}
