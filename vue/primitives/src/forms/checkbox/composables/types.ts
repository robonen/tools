/** A checkbox is checked, unchecked, or `'indeterminate'` (mixed). */
export type CheckedState = boolean | 'indeterminate';

/** The `data-state` of a checkbox and its indicator. */
export function checkedStateName(state: CheckedState): 'checked' | 'unchecked' | 'indeterminate' {
  if (state === 'indeterminate')
    return 'indeterminate';

  return state ? 'checked' : 'unchecked';
}
