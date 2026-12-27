import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { EditableArea, EditableInput, EditablePreview, EditableRoot } from '..';
import { provideConfig } from '../../../utilities/config-provider';

const ConfigProvider = defineComponent({
  props: { dir: { type: String, default: undefined } },
  setup(props, { slots }) {
    provideConfig({ dir: () => props.dir as 'ltr' | 'rtl' | undefined });
    return () => slots.default?.();
  },
});

// VDOM-only API details. Behavior shared by every usage and both renderers is in editable.spec.ts.

const mounted: Array<{ unmount: () => void }> = [];
afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount());
  document.body.innerHTML = '';
});

const parts = () => [h(EditableArea, () => [h(EditablePreview), h(EditableInput, { 'aria-label': 'Title' })])];
const inputOf = () => document.querySelector<HTMLInputElement>('input')!;
const previewOf = () => document.querySelector<HTMLElement>('[data-placeholder-shown], span')!;

describe('editableRoot', () => {
  it('v-model:editing drives and follows editing', async () => {
    const editing = ref(false);
    const w = mount(defineComponent({
      setup: () => () => h(EditableRoot, {
        defaultValue: 'x',
        editing: editing.value,
        'onUpdate:editing': (v: boolean) => {
          editing.value = v;
        },
      }, parts),
    }), { attachTo: document.body });
    mounted.push(w);
    editing.value = true;
    await nextTick();
    await nextTick();
    expect(document.activeElement).toBe(inputOf());
    inputOf().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await nextTick();
    expect(editing.value).toBe(false);
  });

  it('passes the value, draft and actions; exposes them', async () => {
    let scope: Record<string, unknown> = {};
    const root = ref<{ edit: () => void; submit: () => void; value: string }>();
    const w = mount(defineComponent({
      setup: () => () => h(EditableRoot, { ref: root, defaultValue: 'a' }, {
        default: (s: Record<string, unknown>) => {
          scope = s;
          return parts();
        },
      }),
    }), { attachTo: document.body });
    mounted.push(w);
    await nextTick();
    expect(scope).toMatchObject({ value: 'a', draft: 'a', editing: false, isEmpty: false, props: expect.objectContaining({ 'data-state': 'preview' }) });
    root.value!.edit();
    await nextTick();
    expect(scope.editing).toBe(true);
    inputOf().value = 'b';
    inputOf().dispatchEvent(new Event('input', { bubbles: true }));
    root.value!.submit();
    await nextTick();
    expect(root.value!.value).toBe('b');
  });

  it('emits submit with the draft even when unchanged, and cancel', async () => {
    const events: string[] = [];
    const w = mount(defineComponent({
      setup: () => () => h(EditableRoot, {
        defaultValue: 'same',
        submitMode: 'both',
        onSubmit: (v: string) => events.push(`submit:${v}`),
        onCancel: () => events.push('cancel'),
      }, parts),
    }), { attachTo: document.body });
    mounted.push(w);
    await nextTick();
    previewOf().focus();
    await nextTick();
    inputOf().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await nextTick();
    previewOf().focus();
    await nextTick();
    inputOf().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(events).toEqual(['submit:same', 'cancel']);
  });

  it('takes the reading direction from ConfigProvider and a label from the root id', async () => {
    const w = mount(defineComponent({
      setup: () => () => h(ConfigProvider, { dir: 'rtl' }, () => h(EditableRoot, { id: 'title' }, parts)),
    }), { attachTo: document.body });
    mounted.push(w);
    await nextTick();
    expect(document.querySelector('[data-state]')!.getAttribute('dir')).toBe('rtl');
    expect(inputOf().id).toBe('title');
  });

  it('IME composition: Enter does not save', async () => {
    const model = ref('a');
    const w = mount(defineComponent({
      setup: () => () => h(EditableRoot, {
        modelValue: model.value,
        submitMode: 'enter',
        defaultEditing: true,
        'onUpdate:modelValue': (v: string) => {
          model.value = v;
        },
      }, parts),
    }), { attachTo: document.body });
    mounted.push(w);
    await nextTick();
    inputOf().value = 'あ';
    inputOf().dispatchEvent(new Event('input', { bubbles: true }));
    inputOf().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true }));
    await nextTick();
    expect(model.value).toBe('a');
  });
});
