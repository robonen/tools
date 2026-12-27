import type { UseEditableReturn } from './useEditable';
import { useContextFactory } from '@robonen/vue';

/** What an editable shares with its parts: the whole `useEditable` result. */
export type EditableContext = UseEditableReturn;

export const {
  inject: injectEditableContext,
  provide: provideEditableContext,
} = useContextFactory<EditableContext>('editable');
