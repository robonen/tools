import type { MaybeRefOrGetter } from 'vue';
import type { TagValue, UseTagsInputReturn } from './useTagsInput';
import { isEqual } from '@robonen/stdlib';
import { useId } from '@robonen/vue';
import { computed, toValue } from 'vue';
import { definePart } from '../../../core/parts';

/** What a tag needs from its tags input (`useTagsInput`). */
export type TagsInputMembership<T extends TagValue = TagValue> = Pick<UseTagsInputReturn<T>, 'tags' | 'selected' | 'disabled' | 'display' | 'removeAt'>;

export interface UseTagsInputItemOptions<T extends TagValue = TagValue> {
  /** The tags input it belongs to (`useTagsInput`). */
  tags: TagsInputMembership<T>;
  /** The tag. */
  value: MaybeRefOrGetter<T>;
  /** Its position; needed when the same tag may appear twice. @default the first equal tag */
  index?: MaybeRefOrGetter<number | undefined>;
  /** Disables this tag alone: it cannot be removed. */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * One tag of a tags input: the `item`, its `text` and a `delete` button
 * ("Remove <text>" unless given an `aria-label`). `data-state="active"` marks
 * the tag the keyboard selected.
 *
 * @example
 * const { parts: { item, text, delete: remove } } = useTagsInputItem({ tags, value: tag, index: i });
 */
export function useTagsInputItem<T extends TagValue = TagValue>(options: UseTagsInputItemOptions<T>) {
  const { tags } = options;
  const textId = useId(undefined, 'tags-input-item');

  const index = computed(() => {
    const explicit = toValue(options.index);

    if (explicit !== undefined)
      return explicit;

    const value = toValue(options.value);
    return tags.tags.value.findIndex(tag => isEqual(tag, value));
  });

  const text = computed(() => tags.display(toValue(options.value)));
  const selected = computed(() => index.value !== -1 && tags.selected.value === index.value);
  const disabled = computed(() => tags.disabled.value || toValue(options.disabled) === true);

  const state = () => ({
    'data-state': selected.value ? 'active' : 'inactive',
    'data-disabled': disabled.value ? '' : undefined,
  });

  const item = definePart(() => ({
    'aria-labelledby': textId.value,
    'aria-current': selected.value ? 'true' : undefined,
    ...state(),
  }));

  const textPart = definePart(() => ({ id: textId.value }));

  const deleteButton = definePart(() => ({
    type: 'button',
    tabindex: -1,
    'aria-label': `Remove ${text.value}`,
    disabled: disabled.value || undefined,
    ...state(),
    onClick: (event: MouseEvent) => {
      if (!disabled.value)
        tags.removeAt(index.value, { reason: 'remove', source: 'user', event });
    },
  }));

  return {
    index,
    /** The tag's text. */
    text,
    selected,
    disabled,
    parts: { item, text: textPart, delete: deleteButton },
  };
}

export type UseTagsInputItemReturn = ReturnType<typeof useTagsInputItem>;
