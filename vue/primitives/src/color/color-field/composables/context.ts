import type { ChangeInit } from '@robonen/vue';
import type { ComputedRef, Ref } from 'vue';
import type { HSV, HSVA, RGB } from '../../../internal/color';
import { useContextFactory } from '@robonen/vue';

/** CSS color string formats `ColorFieldRoot` can serialize the value to. */
export type ColorFormat = 'hsva' | 'hex' | 'hex8' | 'rgb' | 'rgba' | 'hsl' | 'hsla';

/** Reasons attached to color state transitions across `color/*` primitives. */
export type ColorChangeReason = 'pointer' | 'keyboard' | 'input' | 'reset' | 'api';

/**
 * Shared color state surfaced by `ColorFieldRoot` (`useColorField`) and
 * consumed by descendant sub-pickers (`ColorArea`, `HueSlider`, `AlphaSlider`,
 * `ColorFieldInput`, `ColorFieldSwatch`, `ColorFieldLabel`,
 * `ColorFieldHiddenInput`).
 */
export interface ColorFieldContext {
  /** Canonical reactive HSVA color shared across the cluster. */
  hsva: Ref<HSVA>;
  /** Derived RGB channels (`0..255`). */
  rgb: ComputedRef<RGB>;
  /** Derived HSV channels (without alpha). */
  hsv: ComputedRef<HSV>;
  /** CSS `rgba(...)` string for live painting. */
  cssColor: ComputedRef<string>;
  /** `#rrggbb` string. */
  hex: ComputedRef<string>;
  /** `#rrggbbaa` string. */
  hex8: ComputedRef<string>;
  /** `rgba(...)` string. */
  rgbaString: ComputedRef<string>;
  /** `hsla(...)` string. */
  hslaString: ComputedRef<string>;
  /** Formatted string in the configured `format` (`rgba` when `format === 'hsva'`). */
  formatted: ComputedRef<string>;
  /** Configured output format. */
  format: ComputedRef<ColorFormat>;
  /** Whether interaction across the cluster is disabled. */
  disabled: ComputedRef<boolean>;
  /** Whether interaction across the cluster is read-only. */
  readonly: ComputedRef<boolean>;
  /** Accessible label id registered by `ColorFieldLabel`, if mounted. */
  labelId: Ref<string | undefined>;
  /** Generated/explicit id of `ColorFieldInput` so `ColorFieldLabel` can target `for`. */
  inputId: ComputedRef<string>;
  /** Whether a `ColorFieldInput` is registered inside this field. */
  hasTextInput: ComputedRef<boolean>;
  /** Register a `ColorFieldInput` element getter; returns unregister cleanup. */
  registerInput: (getEl: () => HTMLInputElement | HTMLElement | null) => () => void;
  /** Replace all HSVA channels at once while updating remembered hue. */
  setHsva: (next: HSVA, details?: ChangeInit<ColorChangeReason>) => boolean;
  /** Set hue (`0..360`), preserving saturation, value, and alpha. */
  setHue: (hue: number, details?: ChangeInit<ColorChangeReason>) => boolean;
  /** Set saturation (`0..1`), preserving hue (even across `s = 0`), value, and alpha. */
  setSaturation: (saturation: number, details?: ChangeInit<ColorChangeReason>) => boolean;
  /** Set value/brightness (`0..1`), preserving hue (even across `v = 0`), saturation, and alpha. */
  setValue: (value: number, details?: ChangeInit<ColorChangeReason>) => boolean;
  /** Set alpha (`0..1`), preserving hue, saturation, and value. */
  setAlpha: (alpha: number, details?: ChangeInit<ColorChangeReason>) => boolean;
  /** Set saturation and value/brightness together (used by `ColorArea`). */
  setSaturationValue: (saturation: number, value: number, details?: ChangeInit<ColorChangeReason>) => boolean;
  /** Notify listeners that an interactive drag or edit committed. */
  commit: () => void;
  /** Restore the initial `defaultValue` (invoked on `form.reset()`). */
  reset: () => boolean;
  /** Register a `ColorFieldLabel` id getter; returns unregister cleanup. */
  registerLabel: (getId: () => string) => () => void;
}

const FieldCtx = useContextFactory<ColorFieldContext>('color-field');

export const provideColorFieldContext = FieldCtx.provide;
export const injectColorFieldContext = FieldCtx.inject;
export const useColorFieldContext = FieldCtx.inject;
