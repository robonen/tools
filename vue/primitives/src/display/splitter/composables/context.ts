import type { UseSplitterGroupReturn } from './useSplitter';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectSplitterGroupContext,
  provide: provideSplitterGroupContext,
} = useContextFactory<UseSplitterGroupReturn>('splitter-group');
