import { describe, expect, it } from 'vitest';
import { nextTick, ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useSelect } from '../composables/useSelect';
import { useSelectContent } from '../composables/useSelectContent';
import {
  useSelectGroup,
  useSelectItem,
  useSelectItemIndicator,
  useSelectLabel,
  useSelectSeparator,
} from '../composables/useSelectItem';
import { useSelectIcon, useSelectTrigger, useSelectValue } from '../composables/useSelectTrigger';

describe('useSelect (logic)', () => {
  it('resolves initial labels from items without mounting content, closes on single select, and omits dangling aria-controls while closed', async () => {
    const h = runComposable(() => {
      const select = useSelect({
        defaultValue: 'cherry',
        items: [
          { value: 'apple', label: 'Apple' },
          { value: 'cherry', label: 'Cherry' },
        ],
      });
      const trigger = useSelectTrigger({ select });
      const val = useSelectValue({ select, placeholder: 'Pick…' });
      const icon = useSelectIcon();
      return { select, trigger, val, icon };
    });

    await nextTick();
    expect(h.result.select.open.value).toBe(false);
    expect(h.result.select.contentRendered.value).toBe(false);
    expect(h.result.val.displayText.value).toBe('Cherry');
    expect(h.result.val.hasLabel.value).toBe(true);
    expect(h.result.trigger.parts.trigger.value).toMatchObject({
      role: 'combobox',
      type: 'button',
      'aria-expanded': false,
      'data-state': 'closed',
    });
    expect(h.result.trigger.parts.trigger.value['aria-controls']).toBeUndefined();
    expect(h.result.icon.parts.icon.value['aria-hidden']).toBe('true');

    // Opening and selecting a new value closes in single mode and updates displayText.
    h.result.select.setOpen(true);
    expect(h.result.select.open.value).toBe(true);
    h.result.select.select('apple');
    await nextTick();
    expect(h.result.select.value.value).toBe('apple');
    expect(h.result.select.open.value).toBe(false);
    expect(h.result.val.displayText.value).toBe('Apple');

    h.stop();
  });

  it('supports multiple selection, object values with by comparator, displayValue formatter, and vetoable onBeforeChange', async () => {
    interface Role { id: number; title: string }
    const model = ref<Role[]>([{ id: 1, title: 'Admin' }]);
    const veto = ref(false);

    const h = runComposable(() => {
      const select = useSelect<Role>({
        modelValue: model,
        multiple: true,
        by: 'id',
        displayValue: role => role.title,
        onBeforeChange: (_next, details) => {
          if (veto.value)
            details.cancel();
        },
      });
      const val = useSelectValue({ select, placeholder: 'Roles…' });
      const content = useSelectContent({ select, position: 'popper' });
      const grp = useSelectGroup();
      const lbl = useSelectLabel({ group: grp });
      const sep = useSelectSeparator();
      const item1 = useSelectItem({ select, content, value: { id: 1, title: 'Admin' } });
      const ind1 = useSelectItemIndicator({ item: item1 });
      const item2 = useSelectItem({ select, content, value: { id: 2, title: 'Editor' } });
      return { select, val, content, grp, lbl, sep, item1, ind1, item2 };
    });

    await nextTick();
    expect(h.result.val.displayText.value).toBe('Admin');
    expect(h.result.item1.selected.value).toBe(true);
    expect(h.result.ind1.rendered.value).toBe(true);
    expect(h.result.grp.parts.group.value['aria-labelledby']).toBe(h.result.grp.labelId.value);
    expect(h.result.sep.parts.separator.value['aria-hidden']).toBe('true');

    // Multiple mode stays open on select.
    h.result.select.setOpen(true);
    h.result.select.select({ id: 2, title: 'Editor' });
    await nextTick();
    expect(h.result.select.open.value).toBe(true);
    expect(h.result.val.displayText.value).toBe('Admin, Editor');

    // Veto blocks deselecting Admin.
    veto.value = true;
    expect(h.result.select.select({ id: 1, title: 'Admin' })).toBe(false);
    expect(model.value).toHaveLength(2);

    h.stop();
  });

  it('rejects empty-string SelectItem values and respects disabled root', () => {
    const h = runComposable(() => {
      const select = useSelect({ disabled: true });
      const content = useSelectContent({ select });
      expect(() => useSelectItem({ select, content, value: '' })).toThrow(/empty string/);
      return select;
    });

    expect(h.result.setOpen(true)).toBe(false);
    expect(h.result.select('apple')).toBe(false);
    h.stop();
  });
});
