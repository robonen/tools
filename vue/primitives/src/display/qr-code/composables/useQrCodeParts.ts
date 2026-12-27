import type { MaybeRefOrGetter } from 'vue';
import type { UseQrCodeReturn } from './useQrCode';
import type {
  MarkerCorner,
  QrCellDescriptor,
  QrCellPattern,
  QrMarkerBall,
  QrMarkerFrame,
} from './utils';
import { computed, onScopeDispose, toValue, watchEffect } from 'vue';
import { definePart, useElement } from '../../../core/parts';
import { cellList, cellsPath, markerBallPath, markerFramePath } from './utils';

export type QrCodeMembership = Pick<
  UseQrCodeReturn,
  'qr' | 'size' | 'margin' | 'markers' | 'isReserved' | 'reserve' | 'release'
>;

export interface UseQrCodeBackgroundOptions {
  qrCode: Pick<UseQrCodeReturn, 'size' | 'margin'>;
  /** Fill applied to the background `<rect>`. @default 'none' */
  fill?: MaybeRefOrGetter<string | undefined>;
  /** Corner radius in module units. @default 0 */
  radius?: MaybeRefOrGetter<number | undefined>;
}

export function useQrCodeBackground(options: UseQrCodeBackgroundOptions) {
  const { qrCode } = options;
  const element = useElement<SVGRectElement>();

  const rect = computed(() => {
    const m = qrCode.margin.value;
    const s = qrCode.size.value;
    return {
      x: -m.left,
      y: -m.top,
      width: m.left + s + m.right,
      height: m.top + s + m.bottom,
    };
  });

  const background = definePart(() => {
    const r = rect.value;
    const rad = toValue(options.radius) ?? 0;
    return {
      x: r.x,
      y: r.y,
      width: r.width,
      height: r.height,
      rx: rad || undefined,
      ry: rad || undefined,
      fill: toValue(options.fill) ?? 'none',
      'data-qr-background': '',
    };
  }, element.setRef);

  return {
    rect,
    element: element.el,
    parts: { background },
  };
}

export type UseQrCodeBackgroundReturn = ReturnType<typeof useQrCodeBackground>;

export interface UseQrCodeCellsOptions {
  qrCode: Pick<UseQrCodeReturn, 'qr' | 'isReserved'>;
  /** Module shape (`'square' | 'dot' | 'rounded' | 'fluid'`). @default 'square' */
  pattern?: MaybeRefOrGetter<QrCellPattern | undefined>;
  /** Corner roundness in `[0, 1]` for `'rounded'` / `'fluid'`. @default 0.5 */
  radius?: MaybeRefOrGetter<number | undefined>;
  /** Gap between modules in `[0, 1)`. @default 0 */
  gap?: MaybeRefOrGetter<number | undefined>;
  /** Render finder-pattern modules inside cells path as well. @default false */
  includeMarkers?: MaybeRefOrGetter<boolean | undefined>;
}

export function useQrCodeCells(options: UseQrCodeCellsOptions) {
  const { qrCode } = options;
  const element = useElement<SVGElement>();

  const includeMarkers = computed(() => {
    const raw = toValue(options.includeMarkers);
    return raw === true || (raw as unknown) === '';
  });

  const d = computed<string>(() =>
    cellsPath(qrCode.qr.value, {
      pattern: toValue(options.pattern) ?? 'square',
      radius: toValue(options.radius) ?? 0.5,
      gap: toValue(options.gap) ?? 0,
      includeMarkers: includeMarkers.value,
      isReserved: qrCode.isReserved,
    }));

  const cells = computed<QrCellDescriptor[]>(() =>
    cellList(qrCode.qr.value, {
      includeMarkers: includeMarkers.value,
      isReserved: qrCode.isReserved,
    }));

  const path = definePart(() => ({
    d: d.value,
    'data-qr-cells': '',
  }), element.setRef);

  const group = definePart(() => ({
    'data-qr-cells': '',
  }), element.setRef);

  return {
    d,
    cells,
    element: element.el,
    parts: { path, group },
  };
}

export type UseQrCodeCellsReturn = ReturnType<typeof useQrCodeCells>;

export interface UseQrCodeMarkerOptions {
  qrCode: Pick<UseQrCodeReturn, 'markers'>;
  /** Finder corner (`'top-left' | 'top-right' | 'bottom-left'`). @default 'top-left' */
  corner?: MaybeRefOrGetter<MarkerCorner | undefined>;
  /** Explicit X module coordinate overriding `corner`. */
  x?: MaybeRefOrGetter<number | undefined>;
  /** Explicit Y module coordinate overriding `corner`. */
  y?: MaybeRefOrGetter<number | undefined>;
  /** Outer 7×7 ring shape. @default 'square' */
  frame?: MaybeRefOrGetter<QrMarkerFrame | undefined>;
  /** Inner 3×3 ball shape. @default 'square' */
  ball?: MaybeRefOrGetter<QrMarkerBall | undefined>;
  /** Roundness in `[0, 1]` for `'rounded'` shapes. @default 0.5 */
  radius?: MaybeRefOrGetter<number | undefined>;
}

