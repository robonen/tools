import type { UseQrCodeReturn } from './useQrCode';
import { useContextFactory } from '@robonen/vue';

/** Friendly error-correction level: Low (~7%), Medium (~15%), Quartile (~25%), High (~30%). */
export type QrCodeErrorCorrection = 'L' | 'M' | 'Q' | 'H';

/** Quiet-zone widths around the code, in module units. */
export interface QrCodeMargin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export type QrCodeContext = UseQrCodeReturn;

const QrCodeCtx = useContextFactory<UseQrCodeReturn>('qr-code');

export const provideQrCodeContext = QrCodeCtx.provide;
export const injectQrCodeContext = QrCodeCtx.inject;
export const useQrCodeContext = QrCodeCtx.inject;
