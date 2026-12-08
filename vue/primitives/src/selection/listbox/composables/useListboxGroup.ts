import { useId } from '@robonen/vue';
import { definePart } from '../../../core/parts';

/** A labelled group of options: bind `group` on the container and `label` on its heading. */
export function useListboxGroup() {
  const labelId = useId(undefined, 'listbox-group-label');

  const group = definePart(() => ({ role: 'group', 'aria-labelledby': labelId.value }));
  const label = definePart(() => ({ id: labelId.value }));

  return { parts: { group, label } };
}
