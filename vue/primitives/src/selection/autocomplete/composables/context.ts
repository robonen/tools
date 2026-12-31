import type { UseAutocompleteReturn } from './useAutocomplete';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectAutocompleteContext,
  provide: provideAutocompleteContext,
} = useContextFactory<UseAutocompleteReturn>('autocomplete');
