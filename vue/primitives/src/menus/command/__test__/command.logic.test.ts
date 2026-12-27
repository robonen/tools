import { describe, expect, it } from 'vitest';
import { nextTick, ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { defaultCommandFilter } from '../composables/filter';
import { useCommand } from '../composables/useCommand';
import { useCommandGroup, useCommandGroupLabel } from '../composables/useCommandGroup';
import { useCommandInput } from '../composables/useCommandInput';
import { useCommandItem, useCommandItemIndicator } from '../composables/useCommandItem';
import { useCommandList } from '../composables/useCommandList';
import {
  useCommandCancel,
  useCommandEmpty,
  useCommandLoading,
  useCommandSeparator,
} from '../composables/useCommandStates';

describe('useCommand (logic)', () => {
  it('scores exact substring and keyword matches above fuzzy subsequences and auto-highlights the top match', async () => {
    expect(defaultCommandFilter('Open Settings', '')).toBe(1);
    expect(defaultCommandFilter('Open Settings', 'set')).toBe(1);
    expect(defaultCommandFilter('Open Settings', 'prefer', ['preferences'])).toBe(1);
    expect(defaultCommandFilter('Open Settings', 'opst')).toBe(0.5);
    expect(defaultCommandFilter('Open Settings', 'zzz')).toBe(0);

    const h = runComposable(() => {
      const cmd = useCommand({ label: 'Actions' });
      const input = useCommandInput({ command: cmd });
      const list = useCommandList({ command: cmd });
      const grp = useCommandGroup({ command: cmd, value: 'g1' });
      const grpLabel = useCommandGroupLabel({ group: grp });

      const fuzzy = useCommandItem({
        command: cmd,
        group: grp,
        value: 'open-status',
        textValue: 'Open Status',
      });
      const exact = useCommandItem({
        command: cmd,
        group: grp,
        value: 'opst-tool',
        textValue: 'Opst Diagnostic',
      });
      const ind = useCommandItemIndicator({ item: exact });
      const empty = useCommandEmpty({ command: cmd });
      const sep = useCommandSeparator({ command: cmd });

      return { cmd, input, list, grp, grpLabel, fuzzy, exact, ind, empty, sep };
    });

    await nextTick();
    expect(h.result.cmd.filteredCount.value).toBe(2);
    expect(h.result.cmd.highlighted.value).toBe('open-status');
    expect(h.result.sep.rendered.value).toBe(true);
    expect(h.result.empty.rendered.value).toBe(false);

    // 'opst' matches 'Opst Diagnostic' with score 1 and 'Open Status' with fuzzy score 0.5 -> 'opst-tool' ranks first!
    h.result.cmd.setSearchTerm('opst');
    await nextTick();
    expect(h.result.cmd.selectableValues.value).toEqual(['opst-tool', 'open-status']);
    expect(h.result.cmd.highlighted.value).toBe('opst-tool');
    expect(h.result.sep.rendered.value).toBe(false);

    // Committing sets aria-selected ONLY on the committed option, distinct from data-highlighted.
    h.result.cmd.commitHighlighted();
    await nextTick();
    expect(h.result.cmd.value.value).toBe('opst-tool');
    expect(h.result.exact.parts.item.value).toMatchObject({
      role: 'option',
      'aria-selected': true,
      'data-state': 'checked',
      'data-selected': '',
    });
    expect(h.result.fuzzy.parts.item.value).toMatchObject({
      role: 'option',
      'aria-selected': false,
      'data-state': 'unchecked',
    });
    expect(h.result.ind.rendered.value).toBe(true);

    // Non-matching query hides group and items, shows empty state, and switches list role to region.
    h.result.cmd.setSearchTerm('zzzz');
    await nextTick();
    expect(h.result.cmd.filteredCount.value).toBe(0);
    expect(h.result.cmd.announceText.value).toBe('0 results available.');
    expect(h.result.grp.visible.value).toBe(false);
    expect(h.result.empty.rendered.value).toBe(true);
    expect(h.result.list.parts.list.value.role).toBe('region');

    h.stop();
  });

  it('supports object values with custom by comparator, multiple selection, vetoable onBeforeChange, and clear', async () => {
    interface User { id: number; name: string }
    const model = ref<User[]>([]);
    const veto = ref(false);

    const h = runComposable(() => {
      const cmd = useCommand<User>({
        modelValue: model,
        multiple: true,
        by: 'id',
        onBeforeChange: (_val, details) => {
          if (veto.value)
            details.cancel();
        },
      });
      const ada = useCommandItem({ command: cmd, value: { id: 1, name: 'Ada' }, textValue: 'Ada Lovelace' });
      const alan = useCommandItem({ command: cmd, value: { id: 2, name: 'Alan' }, textValue: 'Alan Turing' });
      const cancel = useCommandCancel({ command: cmd, resetValue: true, nativeButton: false });
      const loading = useCommandLoading({ command: cmd, progress: 70 });
      return { cmd, ada, alan, cancel, loading };
    });

    await nextTick();
    expect(h.result.loading.parts.loading.value).toMatchObject({
      role: 'progressbar',
      'aria-valuenow': 70,
      'aria-valuemin': 0,
      'aria-valuemax': 100,
    });
    expect(h.result.cancel.parts.cancel.value.role).toBe('button');
    expect(h.result.cancel.parts.cancel.value.type).toBeUndefined();

    // Selecting cloned object with matching id marks Ada selected via `by: 'id'`.
    h.result.cmd.select({ id: 1, name: 'Ada (clone)' });
    await nextTick();
    expect(model.value).toEqual([{ id: 1, name: 'Ada' }]);
    expect(h.result.ada.selected.value).toBe(true);

    // Veto blocks adding Alan.
    veto.value = true;
    expect(h.result.cmd.select({ id: 2, name: 'Alan' })).toBe(false);
    expect(model.value).toEqual([{ id: 1, name: 'Ada' }]);

    veto.value = false;
    h.result.cmd.select({ id: 2, name: 'Alan' });
    await nextTick();
    expect(model.value).toHaveLength(2);

    // Clear with resetValue empties both searchTerm and multiple selection.
    h.result.cmd.setSearchTerm('ada');
    h.result.cmd.clear(true);
    await nextTick();
    expect(h.result.cmd.searchTerm.value).toBe('');
    expect(model.value).toEqual([]);

    h.stop();
  });

  it('respects loop, disabled palette, and custom keymap overrides', async () => {
    const disabledRef = ref(false);

    const h = runComposable(() => {
      const cmd = useCommand({
        loop: true,
        disabled: disabledRef,
        keymap: { 'Ctrl+n': 'next', 'Ctrl+p': 'prev' },
      });
      useCommandItem({ command: cmd, value: 'a', textValue: 'Alpha' });
      useCommandItem({ command: cmd, value: 'b', textValue: 'Beta', disabled: true });
      useCommandItem({ command: cmd, value: 'c', textValue: 'Charlie' });
      return cmd;
    });

    await nextTick();
    expect(h.result.highlighted.value).toBe('a');
    // Wraps backward past 'a' to 'c' (skipping disabled 'b').
    expect(h.result.move('prev')).toBe('c');

    disabledRef.value = true;
    expect(h.result.setSearchTerm('alpha')).toBe(false);
    expect(h.result.select('c')).toBe(false);

    h.stop();
  });
});
