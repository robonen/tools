import type { UseMaskedInputReturn } from './useMaskedInput';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectMaskedInputContext,
  provide: provideMaskedInputContext,
} = useContextFactory<UseMaskedInputReturn>('masked-input');
