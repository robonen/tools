import { describe, expect, it, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useEditable } from '../composables/useEditable';

const editable = (options: Parameters<typeof useEditable>[0] = {}) => runComposable(() => useEditable(options));

describe('useEditable (logic)', () => {
  it('edits a draft; submit saves it, cancel drops it', () => {
    const onSubmit = vi.fn();
    const onCancel = vi.fn();
    const { result, stop } = editable({ defaultValue: 'a', onSubmit, onCancel });
    expect(result.edit()).toBe(true);
    result.draft.value = 'b';
    expect(result.value.value).toBe('a');
    result.cancel();
    expect(result.value.value).toBe('a');
    expect(result.draft.value).toBe('a');
    expect(onCancel).toHaveBeenCalledOnce();
    result.edit();
    result.draft.value = 'c';
    result.submit();
    expect(result.value.value).toBe('c');
    expect(result.editing.value).toBe(false);
    expect(onSubmit).toHaveBeenCalledWith('c');
    stop();
  });

  it('submit and cancel do nothing while not editing', () => {
    const { result, stop } = editable();
    expect(result.submit()).toBe(false);
    expect(result.cancel()).toBe(false);
    stop();
  });

  it('refuses to edit while disabled or readonly', () => {
    const readonly = ref(true);
    const { result, stop } = editable({ readonly });
    expect(result.edit()).toBe(false);
    readonly.value = false;
    expect(result.edit()).toBe(true);
    stop();
  });

  it('follows and writes back controlling refs', async () => {
    const model = ref('x');
    const editing = ref(false);
    const { result, stop } = editable({ modelValue: model, editing });
    model.value = 'y';
    await nextTick();
    expect(result.draft.value).toBe('y');
    result.edit();
    expect(editing.value).toBe(true);
    model.value = 'z';
    await nextTick();
    expect(result.draft.value, 'the draft is kept while editing').toBe('y');
    result.draft.value = 'w';
    result.submit();
    expect(model.value).toBe('w');
    expect(editing.value).toBe(false);
    stop();
  });

  it('reports why editing changed', () => {
    const onEditingChange = vi.fn();
    const { result, stop } = editable({ onEditingChange });
    result.edit();
    result.cancel();
    expect(onEditingChange.mock.calls.map(([editing, details]) => [editing, details.reason])).toEqual([[true, 'edit'], [false, 'cancel']]);
    stop();
  });

  it('splits a placeholder for both, and shows it for an empty value', () => {
    const placeholder = ref<string | { edit: string; preview: string }>('Name');
    const { result, stop } = editable({ placeholder });
    expect(result.previewText.value).toBe('Name');
    placeholder.value = { edit: 'Type a name', preview: 'No name' };
    expect(result.previewText.value).toBe('No name');
    expect(result.parts.input.value.placeholder).toBe('Type a name');
    stop();
  });

  it('hides the parts not in use; autoResize keeps them in the grid', () => {
    const autoResize = ref(false);
    const { result, stop } = editable({ autoResize });
    expect(result.parts.input.value).toMatchObject({ hidden: true, style: 'display:none' });
    expect(result.parts.submitTrigger.value.hidden).toBe(true);
    autoResize.value = true;
    expect(result.parts.input.value.hidden).toBeUndefined();
    expect(result.parts.input.value.style).toContain('visibility:hidden');
    expect(result.parts.area.value.style).toBe('display:inline-grid');
    stop();
  });

  it('renders a form input only with a name', () => {
    const name = ref<string>();
    const { result, stop } = editable({ name, defaultValue: 'v' });
    expect(result.hasInput.value).toBe(false);
    name.value = 'n';
    expect(result.hasInput.value).toBe(true);
    expect(result.parts.hiddenInput.value.value).toBe('v');
    stop();
  });
});
