import { describe, expect, it, vi } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import {
  collapsePanelLayout,
  computeInitialLayout,
  expandPanelLayout,
  resizeAdjacentPanels,
  setPanelSizeLayout,
  useSplitterGroup,
  useSplitterPanel,
  useSplitterResizeHandle,
} from '../index';

describe('splitter layout math', () => {
  const twoPanels = [
    { defaultSize: 30, minSize: 15, maxSize: 80, collapsible: true, collapsedSize: 0 },
    { defaultSize: 70, minSize: 20, maxSize: 100, collapsible: false, collapsedSize: 0 },
  ];

  it('distributes unspecified panel sizes evenly to 100%', () => {
    const sizes = computeInitialLayout([
      { minSize: 10, maxSize: 100, collapsible: false, collapsedSize: 0 },
      { minSize: 10, maxSize: 100, collapsible: false, collapsedSize: 0 },
      { minSize: 10, maxSize: 100, collapsible: false, collapsedSize: 0 },
    ]);
    expect(sizes.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 1);
    expect(sizes[0]).toBeCloseTo(33.33, 1);
  });

  it('resizes adjacent panels within min/max constraints and collapses past threshold', () => {
    expect(resizeAdjacentPanels([30, 70], twoPanels, 0, 10)).toEqual([40, 60]);
    expect(resizeAdjacentPanels([30, 70], twoPanels, 0, 100)).toEqual([80, 20]);
    // Dragging collapsible panel below half of minSize snaps to collapsedSize
    expect(resizeAdjacentPanels([30, 70], twoPanels, 0, -25)).toEqual([0, 100]);
  });

  it('collapses, expands, and directly sets panel sizes', () => {
    const collapsed = collapsePanelLayout([30, 70], twoPanels, 0);
    expect(collapsed).toEqual([0, 100]);
    expect(expandPanelLayout(collapsed, twoPanels, 0, 35)).toEqual([35, 65]);
    expect(setPanelSizeLayout([30, 70], twoPanels, 1, 50)).toEqual([50, 50]);
  });
});

describe('useSplitterGroup (logic)', () => {
  it('registers panels, computes layout, resizes, collapses, expands, and honors onBeforeChange cancel()', () => {
    const cancelNext = { current: false };
    const onChange = vi.fn();

    const { result, stop } = runComposable(() => {
      const group = useSplitterGroup({
        defaultLayout: [40, 60],
        onBeforeChange: (_next, details) => {
          if (cancelNext.current)
            details.cancel();
        },
        onChange,
      });
      const left = useSplitterPanel({ group, id: 'left', minSize: 15, maxSize: 80, collapsible: true, collapsedSize: 0 });
      const right = useSplitterPanel({ group, id: 'right', minSize: 20, maxSize: 100 });
      const handle = useSplitterResizeHandle({ group, id: 'h1' });
      return { group, left, right, handle };
    });

    expect(result.group.layout.value).toEqual([40, 60]);
    expect(result.left.size.value).toBe(40);
    expect(result.right.size.value).toBe(60);
    expect(result.handle.parts.handle.value['aria-valuenow']).toBe(40);
    expect(result.handle.parts.handle.value['aria-controls']).toBe('left');

    result.group.resizeByHandle(0, 10, { reason: 'keyboard', source: 'user' });
    expect(result.group.layout.value).toEqual([50, 50]);
    expect(onChange).toHaveBeenCalledTimes(1);

    result.left.collapse();
    expect(result.left.isCollapsed.value).toBe(true);
    expect(result.group.layout.value).toEqual([0, 100]);

    result.left.expand();
    expect(result.left.isCollapsed.value).toBe(false);
    expect(result.left.size.value).toBe(50);

    cancelNext.current = true;
    result.left.resize(25);
    expect(result.left.size.value).toBe(50);

    stop();
  });
});
