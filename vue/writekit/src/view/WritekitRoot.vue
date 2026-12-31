<script lang="ts">
import type { PrimitiveProps } from '@robonen/primitives';
import type { Keymap } from '../keymap';
import type { Node, Selection } from '../model';
import type { Command, CommandView, Transaction, Writekit, WritekitState } from '../state';
import type { Platform, WritekitConfig } from './config';

function setsEqual(a: ReadonlySet<string> | null, b: readonly string[]): boolean {
  if (!a || a.size !== b.length)
    return false;
  for (let i = 0; i < b.length; i++) {
    if (!a.has(b[i]!))
      return false;
  }
  return true;
}
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { getOwnerDocument } from '@robonen/platform/browsers';
import { Primitive } from '@robonen/primitives';
import { defaultDocument, unrefElement, useEventListener } from '@robonen/vue';
import { blockById, caret, inlineLength, nodeInline, nodeSelection, selectionEq } from '../model';
import { compileKeymaps, defaultKeymap, eventToCombo, normalizeCombo, runKeydown } from '../keymap';
import { createTransaction } from '../state';
import type { SlashAriaState } from './context';
import { INACTIVE_SLASH_ARIA, provideWritekitContext } from './context';
import { detectPlatform } from './config';
import { createBlockElementRegistry, createSelectionBridge } from './selection';
import { isInteractiveTarget } from './interactive';
import WritekitContent from './WritekitContent.vue';

export interface WritekitRootProps extends PrimitiveProps {
  /** The headless controller (create with `createWritekit({ state: createWritekitState(...) })`). */
  writekit: Writekit;
  /** User keymaps, merged over the defaults (earlier wins). */
  keymaps?: Keymap[];
  editable?: boolean;
  dir?: 'ltr' | 'rtl';
  spellcheck?: boolean;
  platform?: Platform;
  /** Focus the start of the document on mount. */
  autofocus?: boolean;
}

const props = withDefaults(defineProps<WritekitRootProps>(), {
  as: 'div',
  editable: true,
  dir: 'ltr',
  spellcheck: true,
  autofocus: false,
});

/**
 * `pasteFiles`: files pasted or dropped into the editor, with the selection
 * they arrived at. Writekit has no block for a file; the app turns them into
 * whatever its registry offers (an image block, an upload) and inserts it.
 */
const emit = defineEmits<{ pasteFiles: [files: File[], selection: Selection] }>();

const root = shallowRef<HTMLElement | null>(null);
const contentRoot = shallowRef<HTMLElement | null>(null);
const state = shallowRef<WritekitState>(props.writekit.state);
const docBlocks = shallowRef<readonly Node[]>(props.writekit.state.doc.content);
const selectedNodeIds = shallowRef<ReadonlySet<string> | null>(
  props.writekit.state.selection.kind === 'node' ? new Set(props.writekit.state.selection.ids) : null,
);
const slashAria = shallowRef<SlashAriaState>(INACTIVE_SLASH_ARIA);
const composing = ref(false);
const lastOrigin = ref<string | undefined>(undefined);
const pastePlain = ref(false);
const blockElements = createBlockElementRegistry();
const blockViews = createBlockElementRegistry();
const selection = createSelectionBridge(() => contentRoot.value, blockElements, blockViews);

const defaultPlatform = detectPlatform();
const editable = computed(() => props.editable ?? true);
const dir = computed(() => props.dir ?? 'ltr');
const spellcheck = computed(() => props.spellcheck ?? true);
const platform = computed<Platform>(() => props.platform ?? defaultPlatform);

// Per-field getter-backed reactive view so toggling e.g. `spellcheck` or `dir`
// never invalidates `editable` consumers or recompiles keymaps.
const config: WritekitConfig = {
  get editable() {
    return editable.value;
  },
  get dir() {
    return dir.value;
  },
  get spellcheck() {
    return spellcheck.value;
  },
  get platform() {
    return platform.value;
  },
};

const compiled = computed(() =>
  compileKeymaps([...(props.keymaps ?? []), defaultKeymap(props.writekit)], platform.value));
// Not a keymap entry: the key must reach the browser so the `paste` event
// fires; it only arms the content's paste handler to take the text.
const plainPasteCombo = computed(() => normalizeCombo('Mod-Shift-v', platform.value));

let suppressSelectionSync = false;

