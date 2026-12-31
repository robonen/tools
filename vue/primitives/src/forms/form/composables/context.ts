import type { UseFormPrimitiveReturn } from './useForm';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectFormPrimitiveContext,
  provide: provideFormPrimitiveContext,
} = useContextFactory<UseFormPrimitiveReturn>('form-primitive');
