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

export type AlphaSliderOrientation = ColorChannelSliderOrientation;
export type AlphaSliderDirection = ColorChannelSliderDirection;
export type AlphaSliderAction = ColorChannelSliderAction;

export type UseAlphaSliderOptions = UseColorChannelSliderOptions;

/**
 * 1D alpha/opacity slider (`0–1`). Works standalone (`useControllable<HSVA>`)
 * or synchronizes directly with an ancestor `ColorField` cluster without RGB
 * round-tripping.
 */
export function useAlphaSlider(options: UseAlphaSliderOptions = {}) {
  const slider = useColorChannelSlider(options, {
    max: 1,
    defaultStep: 0.01,
    minDecimals: 2,
    cssVar: '--alpha-slider-color',
    readValue: hsva => hsva.a,
    writeValue: (colorState, next, details) => colorState.setAlpha(round(clampChannel(next, 1), 6), details),
    formatColorCss: (hsva) => {
      const { r, g, b } = hsvToRgb(hsva);
      return `rgb(${r}, ${g}, ${b})`;
    },
    formatFormValue: value => value,
    agentKind: 'alpha-slider',
    agentState: value => ({ value, alpha: value }),
    agentExtraActionName: 'setAlpha',
  });

  return {
    hsva: slider.hsva,
    alpha: slider.value,
    percent: slider.percent,
    opaqueColor: slider.colorCss,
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
    setAlpha: slider.setValue,
    stepBy: slider.stepBy,
    commit: slider.commit,
    reset: slider.reset,
    onThumbKeydown: slider.onThumbKeydown,
    bindThumb: slider.bindThumb,
    parts: slider.parts,
  };
}

export type UseAlphaSliderReturn = ReturnType<typeof useAlphaSlider>;

export interface UseAlphaSliderThumbOptions {
  slider: Pick<
    UseAlphaSliderReturn,
    | 'alpha' | 'percent' | 'orientation' | 'flipped' | 'disabled' | 'readonly'
    | 'labelId' | 'valueText' | 'onThumbKeydown' | 'bindThumb'
  >;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
}

export function useAlphaSliderThumb(options: UseAlphaSliderThumbOptions) {
  const { slider } = options;
  const thumb = useColorChannelSliderThumb(slider, options.labelled, {
    defaultLabel: 'Alpha',
    max: 1,
    getValue: () => slider.alpha.value,
    toValueNow: value => value,
    defaultValueText: value => `${Math.round(value * 100)}%`,
  });

  return {
    alpha: slider.alpha,
    ...thumb,
  };
}

export type UseAlphaSliderThumbReturn = ReturnType<typeof useAlphaSliderThumb>;
