import { definePart } from '../../../core/parts';

/**
 * A horizontal divider between sections of a menu (`role="separator"`).
 */
export function useMenuSeparator() {
  const separator = definePart(() => ({
    role: 'separator',
    'aria-orientation': 'horizontal',
  }));

  return {
    parts: { separator },
  };
}

export type UseMenuSeparatorReturn = ReturnType<typeof useMenuSeparator>;
