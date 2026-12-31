import type { UseRepeaterItemReturn, UseRepeaterReturn } from './useRepeater';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectRepeaterContext,
  provide: provideRepeaterContext,
} = useContextFactory<UseRepeaterReturn>('repeater');

export const {
  inject: injectRepeaterItemContext,
  provide: provideRepeaterItemContext,
} = useContextFactory<UseRepeaterItemReturn>('repeater-item');
