import type { Ref } from 'vue';
import type { UseWaveformReturn } from './useWaveform';
import type { WaveformRegionEdge } from './utils';
import { useContextFactory } from '@robonen/vue';

export type WaveformContext = UseWaveformReturn;

const ctx = useContextFactory<WaveformContext>('WaveformContext');

export const provideWaveformContext = ctx.provide;
export const injectWaveformContext = ctx.inject;
export const useWaveformContext = ctx.inject;

export interface WaveformRegionContext {
  id: Ref<string>;
  start: Ref<number>;
  end: Ref<number>;
  selected: Ref<boolean>;
  trim: (edge: WaveformRegionEdge, seconds: number, commit?: boolean) => void;
}

const regionCtx = useContextFactory<WaveformRegionContext>('WaveformRegionContext');

export const provideWaveformRegionContext = regionCtx.provide;
export const injectWaveformRegionContext = regionCtx.inject;
export const useWaveformRegionContext = regionCtx.inject;
