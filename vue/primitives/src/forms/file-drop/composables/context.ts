import type { UseFileDropReturn } from './useFileDrop';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectFileDropContext,
  provide: provideFileDropContext,
} = useContextFactory<UseFileDropReturn>('file-drop');
