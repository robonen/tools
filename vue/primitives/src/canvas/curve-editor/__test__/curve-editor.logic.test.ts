import type { CurveEditorAnchor } from '../index';
import { describe, expect, it } from 'vitest';
import { shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import {
  buildEvaluator,
  clampAnchorX,
  clampAnchorY,
  formatAnchorValueText,
  useCurveEditor,
} from '../index';

function anchorsFromIds(...pts: Array<[number, number]>): CurveEditorAnchor[] {
  return pts.map(([x, y], i) => ({ id: `a${i}`, x, y }));
}

describe('useCurveEditor & spline evaluator math (logic)', () => {
  it('evaluates linear, monotone, catmull-rom, and bezier curves and enforces clampAnchorX/Y', () => {
    const lin = buildEvaluator(anchorsFromIds([0, 0], [1, 1]), 'linear');
    expect(lin(0)).toBe(0);
    expect(lin(0.5)).toBeCloseTo(0.5, 4);
    expect(lin(1)).toBe(1);

    const mono = buildEvaluator(anchorsFromIds([0, 0], [0.5, 0.2], [1, 1]), 'monotone');
    let prev = -Infinity;
    for (let i = 0; i <= 20; i++) {
      const y = mono(i / 20);
      expect(y).toBeGreaterThanOrEqual(prev - 1e-9);
      prev = y;
    }
    expect(mono(-1)).toBeCloseTo(0, 4);
    expect(mono(2)).toBeCloseTo(1, 4);

    const cr = buildEvaluator(anchorsFromIds([0, 0], [0.5, 0.7], [1, 1]), 'catmull-rom');
    expect(cr(0.5)).toBeCloseTo(0.7, 2);

    const bez = buildEvaluator(anchorsFromIds([0, 0], [1, 1]), 'bezier');
    expect(bez(0.5)).toBeCloseTo(0.5, 2);

    const list = anchorsFromIds([0, 0], [0.5, 0.5], [1, 1]);
    expect(clampAnchorX(list, 1, 5, {
      domainMin: 0,
      domainMax: 1,
      monotonicX: true,
      fixedEndpoints: true,
      minGap: 0.01,
    })).toBeLessThanOrEqual(0.99);
    expect(clampAnchorX(list, 0, 0.4, {
      domainMin: 0,
      domainMax: 1,
      monotonicX: true,
      fixedEndpoints: true,
      minGap: 0.01,
    })).toBe(0);
    expect(clampAnchorY(5, 0, 1)).toBe(1);
    expect(formatAnchorValueText(0.25, 0.75)).toBe('input 0.25, output 0.75');
  });

  it('supports controlled ref, sample()/toLUT(), addAnchor/removeAnchor (endpoint lock), cancel(), and reset()', () => {
    let block = false;
    const controlled = shallowRef<CurveEditorAnchor[]>(anchorsFromIds([0, 0], [0.5, 0.3], [1, 1]));

    const { result, stop } = runComposable(() =>
      useCurveEditor({
        modelValue: controlled,
        defaultValue: anchorsFromIds([0, 0], [0.5, 0.3], [1, 1]),
        onBeforeChange: (_val, details) => {
          if (block)
            details.cancel();
        },
      }));

    expect(result.sample(0.5)).toBeCloseTo(0.3, 3);
    const lut = result.toLUT(16);
    expect(lut).toHaveLength(16);
    expect(lut[0]).toBeCloseTo(0, 4);
    expect(lut[15]).toBeCloseTo(1, 4);

    // Endpoints cannot be removed
    result.removeAnchor('a0');
    expect(controlled.value).toHaveLength(3);

    const addedId = result.addAnchor(0.25, 0.1)!;
    expect(addedId).toBeTruthy();
    expect(controlled.value).toHaveLength(4);

    block = true;
    expect(result.updateAnchor('a1', { y: 0.8 })).toBe(false);
    expect(controlled.value.find(a => a.id === 'a1')!.y).toBe(0.3);
    block = false;

    result.removeAnchor(addedId);
    expect(controlled.value).toHaveLength(3);

    result.updateAnchor('a1', { y: 0.9 });
    expect(controlled.value.find(a => a.id === 'a1')!.y).toBe(0.9);

    result.reset();
    expect(controlled.value.find(a => a.id === 'a1')!.y).toBe(0.3);

    stop();
  });
});
