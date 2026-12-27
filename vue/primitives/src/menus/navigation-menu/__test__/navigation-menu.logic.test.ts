import { afterEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useNavigationMenu } from '../composables/useNavigationMenu';
import { useNavigationMenuContent } from '../composables/useNavigationMenuContent';
import { useNavigationMenuItem } from '../composables/useNavigationMenuItem';
import { useNavigationMenuLink } from '../composables/useNavigationMenuLink';
import { useNavigationMenuTrigger } from '../composables/useNavigationMenuTrigger';

afterEach(() => {
  vi.useRealTimers();
});

describe('useNavigationMenu (logic)', () => {
  it('manages landmark ARIA defaults, item selection, previousValue tracking, and active link attributes', () => {
    const changes: string[] = [];
    const scope = runComposable(() => {
      const nav = useNavigationMenu({
        onChange: (val, details) => changes.push(`${val}:${details.reason}`),
      });
      const products = useNavigationMenuItem({ menu: nav, value: 'products' });
      const trigger = useNavigationMenuTrigger({ item: products });
      const content = useNavigationMenuContent({ item: products });
      const link = useNavigationMenuLink({ menu: nav, active: true });
      return { nav, products, trigger, content, link };
    });

    expect(scope.result.nav.parts.root.value).toMatchObject({
      'aria-label': 'Main',
      'data-orientation': 'horizontal',
      dir: 'ltr',
    });
    expect(scope.result.trigger.parts.trigger.value).toMatchObject({
      type: 'button',
      'aria-expanded': false,
      'data-state': 'closed',
    });
    expect(scope.result.link.parts.link.value).toMatchObject({
      'aria-current': 'page',
      'data-active': '',
    });

    scope.result.nav.selectItem('products', { reason: 'trigger', source: 'user' });
    expect(scope.result.nav.value.value).toBe('products');
    expect(scope.result.products.open.value).toBe(true);
    expect(scope.result.trigger.parts.trigger.value).toMatchObject({
      'aria-expanded': true,
      'data-state': 'open',
    });

    scope.result.nav.dismiss({ reason: 'escape', source: 'user' });
    expect(scope.result.nav.value.value).toBe('');
    expect(scope.result.nav.previousValue.value).toBe('products');
    expect(changes).toEqual(['products:trigger', ':escape']);
    scope.stop();
  });

  it('debounces hover enter/leave and shortens delay inside skipDelayDuration window', () => {
    vi.useFakeTimers();

    const scope = runComposable(() => {
      const nav = useNavigationMenu({ delayDuration: 200, skipDelayDuration: 300 });
      return { nav };
    });

    scope.result.nav.onTriggerEnter('products');
    vi.advanceTimersByTime(199);
    expect(scope.result.nav.value.value).toBe('');
    vi.advanceTimersByTime(1);
    expect(scope.result.nav.value.value).toBe('products');

    // Entering content cancels pending leave close.
    scope.result.nav.onTriggerLeave();
    vi.advanceTimersByTime(100);
    scope.result.nav.onContentEnter();
    vi.advanceTimersByTime(200);
    expect(scope.result.nav.value.value).toBe('products');

    // Leaving closes after 150ms and keeps skip window active for 300ms.
    scope.result.nav.onTriggerLeave();
    vi.advanceTimersByTime(150);
    expect(scope.result.nav.value.value).toBe('');

    // Re-entering another trigger within skip window uses 150ms instead of 200ms.
    scope.result.nav.onTriggerEnter('resources');
    vi.advanceTimersByTime(150);
    expect(scope.result.nav.value.value).toBe('resources');
    scope.stop();
  });

  it('supports nested submenus with instant hover switching and onBeforeChange cancel', () => {
    const blocked = ref(false);
    const scope = runComposable(() => {
      const root = useNavigationMenu({
        onBeforeChange: (_val, details) => {
          if (blocked.value)
            details.cancel();
        },
      });
      const sub = useNavigationMenu({ parent: root, orientation: 'vertical' });
      return { root, sub };
    });

    expect(scope.result.sub.isRootMenu).toBe(false);
    expect(scope.result.sub.parts.root.value['aria-label']).toBeUndefined();
    expect(scope.result.sub.parts.root.value['data-orientation']).toBe('vertical');

    // Submenus switch immediately on hover without root debounce.
    scope.result.sub.onTriggerEnter('overview');
    expect(scope.result.sub.value.value).toBe('overview');

    blocked.value = true;
    expect(scope.result.root.selectItem('products')).toBe(false);
    expect(scope.result.root.value.value).toBe('');
    scope.stop();
  });
});
