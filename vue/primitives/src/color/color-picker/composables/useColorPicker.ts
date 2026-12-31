import type { ColorFormat, HSVA } from '@robonen/stdlib';
import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { PartRef } from '../../../core/parts';
import type { UsePopperContentOptions } from '../../../overlays/popper/composables/usePopperContent';
import { formatHsva, hsvaToCss, parseColor } from '@robonen/stdlib';
import { useControllable, useEyeDropper, useId } from '@robonen/vue';
import { computed, shallowRef, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useFormControl } from '../../../core/behaviors/useFormControl';
import { nativeButtonAttrs, useNativeButton } from '../../../core/behaviors/useNativeButton';
import { definePart, mergeParts, useElement } from '../../../core/parts';
import { DEFAULT_PICKER_HSVA, toHsva } from '../../../internal/color';
import { usePopper } from '../../../overlays/popper/composables/usePopper';
import { usePopperAnchor } from '../../../overlays/popper/composables/usePopperAnchor';
import { usePopperPopupContent } from '../../../overlays/popper/composables/usePopperPopupContent';

export type ColorPickerChangeReason = 'input' | 'eyedropper' | 'reset' | 'programmatic';
export type ColorPickerOpenReason = 'trigger' | 'dismiss' | 'programmatic';

export interface UseColorPickerOptions {
  /** Controlled color string (`#hex`, `rgb(...)`, `hsl(...)`). */
  modelValue?: MaybeRefOrGetter<string | undefined>;
  /** Initial uncontrolled color string. @default '#3b82f6' */
  defaultValue?: string;
  /** Output serialization format. @default 'hex' */
  format?: MaybeRefOrGetter<ColorFormat | undefined>;
  /** Controlled popup open state. */
  open?: MaybeRefOrGetter<boolean | undefined>;
  defaultOpen?: boolean;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  required?: MaybeRefOrGetter<boolean | undefined>;
  name?: MaybeRefOrGetter<string | undefined>;
  form?: MaybeRefOrGetter<string | undefined>;
  id?: MaybeRefOrGetter<string | undefined>;
  onBeforeChange?: (value: string, details: ChangeDetails<ColorPickerChangeReason>) => void;
  onChange?: (value: string, details: ChangeDetails<ColorPickerChangeReason>) => void;
  onOpenChange?: (open: boolean, details: ChangeDetails<ColorPickerOpenReason>) => void;
}