function focusBlock(blockId: string, offset: number | 'start' | 'end'): void {
  const block = blockById(props.writekit.state.doc, blockId);
  if (!block)
    return;

  if (props.writekit.state.schema.nodeSpec(block.type)?.content.kind !== 'text') {
    selection.write(nodeSelection([blockId]));
    return;
  }

  const length = inlineLength(nodeInline(block));
  const resolved = offset === 'start' ? 0 : offset === 'end' ? length : offset;
  selection.write(caret(blockId, resolved));
}

const view: CommandView = { focusBlock };

provideWritekitContext({
  writekit: props.writekit,
  state,
  docBlocks,
  selectedNodeIds,
  slashAria,
  registry: props.writekit.state.registry,
  config,
  contentRoot,
  blockElements,
  blockViews,
  selection,
  composing,
  lastOrigin,
  pastePlain,
  onPasteFiles: (files, sel) => emit('pasteFiles', files, sel),
  dispatch: props.writekit.dispatch,
  exec: (command: Command) => props.writekit.command(command),
  focusBlock,
});

/** After a transaction, reflect the model selection back into the DOM caret. */
function reconcileSelection(): void {
  if (composing.value)
    return;

  // The user is editing an atom's control (e.g. an image caption input); writing
  // the model selection here would focus the writekit and yank focus out of it.
  const doc = getOwnerDocument(contentRoot.value);
  if (doc && isInteractiveTarget(doc.activeElement))
    return;

  const current = selection.read();
  if (current && selectionEq(current, props.writekit.state.selection))
    return;

  suppressSelectionSync = true;
  selection.write(props.writekit.state.selection);
  void nextTick(() => {
    suppressSelectionSync = false;
  });
}

function onTransaction(tr: Transaction, next: WritekitState): void {
  state.value = next;
  if (next.doc.content !== docBlocks.value)
    docBlocks.value = next.doc.content;

  if (next.selection.kind === 'node') {
    if (!setsEqual(selectedNodeIds.value, next.selection.ids))
      selectedNodeIds.value = new Set(next.selection.ids);
  }
  else if (selectedNodeIds.value !== null) {
    selectedNodeIds.value = null;
  }

  lastOrigin.value = tr.getMeta('origin') as string | undefined;

  if (tr.getMeta('fromDomSelection') === true)
    return;

  // Defer to nextTick so block content re-renders (TextBlockHost) run first.
  void nextTick(reconcileSelection);
}

props.writekit.on('transaction', onTransaction);
onBeforeUnmount(() => props.writekit.off('transaction', onTransaction));

function onKeydown(event: KeyboardEvent): void {
  if (composing.value || event.isComposing || !props.editable || isInteractiveTarget(event.target))
    return; // let atom controls (e.g. image caption inputs) handle their own keys

  const combo = eventToCombo(event);
  if (combo === plainPasteCombo.value) {
    pastePlain.value = true;
    return;
  }

  if (runKeydown(event, compiled.value, props.writekit.state, props.writekit.dispatch, view, combo)) {
    event.preventDefault();
    event.stopPropagation();
  }
}

function onSelectionChange(): void {
  if (composing.value || suppressSelectionSync)
    return;

  // Ignore selection changes that belong to an atom's own control (e.g. an image
  // caption input) — reading/writing them would steal focus back into the writekit.
  const doc = getOwnerDocument(contentRoot.value);
  if (doc && isInteractiveTarget(doc.activeElement))
    return;

  const sel = selection.read();
  if (!sel || selectionEq(sel, props.writekit.state.selection))
    return;

  props.writekit.dispatch(createTransaction(props.writekit.state)
    .setSelection(sel)
    .setMeta('selectionOnly', true)
    .setMeta('fromDomSelection', true));
}

useEventListener(root, 'keydown', onKeydown, { capture: true });
// A Mod-Shift-V that produced no paste (empty clipboard) must not linger.
useEventListener(root, 'keyup', () => {
  pastePlain.value = false;
});
useEventListener(defaultDocument, 'selectionchange', onSelectionChange);

onMounted(() => {
  if (!props.autofocus || !props.editable)
    return;
  void nextTick(() => {
    const first = props.writekit.state.doc.content[0];
    if (first)
      focusBlock(first.id, 'start');
  });
});

function setRoot(el: unknown): void {
  const node = unrefElement(el as HTMLElement | null);
  root.value = node instanceof HTMLElement ? node : null;
}
</script>

<template>
  <Primitive
    :ref="setRoot"
    :as="props.as"
    role="group"
    data-writekit-root=""
    :data-editable="props.editable ? '' : undefined"
    :dir="props.dir"
  >
    <slot><WritekitContent /></slot>
  </Primitive>
</template>
