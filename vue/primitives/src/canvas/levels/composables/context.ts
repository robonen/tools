import type { UseLevelsReturn } from './useLevels';
import { useContextFactory } from '@robonen/vue';

export type LevelsContext = UseLevelsReturn;

export const {
  inject: injectLevelsContext,
  provide: provideLevelsContext,
} = useContextFactory<LevelsContext>('levels');

export const useLevelsContext = injectLevelsContext;
