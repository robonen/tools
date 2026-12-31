import type { MaybeRefOrGetter } from 'vue';
import type {
  ColorChannelSliderAction,
  ColorChannelSliderDirection,
  ColorChannelSliderOrientation,
  UseColorChannelSliderOptions,
} from '../../composables/useColorChannelSlider';
import { round } from '@robonen/stdlib';
import { clampChannel, hsvToRgb } from '../../../internal/color';
import { useColorChannelSlider, useColorChannelSliderThumb } from '../../composables/useColorChannelSlider';

export type HueSliderOrientation = ColorChannelSliderOrientation;
export type HueSliderDirection = ColorChannelSliderDirection;
export type HueSliderAction = ColorChannelSliderAction;

export type UseHueSliderOptions = UseColorChannelSliderOptions;

/**
 * 1D hue slider (`0–360°`). Works standalone (`useControllable<HSVA>`) or
 * synchronizes directly with an ancestor `ColorField` cluster without RGB
 * round-tripping.
 */
export function useHueSlider(options: UseHueSliderOptions = {}) {
  const slider = useColorChannelSlider(options, {
    max: 360,
    defaultStep: 1,
    cssVar: '--hue-slider-color',
    readValue: hsva => hsva.h,
    writeValue: (colorState, next, details) => colorState.setHue(clampChannel(next, 360), details),
    formatColorCss: (hsva) => {
      const { r, g, b } = hsvToRgb({ h: hsva.h, s: 1, v: 1 });
      return `rgb(${r}, ${g}, ${b})`;
    },
    formatFormValue: value => round(value, 2),
    agentKind: 'hue-slider',
    agentState: value => ({ value: Math.round(value), hue: value }),
    agentExtraActionName: 'setHue',
  });

  return {
    hsva: slider.hsva,
    hue: slider.value,
    percent: slider.percent,
    hueColor: slider.colorCss,
    step: slider.step,
    largeStep: slider.largeStep,
    orientation: slider.orientation,
    dir: slider.dir,
    direction: slider.direction,
    inverted: slider.inverted,
    flipped: slider.flipped,
    disabled: slider.disabled,
    readonly: slider.readonly,
    labelId: slider.labelId,
    element: slider.element,
    trackRef: slider.trackRef,
    hasInput: slider.hasInput,
    valueText: slider.valueText,
    setHue: slider.setValue,
    stepBy: slider.stepBy,
    commit: slider.commit,
    reset: slider.reset,
    onThumbKeydown: slider.onThumbKeydown,
    bindThumb: slider.bindThumb,
    parts: slider.parts,
  };
}

export type UseHueSliderReturn = ReturnType<typeof useHueSlider>;

export interface UseHueSliderThumbOptions {
  slider: Pick<
    UseHueSliderReturn,
    | 'hue' | 'percent' | 'orientation' | 'flipped' | 'disabled' | 'readonly'
    | 'labelId' | 'valueText' | 'onThumbKeydown' | 'bindThumb'
  >;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
}

export function useHueSliderThumb(options: UseHueSliderThumbOptions) {
  const { slider } = options;
  const thumb = useColorChannelSliderThumb(slider, options.labelled, {
    defaultLabel: 'Hue',
    max: 360,
    getValue: () => slider.hue.value,
    toValueNow: value => Math.round(value),
    defaultValueText: value => `${Math.round(value)}°`,
  });

  return {
    hue: slider.hue,
    ...thumb,
  };
}

export type UseHueSliderThumbReturn = ReturnType<typeof useHueSliderThumb>;
