import { describe, expect, it } from 'vitest';
import { ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useDropdownMenu } from '../composables/useDropdownMenu';
import { useDropdownMenuContent } from '../composables/useDropdownMenuContent';
import { useDropdownMenuTrigger } from '../composables/useDropdownMenuTrigger';

describe('useDropdownMenu (logic)', () => {
  it('manages open state, trigger toggle, and conditional aria-controls', () => {
    const reasons: string[] = [];
    const scope = runComposable(() => {
      const menu = useDropdownMenu({
        id: 'dd',
        onChange: (_open, details) => reasons.push(`${details.reason}:${details.source}`),
      });
      const trigger = useDropdownMenuTrigger({ menu });
      const content = useDropdownMenuContent({ menu });
      return { menu, trigger, content };
    });

    expect(scope.result.trigger.parts.trigger.value).toMatchObject({
      id: 'dd-trigger',
      type: 'button',
      'aria-haspopup': 'menu',
      'aria-expanded': false,
      'data-state': 'closed',
    });
    expect(scope.result.trigger.parts.trigger.value['aria-controls']).toBeUndefined();

    scope.result.menu.toggle({ reason: 'trigger', source: 'user' });
    expect(scope.result.menu.open.value).toBe(true);
    expect(scope.result.trigger.parts.trigger.value).toMatchObject({
      'aria-expanded': true,
      'aria-controls': 'dd-content',
      'data-state': 'open',
    });
    expect(scope.result.content.parts.content.value).toMatchObject({
      id: 'dd-content',
      'aria-labelledby': 'dd-trigger',
      role: 'menu',
    });
    expect(reasons).toEqual(['trigger:user']);
    scope.stop();
  });

  it('respects disabled and non-native trigger elements', () => {
    const disabled = ref(true);
    const scope = runComposable(() => {
      const menu = useDropdownMenu();
      const trigger = useDropdownMenuTrigger({
        menu,
        disabled,
        nativeButton: false,
      });
      return { menu, trigger };
    });

    expect(scope.result.trigger.parts.trigger.value).toMatchObject({
      'aria-disabled': true,
      'data-disabled': '',
    });
    expect(scope.result.trigger.parts.trigger.value.type).toBeUndefined();
    expect(scope.result.trigger.parts.trigger.value.disabled).toBeUndefined();
    scope.stop();
  });

  it('blocks changes cancelled in onBeforeChange', () => {
    const scope = runComposable(() => useDropdownMenu({
      onBeforeChange: (_next, details) => details.cancel(),
    }));

    expect(scope.result.setOpen(true, { reason: 'trigger', source: 'user' })).toBe(false);
    expect(scope.result.open.value).toBe(false);
    scope.stop();
  });
});
