import type { MaybeRefOrGetter } from 'vue';
import type { HistogramBarChannel, HistogramChannel, HistogramData, HistogramScaleType } from './utils';
import { computed, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, useElement } from '../../../core/parts';
import {
  HISTOGRAM_CHANNEL_COLORS,
  getChannelBins,
  histogramMax,
  isSingleChannelData,
  projectBars,
} from './utils';

const EMPTY_DATA: number[] = [];

export interface UseHistogramOptions {
  /** Bin counts (`number[]` or per-channel record). @default [] */
  data?: MaybeRefOrGetter<HistogramData | undefined>;
  /** Primary channel (`'l'`/`'r'`/`'g'`/`'b'`/`'rgb'`). @default 'l' */
  channel?: MaybeRefOrGetter<HistogramChannel | undefined>;
  /** Requested bin count. @default 256 */
  bins?: MaybeRefOrGetter<number | undefined>;
  /** Bar-height mapping (`'linear'` or `'log'`). @default 'linear' */
  scaleType?: MaybeRefOrGetter<HistogramScaleType | undefined>;
  /** Disable / dim the histogram. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Use `role="group"` instead of `role="img"`. @default false */
  group?: MaybeRefOrGetter<boolean | undefined>;
  /** Register an agent bridge descriptor. @default true */
  agent?: boolean;
}

export function useHistogram(options: UseHistogramOptions = {}) {
  const element = useElement<HTMLElement>();

  const data = computed<HistogramData>(() => toValue(options.data) ?? EMPTY_DATA);
  const channel = computed<HistogramChannel>(() => toValue(options.channel) ?? 'l');
  const bins = computed<number>(() => toValue(options.bins) ?? 256);
  const scaleType = computed<HistogramScaleType>(() => toValue(options.scaleType) ?? 'linear');
  const disabled = computed<boolean>(() => toValue(options.disabled) === true);
  const group = computed<boolean>(() => toValue(options.group) === true);

  const primaryChannel = computed<HistogramBarChannel>(() =>
    channel.value === 'rgb' ? 'l' : channel.value);

  const summaryChannels = computed<HistogramBarChannel[]>(() =>
    channel.value === 'rgb' ? ['r', 'g', 'b'] : [primaryChannel.value]);

  const hasData = computed<boolean>(() => {
    const raw = data.value;
    for (const ch of summaryChannels.value) {
      const binsForChannel = getChannelBins(raw, ch, primaryChannel.value);
      if (histogramMax(binsForChannel) > 0)
        return true;
    }
    if (isSingleChannelData(raw) && raw.length > 0 && histogramMax(raw) > 0)
      return true;
    return false;
  });

  function bars(ch: HistogramBarChannel): number[] {
    const binsForChannel = getChannelBins(data.value, ch, primaryChannel.value);
    return projectBars(binsForChannel, scaleType.value);
  }

  const ariaLabel = computed<string>(() => {
    const channelName = channel.value === 'rgb' ? 'RGB' : channel.value.toUpperCase();
    return hasData.value
      ? `Histogram, ${channelName}`
      : `Histogram, ${channelName}, no data`;
  });

  const root = definePart(() => ({
    role: (group.value ? 'group' : 'img') as 'group' | 'img',
    'aria-label': ariaLabel.value,
    'data-channel': channel.value,
    'data-scale': scaleType.value,
    'data-empty': hasData.value ? undefined : '',
    'data-disabled': disabled.value ? '' : undefined,
  }), element.setRef);

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'histogram',
      element: () => element.el.value,
      disabled: () => disabled.value,
      state: () => ({
        channel: channel.value,
        scaleType: scaleType.value,
        hasData: hasData.value,
        empty: !hasData.value,
      }),
      actions: {},
    });
  }

  return {
    data,
    channel,
    scaleType,
    bins,
    disabled,
    group,
    hasData,
    ariaLabel,
    element: element.el,
    bars,
    parts: { root },
  };
}

export type UseHistogramReturn = ReturnType<typeof useHistogram>;

export interface HistogramBarSeriesRow {
  channel: HistogramBarChannel;
  color: string;
  heights: number[];
  varStyle: { '--histogram-color': string };
  barStyles: Array<{ height: string }>;
}

export interface UseHistogramBarsOptions {
  histogram: Pick<UseHistogramReturn, 'channel' | 'disabled' | 'bars'>;
  /** Draw a single concrete channel; omit to draw every channel the root requests. */
  channel?: MaybeRefOrGetter<HistogramBarChannel | undefined>;
}

export function useHistogramBars(options: UseHistogramBarsOptions) {
  const { histogram } = options;
  const element = useElement<HTMLElement>();

  const channels = computed<HistogramBarChannel[]>(() => {
    const explicit = toValue(options.channel);
    if (explicit)
      return [explicit];
    const rootChannel = histogram.channel.value;
    return rootChannel === 'rgb' ? ['r', 'g', 'b'] : [rootChannel];
  });

  const series = computed<HistogramBarSeriesRow[]>(() =>
    channels.value.map((ch) => {
      const heights = histogram.bars(ch);
      const barStyles: Array<{ height: string }> = [];
      for (let i = 0; i < heights.length; i++)
        barStyles.push({ height: `${heights[i]! * 100}%` });
      const color = HISTOGRAM_CHANNEL_COLORS[ch];
      return {
        channel: ch,
        color,
        heights,
        varStyle: { '--histogram-color': color },
        barStyles,
      };
    }));

  const bars = definePart(() => ({
    'aria-hidden': 'true' as const,
    'data-primitives-histogram-bars': '',
    'data-disabled': histogram.disabled.value ? '' : undefined,
  }), element.setRef);

  return {
    channels,
    series,
    disabled: histogram.disabled,
    element: element.el,
    parts: { bars },
  };
}

export type UseHistogramBarsReturn = ReturnType<typeof useHistogramBars>;
