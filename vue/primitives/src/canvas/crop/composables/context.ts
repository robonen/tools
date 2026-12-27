import type { UseCropReturn } from './useCrop';
import { useContextFactory } from '@robonen/vue';

export type CropContext = UseCropReturn;

export const {
  inject: injectCropContext,
  provide: provideCropContext,
} = useContextFactory<CropContext>('crop');

export const useCropContext = injectCropContext;
