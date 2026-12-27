import type { UseAlphaSliderReturn } from './useAlphaSlider';
import { useContextFactory } from '@robonen/vue';

export type AlphaSliderContext = UseAlphaSliderReturn;

const Ctx = useContextFactory<UseAlphaSliderReturn>('alpha-slider');

export const provideAlphaSliderContext = Ctx.provide;
export const injectAlphaSliderContext = Ctx.inject;
export const useAlphaSliderContext = Ctx.inject;
