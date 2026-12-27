import { MEDIUM, encodeText } from '@robonen/encoding';
import { describe, expect, it } from 'vitest';
import { shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useQrCode } from '../composables/useQrCode';
import { useQrCodeCells, useQrCodeLogo } from '../composables/useQrCodeParts';
import {
  cellsPath,
  circlePath,
  markerFramePath,
  markerPlacements,
  roundedRectPath,
} from '../composables/utils';

describe('qr-code geometry & composables (logic)', () => {
  it('computes roundedRectPath, circlePath, markerPlacements, markerFramePath, and cellsPath', () => {
    const sharp = roundedRectPath(0, 0, 1, 1, 0, 0, 0, 0);
    expect(sharp).not.toContain('A');
    expect(sharp.startsWith('M')).toBe(true);
    expect(sharp.endsWith('Z')).toBe(true);

    expect(roundedRectPath(0, 0, 1, 1, 0.5, 0.5, 0.5, 0.5)).toContain('A');
    expect((circlePath(5, 5, 2).match(/A/g) ?? []).length).toBe(2);

    const placements = markerPlacements(21);
    expect(placements).toEqual([
      { corner: 'top-left', x: 0, y: 0 },
      { corner: 'top-right', x: 14, y: 0 },
      { corner: 'bottom-left', x: 0, y: 14 },
    ]);

    expect(markerFramePath(0, 0, 'circle', 0.5)).toContain('A');
    expect(markerFramePath(0, 0, 'square', 0)).not.toContain('A');

    const qr = encodeText('hello', MEDIUM);
    const base = { pattern: 'square' as const, radius: 0, gap: 0, isReserved: () => false };
    expect(cellsPath(qr, { ...base, includeMarkers: true }).length)
      .toBeGreaterThan(cellsPath(qr, { ...base, includeMarkers: false }).length);
    expect(cellsPath(qr, { ...base, includeMarkers: true, isReserved: () => true })).toBe('');
  });

  it('encodes payload reactively, resolves per-side margins, and updates cells path on logo knockout reservation', () => {
    const text = shallowRef('hello');
    const knockout = shallowRef(false);

    const { result, stop } = runComposable(() => {
      const qrCode = useQrCode({
        value: text,
        errorCorrection: 'H',
        margin: { top: 2, right: 4, bottom: 2, left: 4 },
        label: 'Hello QR',
      });
      const cells = useQrCodeCells({ qrCode, includeMarkers: true });
      const logo = useQrCodeLogo({ qrCode, size: 0.3, knockout });
      return { qrCode, cells, logo };
    });

    expect(result.qrCode.size.value).toBe(21);
    expect(result.qrCode.viewBox.value).toBe('-4 -2 29 25');
    expect(result.qrCode.parts.root.value['aria-label']).toBe('Hello QR');

    const fullPath = result.cells.d.value;
    expect(fullPath.length).toBeGreaterThan(0);

    knockout.value = true;
    expect(result.cells.d.value.length).toBeLessThan(fullPath.length);

    text.value = 'https://example.com/a-much-longer-payload-for-higher-qr-version-encoding';
    expect(result.qrCode.size.value).toBeGreaterThan(21);

    stop();
  });
});
