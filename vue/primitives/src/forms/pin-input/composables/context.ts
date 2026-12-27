import type { UsePinInputReturn } from './usePinInput';
import { useContextFactory } from '@robonen/vue';

/** What a pin input shares with its cells: the whole `usePinInput` result. */
export type PinInputContext = UsePinInputReturn;

export const {
  inject: injectPinInputContext,
  provide: providePinInputContext,
} = useContextFactory<PinInputContext>('pin-input');
