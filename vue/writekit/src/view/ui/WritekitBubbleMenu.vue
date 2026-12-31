<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef } from 'vue';
import { getOwnerDocument, getOwnerWindow } from '@robonen/platform/browsers';
import type { Measurable } from '@robonen/primitives';
import { DismissableLayer, PopperContent, PopperRoot, Portal } from '@robonen/primitives';
import { defaultDocument, useEventListener, useRafCoalesce } from '@robonen/vue';
import { isCollapsed } from '../../model';
import { isMarkActive, toggleMark } from '../../commands';
import { useWritekitContext } from '../context';
import type { RectBox } from './rect';
import { sameBox } from './rect';

export interface WritekitBubbleMenuProps {
  /** Marks shown in the default toolbar (ignored when the default slot is used). */
  marks?: string[];
  /** Accessible label for the toolbar. @default 'Formatting' */
  label?: string;
}

const { marks = ['bold', 'italic', 'underline', 'strike', 'code'], label = 'Formatting' } = defineProps<WritekitBubbleMenuProps>();

const ctx = useWritekitContext();
// Virtual reference anchored to the selection rect — Popper positions against
// it with no trigger element. Reassigned on refresh so PopperContent re-resolves.
const reference = shallowRef<Measurable | undefined>();
const open = ref(false);
const rev = ref(0);
let lastRect: RectBox | null = null;

function selectionRect(): DOMRect | null {
  const root = ctx.contentRoot.value;
  if (!root)
    return null;

  const selection = getOwnerWindow(root)?.getSelection();
  if (!selection || selection.rangeCount === 0 || !selection.anchorNode)
    return null;

  // Multi-editor isolation: ignore selections belonging to another editor or input.
  if (!root.contains(selection.anchorNode))
    return null;

  const rect = selection.getRangeAt(0).getBoundingClientRect();
  return rect.width || rect.height ? rect : null;
}

function refreshNow(): void {
  const doc = getOwnerDocument(ctx.contentRoot.value);
  // A control inside the menu's own slot needs real focus to be typeable, which
  // collapses document.getSelection() away from the editor — keep the menu open.
  const focusInMenu = doc?.activeElement?.closest('[data-writekit-bubble-menu]');
  if (focusInMenu && open.value)
    return;

  const sel = ctx.writekit.state.selection;
  const eligible = ctx.config.editable && sel.kind === 'text' && !isCollapsed(sel) && !ctx.composing.value;

  if (!eligible) {
    lastRect = null;
    open.value = false;
    return;
  }

  const rect = selectionRect();
  if (!rect) {
    lastRect = null;
    open.value = false;
    return;
  }

  open.value = true;
  rev.value += 1;
  if (!reference.value || !sameBox(lastRect, rect)) {
    lastRect = { top: rect.top, left: rect.left, width: rect.width, height: rect.height };
    reference.value = { getBoundingClientRect: () => selectionRect() ?? rect };
  }
}

const { schedule: scheduleRefresh } = useRafCoalesce(refreshNow);

ctx.writekit.on('transaction', scheduleRefresh);
useEventListener(defaultDocument, 'selectionchange', scheduleRefresh);
onBeforeUnmount(() => ctx.writekit.off('transaction', scheduleRefresh));

function active(type: string): boolean {
  return Boolean(rev.value >= 0 && isMarkActive(ctx.writekit.state, type));
}

function toggle(type: string): void {
  ctx.writekit.command(toggleMark(type));
}
</script>

<template>
  <PopperRoot>
    <Portal>
      <PopperContent
        v-if="open && reference"
        :reference="reference"
        side="top"
        :side-offset="8"
        :collision-padding="8"
      >
        <DismissableLayer
          class="writekit-bubble-menu"
          role="toolbar"
          :aria-label="label"
          data-writekit-bubble-menu=""
          @dismiss="open = false"
        >
          <slot :active="active" :toggle="toggle" :writekit="ctx.writekit">
            <button
              v-for="mark in marks"
              :key="mark"
              type="button"
              :data-mark="mark"
              :data-active="active(mark) || undefined"
              :aria-pressed="active(mark)"
              @mousedown.prevent
              @click="toggle(mark)"
            >
              {{ mark }}
            </button>
          </slot>
        </DismissableLayer>
      </PopperContent>
    </Portal>
  </PopperRoot>
</template>
