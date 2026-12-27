import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useMenu } from '../composables/useMenu';
import { useMenuCheckboxItem } from '../composables/useMenuCheckboxItem';
import { useMenuContent } from '../composables/useMenuContent';
import { useMenuGroup } from '../composables/useMenuGroup';
import { useMenuItem } from '../composables/useMenuItem';
import { useMenuRadioGroup, useMenuRadioItem } from '../composables/useMenuRadioGroup';
import { useMenuSeparator } from '../composables/useMenuSeparator';

describe('useMenu (logic)', () => {
  it('manages uncontrolled open state, reasons, and cancellation in onBeforeChange', () => {
    const reasons: string[] = [];
    let blocked = false;

    const scope = runComposable(() => useMenu({
      onBeforeChange: (_next, details) => {
        if (blocked)
          details.cancel();
      },
      onChange: (_next, details) => {
        reasons.push(`${details.reason}:${details.source}`);
      },
    }));

    expect(scope.result.open.value).toBe(false);
    expect(scope.result.rendered.value).toBe(false);

    expect(scope.result.setOpen(true, { reason: 'trigger', source: 'user' })).toBe(true);
    expect(scope.result.open.value).toBe(true);
    expect(scope.result.rendered.value).toBe(true);

    blocked = true;
    expect(scope.result.setOpen(false, { reason: 'escape', source: 'user' })).toBe(false);
    expect(scope.result.open.value).toBe(true);

    blocked = false;
    expect(scope.result.setOpen(false, { reason: 'escape', source: 'user' })).toBe(true);
    expect(scope.result.open.value).toBe(false);
    expect(reasons).toEqual(['trigger:user', 'escape:user']);
    scope.stop();
  });

  it('follows a controlled writable ref and closes a submenu when its parent closes', () => {
    const parentOpen = ref(true);
    const subReasons: string[] = [];

    const scope = runComposable(() => {
      const parent = useMenu({ open: parentOpen });
      const sub = useMenu({
        parent,
        defaultOpen: true,
        onChange: (_open, details) => subReasons.push(details.reason),
      });
      return { parent, sub };
    });

    expect(scope.result.parent.open.value).toBe(true);
    expect(scope.result.sub.open.value).toBe(true);

    parentOpen.value = false;
    expect(scope.result.parent.open.value).toBe(false);
    expect(scope.result.sub.open.value).toBe(false);
    expect(subReasons).toEqual(['parent']);

    parentOpen.value = true;
    expect(scope.result.sub.open.value).toBe(false);
    scope.stop();
  });

  it('toggles checkbox items, converts indeterminate to true, and closes the root menu unless prevented', () => {
    const scope = runComposable(() => {
      const menu = useMenu({ defaultOpen: true });
      const content = useMenuContent({ menu });
      const first = useMenuCheckboxItem({ content, defaultChecked: 'indeterminate' });
      const stay = useMenuCheckboxItem({
        content,
        defaultChecked: false,
        onSelect: event => event.preventDefault(),
      });
      return { menu, first, stay };
    });

    expect(scope.result.first.parts.item.value).toMatchObject({
      role: 'menuitemcheckbox',
      'aria-checked': 'mixed',
      'data-state': 'indeterminate',
    });

    scope.result.stay.select();
    expect(scope.result.stay.checked.value).toBe(true);
    expect(scope.result.menu.open.value).toBe(true);

    scope.result.first.select();
    expect(scope.result.first.checked.value).toBe(true);
    expect(scope.result.first.parts.item.value).toMatchObject({
      'aria-checked': true,
      'data-state': 'checked',
    });
    expect(scope.result.menu.open.value).toBe(false);
    scope.stop();
  });

  it('selects radio items with arbitrary object values and custom comparators', () => {
    interface Preset { id: number; label: string }
    const a: Preset = { id: 1, label: 'Compact' };
    const b: Preset = { id: 2, label: 'Cozy' };
    const onValueChange = vi.fn();

    const scope = runComposable(() => {
      const menu = useMenu({ defaultOpen: true });
      const content = useMenuContent({ menu });
      const group = useMenuRadioGroup<Preset>({
        defaultValue: { id: 1, label: 'Initial' },
        by: (x, y) => x?.id === y?.id,
        onValueChange,
      });
      const itemA = useMenuRadioItem({ content, group, value: a });
      const itemB = useMenuRadioItem({ content, group, value: b });
      return { menu, group, itemA, itemB };
    });

    expect(scope.result.itemA.checked.value).toBe(true);
    expect(scope.result.itemB.checked.value).toBe(false);
    expect(scope.result.itemA.parts.item.value).toMatchObject({
      role: 'menuitemradio',
      'aria-checked': true,
      'data-state': 'checked',
    });

    scope.result.itemB.select();
    expect(onValueChange).toHaveBeenCalledWith(b);
    expect(scope.result.itemA.checked.value).toBe(false);
    expect(scope.result.itemB.checked.value).toBe(true);
    expect(scope.result.menu.open.value).toBe(false);
    scope.stop();
  });

  it('respects disabled items and builds group and separator parts', () => {
    const onSelect = vi.fn();

    const scope = runComposable(() => {
      const menu = useMenu({ defaultOpen: true });
      const content = useMenuContent({ menu });
      const disabledItem = useMenuItem({ content, disabled: true, onSelect });
      const group = useMenuGroup();
      const separator = useMenuSeparator();
      return { menu, disabledItem, group, separator };
    });

    scope.result.disabledItem.select();
    expect(onSelect).not.toHaveBeenCalled();
    expect(scope.result.menu.open.value).toBe(true);
    expect(scope.result.disabledItem.parts.item.value).toMatchObject({
      role: 'menuitem',
      'aria-disabled': true,
      'data-disabled': '',
    });

    expect(scope.result.group.parts.group.value).toMatchObject({
      role: 'group',
      'aria-labelledby': undefined,
    });
    expect(scope.result.separator.parts.separator.value).toEqual({
      role: 'separator',
      'aria-orientation': 'horizontal',
    });
    scope.stop();
  });
});
