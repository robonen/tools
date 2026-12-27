import { describe, expect, it } from 'vitest';
import { ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useToolbar } from '../composables/useToolbar';
import { useToolbarButton } from '../composables/useToolbarButton';
import { useToolbarLink } from '../composables/useToolbarLink';
import { useToolbarSeparator } from '../composables/useToolbarSeparator';
import { useToolbarToggleGroup, useToolbarToggleItem } from '../composables/useToolbarToggleGroup';

describe('useToolbar (logic)', () => {
  it('assigns a single roving tab stop, auto-inverts separator orientation, and tracks currentTabStopId', () => {
    const orientation = ref<'horizontal' | 'vertical'>('horizontal');
    const decorative = ref(false);
    const stops: Array<string | null | undefined> = [];

    const scope = runComposable(() => {
      const toolbar = useToolbar({
        orientation,
        onTabStopChange: id => stops.push(id),
      });
      const b1 = useToolbarButton({ toolbar, id: 'b1' });
      const b2 = useToolbarButton({ toolbar, id: 'b2' });
      const sep = useToolbarSeparator({ toolbar, decorative });
      const link = useToolbarLink({ toolbar, id: 'l1' });
      return { toolbar, b1, b2, sep, link };
    });

    expect(scope.result.toolbar.parts.root.value).toMatchObject({
      role: 'toolbar',
      tabindex: 0,
      'aria-orientation': 'horizontal',
      'data-orientation': 'horizontal',
      dir: 'ltr',
    });

    expect(scope.result.b1.parts.button.value).toMatchObject({
      id: 'b1',
      type: 'button',
      tabindex: 0,
      'data-orientation': 'horizontal',
    });
    expect(scope.result.b2.parts.button.value.tabindex).toBe(-1);
    expect(scope.result.link.parts.link.value.tabindex).toBe(-1);

    // Horizontal toolbar -> vertical separator automatically.
    expect(scope.result.sep.parts.separator.value).toMatchObject({
      role: 'separator',
      'aria-orientation': 'vertical',
      'data-orientation': 'vertical',
    });

    orientation.value = 'vertical';
    expect(scope.result.sep.parts.separator.value).toMatchObject({
      role: 'separator',
      'aria-orientation': 'horizontal',
      'data-orientation': 'horizontal',
    });

    decorative.value = true;
    expect(scope.result.sep.parts.separator.value).toMatchObject({
      role: 'none',
      'data-orientation': 'horizontal',
    });
    expect(scope.result.sep.parts.separator.value['aria-orientation']).toBeUndefined();

    // Moving focus updates currentTabStopId and shifts tabindex.
    scope.result.toolbar.onItemFocus('b2');
    expect(scope.result.toolbar.currentTabStopId.value).toBe('b2');
    expect(scope.result.b1.parts.button.value.tabindex).toBe(-1);
    expect(scope.result.b2.parts.button.value.tabindex).toBe(0);
    expect(stops).toEqual(['b2']);
    scope.stop();
  });

  it('integrates toggle groups without competing roving focus and propagates toolbar disabled', () => {
    const disabled = ref(false);
    const model = ref<string | undefined>('left');

    const scope = runComposable(() => {
      const toolbar = useToolbar({ disabled });
      const group = useToolbarToggleGroup({ toolbar, modelValue: model });
      const left = useToolbarToggleItem({ toolbar, group, value: 'left', id: 'left' });
      const right = useToolbarToggleItem({ toolbar, group, value: 'right', id: 'right' });
      return { toolbar, group, left, right };
    });

    expect(scope.result.group.rovingFocus.value).toBe(false);
    expect(scope.result.left.parts.item.value).toMatchObject({
      id: 'left',
      role: 'radio',
      'aria-checked': true,
      'data-state': 'on',
      tabindex: 0,
    });
    expect(scope.result.right.parts.item.value).toMatchObject({
      id: 'right',
      role: 'radio',
      'aria-checked': false,
      'data-state': 'off',
      tabindex: -1,
    });

    disabled.value = true;
    expect(scope.result.toolbar.parts.root.value.tabindex).toBe(-1);
    expect(scope.result.left.disabled.value).toBe(true);
    expect(scope.result.left.parts.item.value.disabled).toBe(true);
    scope.stop();
  });

  it('drops container tabindex on Shift+Tab and respects non-native button elements', () => {
    const scope = runComposable(() => {
      const toolbar = useToolbar();
      const custom = useToolbarButton({ toolbar, id: 'c1', disabled: true, nativeButton: false });
      const enabled = useToolbarButton({ toolbar, id: 'c2' });
      return { toolbar, custom, enabled };
    });

    expect(scope.result.custom.parts.button.value).toMatchObject({
      'aria-disabled': true,
      'data-disabled': '',
      tabindex: -1,
    });
    expect(scope.result.custom.parts.button.value.type).toBeUndefined();
    expect(scope.result.custom.parts.button.value.disabled).toBeUndefined();
    expect(scope.result.enabled.parts.button.value.tabindex).toBe(0);

    scope.result.toolbar.onItemShiftTab();
    expect(scope.result.toolbar.parts.root.value.tabindex).toBe(-1);
    scope.stop();
  });
});
