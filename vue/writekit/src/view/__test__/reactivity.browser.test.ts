import { render } from 'vitest-browser-vue';
import { describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref, watch } from 'vue';
import { caret, createDoc, createNode, nodeText } from '../../model';
import { createDefaultRegistry } from '../../preset';
import { createTransaction, createWritekit, createWritekitState } from '../../state';
import { useWritekitContext } from '../context';
import WritekitContent from '../WritekitContent.vue';
import WritekitRoot from '../WritekitRoot.vue';
import WritekitBubbleMenu from '../ui/WritekitBubbleMenu.vue';
import WritekitSlashMenu from '../ui/WritekitSlashMenu.vue';

function para(id: string, text: string) {
  return createNode('paragraph', { id, content: text ? [{ text, marks: [] }] : [] });
}

describe('Writekit reactivity isolation gates', () => {
  it('WritekitRoot: toggling spellcheck/dir does not invalidate ctx.config.editable or ctx.config.platform', async () => {
    const registry = createDefaultRegistry();
    const writekit = createWritekit({ state: createWritekitState({ registry, doc: createDoc([para('a', 'hello')]) }) });

    const editableProp = ref(true);
    const spellcheckProp = ref(true);
    const dirProp = ref<'ltr' | 'rtl'>('ltr');
    let editableTriggers = 0;
    let platformTriggers = 0;
    let spellcheckTriggers = 0;

    const Probe = defineComponent({
      setup() {
        const ctx = useWritekitContext();
        watch(() => ctx.config.editable, () => {
          editableTriggers++;
        }, { flush: 'sync' });
        watch(() => ctx.config.platform, () => {
          platformTriggers++;
        }, { flush: 'sync' });
        watch(() => ctx.config.spellcheck, () => {
          spellcheckTriggers++;
        }, { flush: 'sync' });
        return () => h(WritekitContent);
      },
    });

    render(defineComponent({
      setup() {
        return () => h(WritekitRoot, {
          writekit,
          editable: editableProp.value,
          spellcheck: spellcheckProp.value,
          dir: dirProp.value,
          platform: 'mac',
        }, {
          default: () => h(Probe),
        });
      },
    }));

    await nextTick();

    spellcheckProp.value = false;
    dirProp.value = 'rtl';
    await nextTick();

    expect(spellcheckTriggers).toBe(1);
    expect(editableTriggers).toBe(0);
    expect(platformTriggers).toBe(0);
  });

  it('WritekitSlashMenu & WritekitBubbleMenu: idle transactions produce 0 ctx.slashAria updates and real ARIA IDREF links when opened', async () => {
    const registry = createDefaultRegistry();
    const writekit = createWritekit({ state: createWritekitState({ registry, doc: createDoc([para('a', 'hello')]) }) });
    let slashAriaTriggers = 0;

    const Probe = defineComponent({
      setup() {
        const ctx = useWritekitContext();
        watch(() => ctx.slashAria.value, () => {
          slashAriaTriggers++;
        }, { flush: 'sync' });
        return () => [h(WritekitContent), h(WritekitBubbleMenu), h(WritekitSlashMenu)];
      },
    });

    render(defineComponent({
      setup() {
        return () => h(WritekitRoot, { writekit, platform: 'mac' }, {
          default: () => h(Probe),
        });
      },
    }));

    await nextTick();
    slashAriaTriggers = 0;

    // Normal text edits without `/` must actually mutate text, not throw in BubbleMenu's
    // RAF listener, and NOT churn slashAria.
    writekit.dispatch(
      createTransaction(writekit.state)
        .insertText({ blockId: 'a', offset: 5 }, ' world')
        .setSelection(caret('a', 11)),
    );
    await nextTick();
    writekit.dispatch(
      createTransaction(writekit.state)
        .insertText({ blockId: 'a', offset: 11 }, '!')
        .setSelection(caret('a', 12)),
    );
    await nextTick();

    expect(nodeText(writekit.state.doc.content[0]!)).toBe('hello world!');
    expect(slashAriaTriggers).toBe(0);

    // Positive control: typing `/` at start of a line opens slash menu and links real DOM IDs.
    writekit.dispatch(
      createTransaction(writekit.state)
        .insertText({ blockId: 'a', offset: 0 }, '/')
        .setSelection(caret('a', 1)),
    );
    await nextTick();
    expect(slashAriaTriggers).toBeGreaterThanOrEqual(1);

    const textbox = document.querySelector('[role="textbox"]')!;
    const controlsId = textbox.getAttribute('aria-controls');
    const activeId = textbox.getAttribute('aria-activedescendant');
    expect(controlsId).toBeTruthy();
    expect(controlsId).not.toContain('[object Object]');
    expect(activeId).toBeTruthy();
    expect(activeId).not.toContain('[object Object]');
    expect(document.getElementById(controlsId!)?.getAttribute('role')).toBe('listbox');
    expect(document.getElementById(activeId!)?.getAttribute('role')).toBe('option');
  });
});
