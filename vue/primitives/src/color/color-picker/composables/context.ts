import type { UseColorPickerReturn } from './useColorPicker';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectColorPickerContext,
  provide: provideColorPickerContext,
} = useContextFactory<UseColorPickerReturn>('color-picker');
