import type { MaybeRefOrGetter } from 'vue';
import type { UseSliderReturn } from './useSlider';
import { useElementSize } from '@robonen/vue';
import { computed, onScopeDispose, toValue } from 'vue';
import { toFormValue, useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { getDefaultThumbLabel, getThumbInBoundsOffset } from './utils';

/** What a thumb needs from its slider (`useSlider`). */
export type SliderMembership = Pick<
  UseSliderReturn,
  'values' | 'min' | 'max' | 'orientation' | 'disabled' | 'thumbAlignment' | 'flipped' | 'name' | 'form'
  | 'valueText' | 'percentOf' | 'register' | 'indexOf' | 'onThumbKeydown' | 'reset'
>;

export interface UseSliderThumbOptions {
  /** The slider this thumb moves (`useSlider`). */
  slider: SliderMembership;
  /**
   * Whether the thumb has a name of its own (`aria-label` or
   * `aria-labelledby`). Without one, thumbs of a range are named
   * "Minimum"/"Maximum" (or "Value n of m").
   *
   * @default false
   */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * One thumb of a slider (`role="slider"`): the value at its index, in the
 * order the thumbs were created. Arrow keys step it (Shift and PageUp/PageDown
 * by `largeStep` steps), Home/End move it to the ends. Positioned along the
 * track by its value. Returns its index, value and the parts to bind:
 * `thumb`, and `input`, a hidden form field rendered inside it when the slider
 * has a name.
 *
 * @example
 * const { parts: { thumb } } = useSliderThumb({ slider });
 * // <span v-bind="thumb" :ref="thumb.ref" aria-label="Volume" />
 */
export function useSliderThumb(options: UseSliderThumbOptions) {
  const { slider } = options;
  const element = useElement<HTMLElement>();
  const key = Symbol('slider-thumb');

  const unregister = slider.register({ key, el: () => element.el.value });
  onScopeDispose(unregister);

  const index = computed(() => slider.indexOf(key));
  const value = computed(() => slider.values.value[index.value] ?? slider.min.value);
  const percent = computed(() => slider.percentOf(value.value));
  const disabled = computed(() => slider.disabled.value);

  // The thumb's size matters only to keep it inside the track.
  const { width, height } = useElementSize(() => (slider.thumbAlignment.value === 'contain' ? element.el.value : null));

  const style = computed(() => {
    const horizontal = slider.orientation.value === 'horizontal';
    const flipped = slider.flipped.value;
    let position = `${percent.value}%`;

    if (slider.thumbAlignment.value === 'contain') {
      const size = horizontal ? width.value : height.value;
      // +1 when the thumb's edge is the low end of the track, -1 when it is the high end.
      const sign = (horizontal ? flipped : !flipped) ? -1 : 1;
      const offset = size === 0 ? 0 : getThumbInBoundsOffset(size, percent.value, sign);

      if (offset !== 0)
        position = `calc(${position} + ${offset}px)`;
    }

    const edge = horizontal ? (flipped ? 'right' : 'left') : (flipped ? 'bottom' : 'top');
    return { [edge]: position };
  });

  const thumb = definePart(() => {
    const total = slider.values.value.length;
    const format = slider.valueText();

    return {
      role: 'slider',
      tabindex: disabled.value ? undefined : 0,
      'aria-label': toValue(options.labelled) ? undefined : getDefaultThumbLabel(index.value, total),
      'aria-valuemin': slider.min.value,
      'aria-valuemax': slider.max.value,
      'aria-valuenow': value.value,
      'aria-valuetext': format ? format(value.value, index.value) : undefined,
      'aria-orientation': slider.orientation.value,
      'aria-disabled': disabled.value || undefined,
      'data-disabled': disabled.value ? '' : undefined,
      'data-orientation': slider.orientation.value,
      style: style.value,
      onKeydown: (event: KeyboardEvent) => {
        slider.onThumbKeydown(index.value, event);
      },
    };
  }, element.setRef);

  const formControl = useFormControl({
    name: () => {
      const name = slider.name();
      return name && slider.values.value.length > 1 ? `${name}[]` : name;
    },
    value: () => toFormValue(value.value),
    disabled: () => disabled.value,
    form: () => slider.form(),
    onReset: () => slider.reset(),
  });

  return {
    /** The thumb's position among the slider's values. */
    index,
    /** The value it moves. */
    value,
    /** Where it sits on the track, in percent from the start. */
    percent,
    disabled,
    /** The thumb element once bound. */
    element: element.el,
    /** Whether a hidden form input should render (the slider has a name). */
    hasInput: formControl.hasInput,
    parts: { thumb, input: formControl.input },
  };
}

export type UseSliderThumbReturn = ReturnType<typeof useSliderThumb>;
