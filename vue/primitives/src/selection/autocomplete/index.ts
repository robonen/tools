export { default as AutocompleteClear } from './components/AutocompleteClear.vue';
export type { AutocompleteClearProps } from './components/AutocompleteClear.vue';
export { default as AutocompleteContent } from './components/AutocompleteContent.vue';
export type { AutocompleteContentProps } from './components/AutocompleteContent.vue';
export { default as AutocompleteInput } from './components/AutocompleteInput.vue';
export type { AutocompleteInputProps } from './components/AutocompleteInput.vue';
export { default as AutocompleteItem } from './components/AutocompleteItem.vue';
export type { AutocompleteItemProps } from './components/AutocompleteItem.vue';
export { default as AutocompleteRoot } from './components/AutocompleteRoot.vue';
export type { AutocompleteRootProps } from './components/AutocompleteRoot.vue';
export { injectAutocompleteContext, provideAutocompleteContext } from './composables/context';
export { useAutocomplete, useAutocompleteContent, useAutocompleteItem } from './composables/useAutocomplete';
export type {
  AutocompleteChangeReason,
  AutocompleteKeyAction,
  AutocompleteOption,
  UseAutocompleteContentOptions,
  UseAutocompleteItemOptions,
  UseAutocompleteOptions,
  UseAutocompleteReturn,
} from './composables/useAutocomplete';
