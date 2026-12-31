import type { UseColorSwatchPickerReturn } from './useColorSwatchPicker';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectColorSwatchPickerContext,
  provide: provideColorSwatchPickerContext,
} = useContextFactory<UseColorSwatchPickerReturn>('color-swatch-picker');
