import type { UseHueSliderReturn } from './useHueSlider';
import { useContextFactory } from '@robonen/vue';

export type HueSliderContext = UseHueSliderReturn;

const Ctx = useContextFactory<UseHueSliderReturn>('hue-slider');

export const provideHueSliderContext = Ctx.provide;
export const injectHueSliderContext = Ctx.inject;
export const useHueSliderContext = Ctx.inject;
