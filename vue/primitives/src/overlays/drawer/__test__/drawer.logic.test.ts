import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useDrawer } from '../composables/useDrawer';
import { useDrawerContent } from '../composables/useDrawerContent';
import { useDrawerHandle } from '../composables/useDrawerHandle';
import { useDrawerOverlay } from '../composables/useDrawerOverlay';

function setup(options: Parameters<typeof useDrawer>[0] = {}) {
  return runComposable(() => {
    const drawer = useDrawer({ id: 'd', ...options });
    return {
      drawer,
      content: useDrawerContent({ drawer }),
      overlay: useDrawerOverlay({ drawer }),
      handle: useDrawerHandle({ drawer }),
    };
  });
}

afterEach(() => {
  vi.useRealTimers();
});

describe('useDrawer (logic)', () => {
  it('is a dialog with the drawer attributes on its parts', () => {
    const { result, stop } = setup({ defaultOpen: true, direction: 'left' });
    expect(result.drawer.parts.trigger.value).toMatchObject({ 'aria-haspopup': 'dialog', 'aria-expanded': true });
    expect(result.content.parts.content.value).toMatchObject({
      id: 'd-content',
      role: 'dialog',
      'aria-modal': 'true',
      'data-drawer': '',
      'data-drawer-direction': 'left',
      'data-drawer-snap-points': 'false',
      'data-state': 'open',
    });
    expect(result.overlay.parts.overlay.value).toMatchObject({ 'data-drawer-overlay': '', 'data-state': 'open' });
    expect(result.handle.parts.handle.value).toMatchObject({ 'data-drawer-handle': '', 'data-drawer-visible': 'true', 'aria-hidden': 'true' });
    stop();
  });

  it('reports what changed the open state, the drawer reasons included', () => {
    const onChange = vi.fn();
    const onClose = vi.fn();
    const { result, stop } = setup({ onChange, onClose });
    result.drawer.toggle({ reason: 'press', source: 'user' });
    expect(onChange).toHaveBeenLastCalledWith(true, expect.objectContaining({ reason: 'press' }));
    result.drawer.setOpen(false, { reason: 'swipe', source: 'user' });
    expect(onChange).toHaveBeenLastCalledWith(false, expect.objectContaining({ reason: 'swipe' }));
    stop();
  });

  it('starts on the first snap point and follows a controlling ref', () => {
    const onActiveSnapPointChange = vi.fn();
    const active = ref<number | string | null>(0.5);
    const { result, stop } = setup({ snapPoints: [0.25, 0.5, 1], activeSnapPoint: active, onActiveSnapPointChange });
    expect(result.drawer.activeSnapPoint.value).toBe(0.5);
    result.drawer.setActiveSnapPoint(1);
    expect(active.value).toBe(1);
    expect(onActiveSnapPointChange).toHaveBeenLastCalledWith(1);
    stop();

    const uncontrolled = setup({ snapPoints: ['148px', 1] });
    expect(uncontrolled.result.drawer.activeSnapPoint.value).toBe('148px');
    expect(uncontrolled.result.drawer.hasSnapPoints.value).toBe(true);
    uncontrolled.stop();
  });

  it('a tap on the handle moves to the next snap point after the double-tap window', () => {
    vi.useFakeTimers();
    const { result, stop } = setup({ defaultOpen: true, snapPoints: [0.25, 0.5, 1] });
    const click = result.handle.parts.handle.value.onClick as () => void;
    click();
    expect(result.drawer.activeSnapPoint.value).toBe(0.25);
    vi.advanceTimersByTime(150);
    expect(result.drawer.activeSnapPoint.value).toBe(0.5);
    // A double tap cycles once.
    click();
    click();
    vi.advanceTimersByTime(150);
    expect(result.drawer.activeSnapPoint.value).toBe(1);
    stop();
  });

  it('a nested drawer tells its parent when it opens and closes', async () => {
    const { result, stop } = runComposable(() => {
      const parent = useDrawer({ defaultOpen: true });
      parent.onNestedOpenChange = vi.fn();
      return { parent, child: useDrawer({ parent }) };
    });
    result.child.setOpen(true);
    await nextTick();
    expect(result.parent.onNestedOpenChange).toHaveBeenLastCalledWith(true);
    result.child.setOpen(false);
    await nextTick();
    expect(result.parent.onNestedOpenChange).toHaveBeenLastCalledWith(false);
    stop();
  });
});
