import type { QrCode } from '@robonen/encoding';
import type { MaybeRefOrGetter } from 'vue';
import type { QrCodeErrorCorrection, QrCodeMargin } from './context';
import type { MarkerPlacement, QrCodeRegion } from './utils';
import { EccMap, QrCodeDataType, encodeSegments, makeSegments } from '@robonen/encoding';
import { useId } from '@robonen/vue';
import { computed, shallowRef, toValue } from 'vue';
import { definePart, useElement } from '../../../core/parts';
import { markerPlacements } from './utils';

export interface UseQrCodeOptions {
  /** Text payload to encode into a QR matrix. */
  value: MaybeRefOrGetter<string>;
  /** Error-correction level (`'L' | 'M' | 'Q' | 'H'`). @default 'M' */
  errorCorrection?: MaybeRefOrGetter<QrCodeErrorCorrection | undefined>;
  /** Quiet-zone width in module units (uniform number or per-side object). @default 4 */
  margin?: MaybeRefOrGetter<number | Partial<QrCodeMargin> | undefined>;
  /** Smallest QR version (1–40) to consider. @default 1 */
  minVersion?: MaybeRefOrGetter<number | undefined>;
  /** Largest QR version (1–40) to consider. @default 40 */
  maxVersion?: MaybeRefOrGetter<number | undefined>;
  /** Mask pattern (0–7), or `-1` for automatic penalty selection. @default -1 */
  mask?: MaybeRefOrGetter<number | undefined>;
  /** Automatically raise ECC level when payload still fits in the same version. @default true */
  boostEcc?: MaybeRefOrGetter<boolean | undefined>;
  /** Accessible name rendered as `aria-label` on the root `<svg role="img">`. */
  label?: MaybeRefOrGetter<string | undefined>;
  /** Explicit root id prefix. */
  id?: MaybeRefOrGetter<string | undefined>;
}

/**
 * Encodes `value` into a resolution-independent SVG QR matrix via
 * `@robonen/encoding`, computes module-unit `viewBox`, quiet-zone `margin`,
 * finder `markers`, and coordinates dynamic knockout regions reserved by
 * overlays (`useQrCodeLogo`).
 */
export function useQrCode(options: UseQrCodeOptions) {
  const element = useElement<SVGSVGElement>();
  const id = useId(() => toValue(options.id), 'qr');

  const qr = computed<QrCode>(() => {
    const text = toValue(options.value) ?? '';
    const ecc = toValue(options.errorCorrection) ?? 'M';
    const minV = toValue(options.minVersion) ?? 1;
    const maxV = toValue(options.maxVersion) ?? 40;
    const mask = toValue(options.mask) ?? -1;
    const boost = toValue(options.boostEcc) ?? true;
    return encodeSegments(makeSegments(text), EccMap[ecc], minV, maxV, mask, boost);
  });

  const size = computed<number>(() => qr.value.size);
  const version = computed<number>(() => qr.value.version);

  const margin = computed<QrCodeMargin>(() => {
    const raw = toValue(options.margin) ?? 4;
    if (typeof raw === 'number')
      return { top: raw, right: raw, bottom: raw, left: raw };
    return {
      top: raw.top ?? 0,
      right: raw.right ?? 0,
      bottom: raw.bottom ?? 0,
      left: raw.left ?? 0,
    };
  });

  const markers = computed<MarkerPlacement[]>(() => markerPlacements(size.value));

  const viewBox = computed<string>(() => {
    const m = margin.value;
    const width = m.left + size.value + m.right;
    const height = m.top + size.value + m.bottom;
    return `${-m.left} ${-m.top} ${width} ${height}`;
  });

  const reserved = new Map<symbol, QrCodeRegion>();
  const reservedEpoch = shallowRef(0);

  function reserve(owner: symbol, region: QrCodeRegion | null): void {
    if (region) {
      reserved.set(owner, region);
      reservedEpoch.value++;
    }
    else if (reserved.delete(owner)) {
      reservedEpoch.value++;
    }
  }

  function release(owner: symbol): void {
    if (reserved.delete(owner))
      reservedEpoch.value++;
  }

  function isReserved(x: number, y: number): boolean {
    void reservedEpoch.value;
    if (reserved.size === 0)
      return false;
    const cx = x + 0.5;
    const cy = y + 0.5;
    for (const r of reserved.values()) {
      if (cx >= r.x && cx < r.x + r.width && cy >= r.y && cy < r.y + r.height)
        return true;
    }
    return false;
  }

  function isDark(x: number, y: number): boolean {
    return qr.value.getModule(x, y);
  }

  function getModuleType(x: number, y: number): QrCodeDataType {
    const s = size.value;
    return x >= 0 && y >= 0 && x < s && y < s ? qr.value.getType(x, y) : QrCodeDataType.Border;
  }

  const root = definePart(() => ({
    id: id.value,
    viewBox: viewBox.value,
    role: 'img' as const,
    'aria-label': toValue(options.label),
    'data-qr-size': size.value,
    'data-qr-version': version.value,
    'data-primitives-qr-code-root': '',
  }), element.setRef);

  return {
    id,
    qr,
    size,
    version,
    margin,
    markers,
    viewBox,
    isDark,
    getModuleType,
    isReserved,
    reserve,
    release,
    element: element.el,
    parts: {
      root,
    },
  };
}

export type UseQrCodeReturn = ReturnType<typeof useQrCode>;
