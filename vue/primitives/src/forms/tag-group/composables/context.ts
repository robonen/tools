import type { UseTagGroupItemReturn, UseTagGroupReturn } from './useTagGroup';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectTagGroupContext,
  provide: provideTagGroupContext,
} = useContextFactory<UseTagGroupReturn>('tag-group');

export const {
  inject: injectTagGroupItemContext,
  provide: provideTagGroupItemContext,
} = useContextFactory<UseTagGroupItemReturn>('tag-group-item');
