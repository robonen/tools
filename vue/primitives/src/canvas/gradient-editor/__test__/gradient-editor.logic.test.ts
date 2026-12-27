import type { GradientStop } from '../index';
import { describe, expect, it } from 'vitest';
import { shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import {
  buildCssGradient,
  defaultStopValueText,
  interpolateColorAt,
  neighboursAt,
  sortStops,
  useGradientEditor,
} from '../index';

describe('useGradientEditor & gradient math (logic)', () => {
  it('sortStops (stable tie-break), buildCssGradient, interpolateColorAt, neighboursAt, and defaultStopValueText', () => {
    const input: GradientStop[] = [
      { id: 'x', position: 0.5, color: '#f00' },
      { id: 'y', position: 0.5, color: '#0f0' },
      { id: 'a', position: 0.1, color: '#00f' },
    ];
    expect(sortStops(input).map(s => s.id)).toEqual(['a', 'x', 'y']);
    expect(input.map(s => s.id)).toEqual(['x', 'y', 'a']);

    expect(buildCssGradient(
      [{ id: 'a', position: 0, color: 'red' }, { id: 'b', position: 1, color: 'blue' }],
      'linear',
      90,
    )).toBe('linear-gradient(90deg, red 0%, blue 100%)');
    expect(buildCssGradient(
      [{ id: 'a', position: 0, color: 'red' }, { id: 'b', position: 0.5, color: 'blue' }],
      'radial',
      45,
    )).toBe('radial-gradient(circle, red 0%, blue 50%)');
    expect(buildCssGradient([{ id: 'a', position: 1 / 3, color: 'red' }], 'linear', 0))
      .toBe('linear-gradient(0deg, red 33.333%)');
    expect(buildCssGradient([], 'linear', 90)).toBe('');

    const mid = interpolateColorAt(
      0.5,
      { id: 'a', position: 0, color: '#000000' },
      { id: 'b', position: 1, color: '#ffffff' },
      '#000000',
    );
    expect(mid).toMatch(/^rgba\(12[78], 12[78], 12[78], 1\)$/);
    expect(interpolateColorAt(0.3, { id: 'a', position: 0, color: '#abcdef' }, null, '#000000')).toBe('#abcdef');
    expect(interpolateColorAt(0.5, null, null, '#123456')).toBe('#123456');

    const { before, after } = neighboursAt([
      { id: 'a', position: 0, color: '#f00' },
      { id: 'b', position: 0.5, color: '#0f0' },
      { id: 'c', position: 1, color: '#00f' },
    ], 0.3);
    expect(before!.id).toBe('a');
    expect(after!.id).toBe('b');

    expect(defaultStopValueText('#ff0000', 0.25)).toBe('#ff0000 at 25%');
  });

  it('supports controlled refs, addStop/removeStop (minStops floor), reorder=false clamping, cancel(), and reset()', () => {
    let block = false;
    const controlled = shallowRef<GradientStop[]>([
      { id: 'a', position: 0.2, color: '#000000' },
      { id: 'b', position: 0.8, color: '#ffffff' },
    ]);
    const angle = shallowRef(45);

    const { result, stop } = runComposable(() =>
      useGradientEditor({
        modelValue: controlled,
        angle,
        defaultValue: [
          { id: 'a', position: 0.2, color: '#000000' },
          { id: 'b', position: 0.8, color: '#ffffff' },
        ],
        defaultAngle: 45,
        minStops: 2,
        reorder: false,
        onBeforeChange: (_val, details) => {
          if (block)
            details.cancel();
        },
      }));

    // Cannot remove at minStops (2)
    result.removeStop('a');
    expect(controlled.value).toHaveLength(2);

    // Add stop at midpoint -> interpolated grey, canRemove becomes true
    const newId = result.addStop(0.5)!;
    expect(newId).toBeTruthy();
    expect(controlled.value).toHaveLength(3);
    expect(result.canRemove.value).toBe(true);

    // reorder=false clamps 'a' against neighbour at 0.5
    result.moveStop('a', 0.9);
    expect(result.stops.value.find(s => s.id === 'a')!.position).toBe(0.5);

    block = true;
    expect(result.addStop(0.1)).toBeUndefined();
    expect(controlled.value).toHaveLength(3);
    block = false;

    result.setAngle(135);
    expect(angle.value).toBe(135);

    result.reset();
    expect(controlled.value).toHaveLength(2);
    expect(angle.value).toBe(45);

    stop();
  });
});
