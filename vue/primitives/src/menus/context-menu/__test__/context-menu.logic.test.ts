import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useContextMenu } from '../composables/useContextMenu';
import { useContextMenuContent } from '../composables/useContextMenuContent';
import { useContextMenuTrigger } from '../composables/useContextMenuTrigger';

describe('useContextMenu (logic)', () => {
  it('opens at cursor coordinates and updates virtual popper anchor rect', () => {
    const reasons: string[] = [];
    const scope = runComposable(() => {
      const menu = useContextMenu({
        onChange: (_open, details) => reasons.push(`${details.reason}:${details.source}`),
      });
      const trigger = useContextMenuTrigger({ menu });
      const content = useContextMenuContent({ menu });
      return { menu, trigger, content };
    });

    expect(scope.result.trigger.parts.trigger.value).toMatchObject({
      'data-state': 'closed',
      'data-disabled': undefined,
      style: { WebkitTouchCallout: 'none', pointerEvents: 'auto' },
    });

    expect(scope.result.menu.openAt(140, 220, { reason: 'trigger', source: 'user' })).toBe(true);
    expect(scope.result.menu.open.value).toBe(true);
    expect(scope.result.menu.point.value).toEqual({ x: 140, y: 220 });

    const anchor = scope.result.menu.popper.anchor.value as { getBoundingClientRect: () => DOMRect };
    expect(anchor.getBoundingClientRect()).toMatchObject({
      x: 140,
      y: 220,
      left: 140,
      top: 220,
      width: 0,
      height: 0,
    });
    expect(scope.result.trigger.parts.trigger.value['data-state']).toBe('open');
    expect(reasons).toEqual(['trigger:user']);
    scope.stop();
  });

  it('manages pressOpenDelay and clears pending long-press when disabled flips true', () => {
    vi.useFakeTimers();
    const delay = ref(400);
    const disabled = ref(false);

    const scope = runComposable(() => {
      const menu = useContextMenu({ pressOpenDelay: delay });
      const trigger = useContextMenuTrigger({ menu, disabled });
      return { menu, trigger };
    });

    expect(scope.result.menu.pressOpenDelay.value).toBe(400);
    (scope.result.trigger.parts.trigger.value.onPointerdown as (e: unknown) => void)({
      button: 0,
      pointerType: 'touch',
      clientX: 30,
      clientY: 40,
    });

    vi.advanceTimersByTime(200);
    disabled.value = true;
    vi.advanceTimersByTime(300);
    expect(scope.result.menu.open.value).toBe(false);

    vi.useRealTimers();
    scope.stop();
  });

  it('blocks changes cancelled in onBeforeChange', () => {
    const scope = runComposable(() => useContextMenu({
      onBeforeChange: (_next, details) => details.cancel(),
    }));

    expect(scope.result.openAt(10, 20, { reason: 'trigger', source: 'user' })).toBe(false);
    expect(scope.result.open.value).toBe(false);
    scope.stop();
  });
});
