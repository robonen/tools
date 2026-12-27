import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { TagsInputInput, TagsInputItem, TagsInputItemText, TagsInputRoot } from '..';

// VDOM-only API details. Behavior shared by every usage and both renderers is in tags-input.spec.ts.

const mounted: Array<{ unmount: () => void }> = [];
afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount());
  document.body.innerHTML = '';
});

const inputOf = () => document.querySelector<HTMLInputElement>('input:not([type="hidden"])')!;
const keydown = (key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  inputOf().dispatchEvent(event);
  return event;
};

function mountTags(props: Record<string, unknown> = {}, onScope?: (scope: Record<string, unknown>) => void) {
  const model = ref<string[]>((props.modelValue as string[] | undefined) ?? ['a']);
  const events: string[] = [];
  const root = ref<{ add: (text: string) => boolean; clear: () => void; focus: () => void; tags: string[] }>();
  const w = mount(defineComponent({
    setup: () => () => h('div', [
      h(TagsInputRoot, {
        ref: root,
        ...props,
        modelValue: model.value,
        'onUpdate:modelValue': (v: string[]) => {
          model.value = v;
        },
        onAddTag: (tag: string) => events.push(`add:${tag}`),
        onRemoveTag: (tag: string) => events.push(`remove:${tag}`),
      } as Record<string, unknown>, {
        default: (scope: Record<string, unknown>) => {
          onScope?.(scope);
          return [
            ...model.value.map((tag, i) => h(TagsInputItem, { key: i, value: tag, index: i }, () => h(TagsInputItemText))),
            h(TagsInputInput, { 'aria-label': 'Tags', 'aria-controls': 'popup' }),
          ];
        },
      }),
      h('div', { id: 'popup' }, [h('button', { type: 'button' }, 'Option')]),
    ]),
  }), { attachTo: document.body });
  mounted.push(w);
  return { model, events, root };
}

describe('tagsInputInput', () => {
  it('Enter on an empty input leaves the default action (form submission) alone', async () => {
    mountTags();
    await nextTick();
    expect(keydown('Enter').defaultPrevented).toBe(false);
    inputOf().value = 'b';
    expect(keydown('Enter').defaultPrevented).toBe(true);
  });

  it('Enter while composing (IME) does not add', async () => {
    const { model } = mountTags();
    await nextTick();
    inputOf().value = 'あ';
    keydown('Enter', { isComposing: true });
    expect(model.value).toEqual(['a']);
  });

  it('addOnBlur skips a blur into the popup the input controls', async () => {
    const { model } = mountTags({ addOnBlur: true });
    await nextTick();
    inputOf().value = 'typed';
    inputOf().dispatchEvent(new FocusEvent('blur', { relatedTarget: document.querySelector('#popup button') }));
    expect(model.value).toEqual(['a']);
    inputOf().dispatchEvent(new FocusEvent('blur', { relatedTarget: null }));
    expect(model.value).toEqual(['a', 'typed']);
  });

  it('a regex delimiter splits on any of its characters', async () => {
    const { model } = mountTags({ delimiter: /[;\s]/ });
    await nextTick();
    inputOf().value = 'b;';
    inputOf().dispatchEvent(new InputEvent('input', { data: ';', bubbles: true }));
    inputOf().value = 'c ';
    inputOf().dispatchEvent(new InputEvent('input', { data: ' ', bubbles: true }));
    expect(model.value).toEqual(['a', 'b', 'c']);
  });

  it('keys away from the start of the text do not select tags', async () => {
    mountTags();
    await nextTick();
    inputOf().value = 'xy';
    inputOf().setSelectionRange(2, 2);
    expect(keydown('Backspace').defaultPrevented).toBe(false);
    expect(document.querySelector('[data-state="active"]')).toBeNull();
  });
});

describe('tagsInputRoot', () => {
  it('passes the tags and actions to the slot; exposes them; emits add and remove', async () => {
    let scope: Record<string, unknown> = {};
    const { root, events, model } = mountTags({}, (s) => {
      scope = s;
    });
    await nextTick();
    expect(scope).toMatchObject({ tags: ['a'], invalid: false, props: expect.objectContaining({ dir: 'ltr' }) });
    expect(root.value!.add('b')).toBe(true);
    await nextTick();
    expect(root.value!.tags).toEqual(['a', 'b']);
    (scope.clear as () => void)();
    await nextTick();
    expect(model.value).toEqual([]);
    expect(events).toEqual(['add:b', 'remove:a', 'remove:b']);
    root.value!.focus();
    expect(document.activeElement).toBe(inputOf());
  });

  it('a label points at the input through the root id', async () => {
    mountTags({ id: 'kw' });
    await nextTick();
    expect(inputOf().id).toBe('kw');
  });
});