export function useQrCodeMarker(options: UseQrCodeMarkerOptions) {
  const { qrCode } = options;
  const element = useElement<SVGGElement>();

  const corner = computed<MarkerCorner>(() => toValue(options.corner) ?? 'top-left');

  const placement = computed(() => {
    const px = toValue(options.x);
    const py = toValue(options.y);
    if (px !== undefined && py !== undefined)
      return { x: px, y: py };
    return qrCode.markers.value.find(m => m.corner === corner.value) ?? { x: 0, y: 0 };
  });

  const origin = computed(() => {
    const p = placement.value;
    return { x: p.x, y: p.y, cx: p.x + 3.5, cy: p.y + 3.5 };
  });

  const framePath = computed<string>(() =>
    markerFramePath(
      placement.value.x,
      placement.value.y,
      toValue(options.frame) ?? 'square',
      toValue(options.radius) ?? 0.5,
    ));

  const ballPath = computed<string>(() =>
    markerBallPath(
      placement.value.x,
      placement.value.y,
      toValue(options.ball) ?? 'square',
      toValue(options.radius) ?? 0.5,
    ));

  const marker = definePart(() => ({
    'data-corner': corner.value,
    'data-qr-marker': '',
  }), element.setRef);

  const frame = definePart(() => ({
    d: framePath.value,
    'fill-rule': 'evenodd' as const,
    'data-qr-marker-frame': '',
  }));

  const ball = definePart(() => ({
    d: ballPath.value,
    'data-qr-marker-ball': '',
  }));

  return {
    corner,
    placement,
    origin,
    framePath,
    ballPath,
    element: element.el,
    parts: { marker, frame, ball },
  };
}

export type UseQrCodeMarkerReturn = ReturnType<typeof useQrCodeMarker>;

export interface UseQrCodeMarkersOptions {
  qrCode: Pick<UseQrCodeReturn, 'markers'>;
  frame?: MaybeRefOrGetter<QrMarkerFrame | undefined>;
  ball?: MaybeRefOrGetter<QrMarkerBall | undefined>;
  radius?: MaybeRefOrGetter<number | undefined>;
}

export function useQrCodeMarkers(options: UseQrCodeMarkersOptions) {
  const { qrCode } = options;
  const element = useElement<SVGGElement>();

  const items = computed(() =>
    qrCode.markers.value.map(m => ({
      corner: m.corner,
      x: m.x,
      y: m.y,
      cx: m.x + 3.5,
      cy: m.y + 3.5,
    })));

  const markers = definePart(() => ({
    'data-qr-markers': '',
  }), element.setRef);

  return {
    items,
    element: element.el,
    parts: { markers },
  };
}

export type UseQrCodeMarkersReturn = ReturnType<typeof useQrCodeMarkers>;

export interface UseQrCodeLogoOptions {
  qrCode: Pick<UseQrCodeReturn, 'size' | 'reserve' | 'release'>;
  /** Optional image URL rendered as `<image>`. */
  src?: MaybeRefOrGetter<string | undefined>;
  /** Logo extent as a fraction of code size in `[0, 1]`. @default 0.25 */
  size?: MaybeRefOrGetter<number | undefined>;
  /** Center X in module units (defaults to matrix horizontal center). */
  x?: MaybeRefOrGetter<number | undefined>;
  /** Center Y in module units (defaults to matrix vertical center). */
  y?: MaybeRefOrGetter<number | undefined>;
  /** Cleared module padding around the logo. @default 1 */
  padding?: MaybeRefOrGetter<number | undefined>;
  /** Knock out data modules behind the logo. @default true */
  knockout?: MaybeRefOrGetter<boolean | undefined>;
}

export function useQrCodeLogo(options: UseQrCodeLogoOptions) {
  const { qrCode } = options;
  const element = useElement<SVGGElement>();
  const owner = Symbol('qr-logo');

  const area = computed(() => {
    const matrixSize = qrCode.size.value;
    const extent = Math.max(0, toValue(options.size) ?? 0.25) * matrixSize;
    const cx = toValue(options.x) ?? matrixSize / 2;
    const cy = toValue(options.y) ?? matrixSize / 2;
    return {
      x: cx - extent / 2,
      y: cy - extent / 2,
      width: extent,
      height: extent,
      cx,
      cy,
    };
  });

  const knockout = computed(() => toValue(options.knockout) !== false);
  const src = computed(() => toValue(options.src));

  watchEffect(() => {
    if (!knockout.value) {
      qrCode.release(owner);
      return;
    }
    const a = area.value;
    const pad = toValue(options.padding) ?? 1;
    qrCode.reserve(owner, {
      x: a.x - pad,
      y: a.y - pad,
      width: a.width + pad * 2,
      height: a.height + pad * 2,
    });
  }, { flush: 'sync' });

  onScopeDispose(() => {
    qrCode.release(owner);
  });

  const logo = definePart(() => ({
    'data-qr-logo': '',
  }), element.setRef);

  const image = definePart(() => {
    const a = area.value;
    return {
      href: src.value,
      x: a.x,
      y: a.y,
      width: a.width,
      height: a.height,
      preserveAspectRatio: 'xMidYMid meet',
    };
  });

  return {
    area,
    src,
    knockout,
    element: element.el,
    parts: { logo, image },
  };
}

export type UseQrCodeLogoReturn = ReturnType<typeof useQrCodeLogo>;
