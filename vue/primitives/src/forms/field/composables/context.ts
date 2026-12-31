import type { UseFieldPrimitiveReturn } from './useField';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectFieldContext,
  provide: provideFieldContext,
} = useContextFactory<UseFieldPrimitiveReturn>('field');
