import type { UseDateFieldReturn } from './useDateField';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectDateFieldContext,
  provide: provideDateFieldContext,
} = useContextFactory<UseDateFieldReturn>('date-field');
