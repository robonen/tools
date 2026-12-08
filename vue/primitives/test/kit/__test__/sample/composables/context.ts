import type { UseSampleSwitchReturn } from './useSampleSwitch';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectSampleSwitch,
  provide: provideSampleSwitch,
} = useContextFactory<UseSampleSwitchReturn>('sample-switch');
