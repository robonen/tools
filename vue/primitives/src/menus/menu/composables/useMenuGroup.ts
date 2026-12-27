import { useId } from '@robonen/vue';
import { definePart, useElement } from '../../../core/parts';

/**
 * Items that belong together (`role="group"`), named by its `label` part
 * while one is bound.
 */
export function useMenuGroup() {
  const labelId = useId(undefined, 'menu-group-label');
  const label = useElement<HTMLElement>();

  const group = definePart(() => ({
    role: 'group',
    'aria-labelledby': label.el.value ? labelId.value : undefined,
  }));

  const labelPart = definePart(() => ({ id: labelId.value }), label.setRef);

  return {
    labelId,
    parts: { group, label: labelPart },
  };
}

export type UseMenuGroupReturn = ReturnType<typeof useMenuGroup>;