export function useColorPicker(options: UseColorPickerOptions = {}) {
  const rootEl = useElement<HTMLElement>();
  const triggerEl = useElement<HTMLElement>();
  const eyeDropperEl = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'color-picker');
  const contentId = useId(undefined, 'color-picker-content');
  const format = computed<ColorFormat>(() => toValue(options.format) ?? 'hex');
  const disabled = computed(() => toValue(options.disabled) === true);
  const readonly = computed(() => toValue(options.readonly) === true);
  const required = computed(() => toValue(options.required) === true);

  const initialDefault = options.defaultValue ?? '#3b82f6';
  const model = useControllable<string, ColorPickerChangeReason>({
    value: options.modelValue,
    defaultValue: initialDefault,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const openModel = useControllable<boolean, ColorPickerOpenReason>({
    value: options.open,
    defaultValue: options.defaultOpen ?? false,
    onChange: options.onOpenChange,
  });

  const open = computed(() => openModel.value.value);
  const value = computed<string>(() => model.value.value);
  // Preserve last non-degenerate hue when dragging saturation/value to 0 (white/black/gray).
  const preservedHue = shallowRef<number>(toHsva(initialDefault, DEFAULT_PICKER_HSVA).h);

  const hsva = computed<HSVA>((prev) => {
    const parsed = toHsva(value.value, DEFAULT_PICKER_HSVA);
    const next = parsed.s === 0 || parsed.v === 0
      ? { h: preservedHue.value, s: parsed.s, v: parsed.v, a: parsed.a }
      : parsed;
    if (prev && prev.h === next.h && prev.s === next.s && prev.v === next.v && prev.a === next.a)
      return prev;
    return next;
  });
  const cssColor = computed<string>(() => hsvaToCss(hsva.value));

  const eyeDropperApi = useEyeDropper();
  const eyeDropperSupported = eyeDropperApi.isSupported;

  function setColor(next: string | HSVA, init?: ChangeInit<ColorPickerChangeReason>): boolean {
    if (disabled.value || readonly.value)
      return false;
    const parsed = typeof next === 'string' ? parseColor(next) : next;
    if (!parsed)
      return false;
    if (typeof next !== 'string' || (parsed.s > 0 && parsed.v > 0))
      preservedHue.value = parsed.h;
    const serialized = formatHsva(parsed, format.value);
    return model.set(serialized, init ?? { reason: 'programmatic', source: 'api' });
  }

  function setOpen(next: boolean, init?: ChangeInit<ColorPickerOpenReason>): boolean {
    if (disabled.value && next)
      return false;
    return openModel.set(next, init ?? { reason: 'programmatic', source: 'api' });
  }

  async function pickEyeDropper(): Promise<boolean> {
    if (disabled.value || readonly.value || !eyeDropperSupported.value)
      return false;
    try {
      const result = await eyeDropperApi.open();
      if (result?.sRGBHex)
        return setColor(result.sRGBHex, { reason: 'eyedropper', source: 'user' });
    }
    catch {
      // User cancelled EyeDropper or API rejected.
    }
    return false;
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

  const isTriggerNativeButton = useNativeButton(triggerEl.el);
  const isEyeDropperNativeButton = useNativeButton(eyeDropperEl.el);

  function onTriggerClick(event: MouseEvent): void {
    if (!disabled.value)
      setOpen(!open.value, { reason: 'trigger', source: 'user', event });
  }

  function onEyeDropperClick(): void {
    void pickEyeDropper();
  }

  const root = definePart(() => mergeParts(anchor.parts.anchor.value, {
    id: id.value,
    'data-color-picker': '',
    'data-state': open.value ? 'open' : 'closed',
    'data-disabled': disabled.value ? '' : undefined,
  }), rootEl.setRef);

  const trigger = definePart(() => ({
    ...nativeButtonAttrs(isTriggerNativeButton.value, disabled.value),
    'aria-haspopup': 'dialog' as const,
    'aria-expanded': open.value,
    'aria-controls': open.value ? contentId.value : undefined,
    'data-state': open.value ? 'open' : 'closed',
    onClick: onTriggerClick,
  }), triggerEl.setRef);

  const eyeDropper = definePart(() => ({
    ...nativeButtonAttrs(isEyeDropperNativeButton.value, disabled.value || readonly.value || !eyeDropperSupported.value),
    onClick: onEyeDropperClick,
  }), eyeDropperEl.setRef);

  useAgentDescriptor({
    kind: 'color-picker',
    element: () => rootEl.el.value,
    disabled: () => disabled.value,
    state: () => ({
      value: value.value,
      open: open.value,
    }),
    actions: {
      setValue: (raw: unknown) => {
        if (typeof raw === 'string')
          setColor(raw, { reason: 'input', source: 'agent' });
      },
      setOpen: (next: unknown) => {
        setOpen(Boolean(next), { reason: 'programmatic', source: 'agent' });
      },
    },
  });

  return {
    id,
    contentId,
    value,
    hsva,
    cssColor,
    format,
    open,
    disabled,
    readonly,
    required,
    hasInput: formControl.hasInput,
    eyeDropperSupported,
    popper,
    element: rootEl.el,
    triggerElement: triggerEl.el,
    setColor,
    setOpen,
    pickEyeDropper,
    parts: {
      root,
      trigger,
      eyeDropper,
      input: formControl.input,
    },
  };
}

export type UseColorPickerReturn = ReturnType<typeof useColorPicker>;

export interface UseColorPickerContentOptions extends Omit<UsePopperContentOptions, 'popper'> {
  picker: UseColorPickerReturn;
  presenceRef?: PartRef;
}

export function useColorPickerContent(options: UseColorPickerContentOptions) {
  const { picker, presenceRef, ...popperOptions } = options;
  return usePopperPopupContent({
    popper: picker.popper,
    open: picker.open,
    ignoreOutside: picker.triggerElement,
    onDismiss: () => {
      picker.setOpen(false, { reason: 'dismiss', source: 'user' });
    },
    focusScope: true,
    returnFocusTo: picker.triggerElement,
    extraRef: presenceRef,
    ...popperOptions,
    attrs: () => ({
      id: picker.contentId.value,
      role: 'dialog' as const,
      'aria-label': 'Color picker',
      'data-state': picker.open.value ? 'open' : 'closed',
    }),
  });
}
