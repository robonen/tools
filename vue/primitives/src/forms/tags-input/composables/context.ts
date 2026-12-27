import type { TagValue, UseTagsInputReturn } from './useTagsInput';
import type { UseTagsInputItemReturn } from './useTagsInputItem';
import { useContextFactory } from '@robonen/vue';

/** What a tags input shares with its parts: the whole `useTagsInput` result. */
export type TagsInputContext = UseTagsInputReturn<TagValue>;
/** What a tag shares with its text and delete button. */
export type TagsInputItemContext = UseTagsInputItemReturn;

export const {
  inject: injectTagsInputContext,
  provide: provideTagsInputContext,
} = useContextFactory<TagsInputContext>('tags-input');

export const {
  inject: injectTagsInputItemContext,
  provide: provideTagsInputItemContext,
} = useContextFactory<TagsInputItemContext>('tags-input-item');
