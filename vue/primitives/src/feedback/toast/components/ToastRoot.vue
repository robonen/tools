<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { ToastKeyAction } from '../composables/useToast';
import type { SwipeEvent, ToastType } from '../composables/utils';

/**
 * Single toast notification (`role="status"`, default `<div>`). Manages its own
 * controlled/uncontrolled `open` state, elapsed-time-preserving auto-dismiss
 * timer, `Escape` and pointer swipe-to-dismiss gestures, and deferred
 * screen-reader live-region announcement.
 */
export interface ToastRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled open state (`v-model:open`). */
  open?: boolean;
  /** Initial uncontrolled open state. @default true */
  defaultOpen?: boolean;
  /** Keep mounted while closed (for custom exit animations). @default false */
  forceMount?: boolean;
  /** Auto-dismiss duration in ms overriding `ToastProvider.duration` (`Infinity` disables). */
  duration?: number;
  /** Politeness category: `'foreground'` (`assertive`) or `'background'` (`polite`). @default 'background' */
  type?: ToastType;
  /** Teleport into `ToastViewport` when mounted. @default false */
  toViewport?: boolean;
  /** Explicit base id for ARIA wiring. */
  id?: string;
  /** Custom keyboard mapping overriding `Escape` -> `'close'`. */
  keymap?: KeymapOverrides<ToastKeyAction>;
}

export interface ToastRootEmits {
  'update:open': [open: boolean];
  escapeKeyDown: [event: KeyboardEvent];
  pause: [];
  resume: [];
  swipeStart: [event: SwipeEvent];
  swipeMove: [event: SwipeEvent];
  swipeCancel: [event: SwipeEvent];
  swipeEnd: [event: SwipeEvent];
}
</script>

<script setup lang="ts">
import type { PartBindings } from '../../../core/parts';
import { mergeProps, useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectToastProviderContext, provideToastContext } from '../composables/context';
import { useToast } from '../composables/useToast';

const props = withDefaults(defineProps<ToastRootProps>(), {
  as: 'div',
  open: undefined,
  defaultOpen: true,
  forceMount: undefined,
  duration: undefined,
  type: undefined,
  toViewport: undefined,
  id: undefined,
  keymap: undefined,
});

const emit = defineEmits<ToastRootEmits>();
const attrs: Record<string, unknown> = useAttrs();

const provider = injectToastProviderContext();
const api = useToast({
  provider,
  open: () => props.open,
  defaultOpen: props.defaultOpen,
  forceMount: () => props.forceMount,
  duration: () => props.duration,
  type: () => props.type,
  toViewport: () => props.toViewport,
  id: () => props.id,
  keymap: () => props.keymap,
  onOpenChange: (next) => {
    emit('update:open', next);
  },
  onEscapeKeyDown: event => emit('escapeKeyDown', event),
  onPause: () => emit('pause'),
  onResume: () => emit('resume'),
  onSwipeStart: event => emit('swipeStart', event),
  onSwipeMove: event => emit('swipeMove', event),
  onSwipeCancel: event => emit('swipeCancel', event),
  onSwipeEnd: event => emit('swipeEnd', event),
});

provideToastContext(api);

defineExpose({
  $el: api.element,
  element: api.element,
  close: api.close,
  pause: api.pause,
  resume: api.resume,
});

const {
  open: isOpen,
  rendered,
  remaining,
  resolvedDuration,
  shouldTeleport,
  showAnnounce,
  announceChunks,
  parts: { root, announce },
} = api;

defineSlots<{
  default?: (props: {
    props: PartBindings;
    open: boolean;
    remaining: number;
    duration: number;
  }) => unknown;
}>();
</script>

<template>
  <Teleport v-if="shouldTeleport && rendered" :to="provider.viewportElement.value!">
    <template v-if="as === 'template'">
      <TemplateMerge :part="mergeProps(attrs, root)">
        <slot :props="mergeProps(attrs, root)" :open="isOpen" :remaining="remaining" :duration="resolvedDuration" />
      </TemplateMerge>
      <span v-if="showAnnounce" v-bind="announce">
        <template v-for="(chunk, idx) in announceChunks" :key="idx">{{ chunk }}</template>
      </span>
    </template>
    <div v-else-if="as === 'div'" v-bind="mergeProps(attrs, root)" :ref="root.ref">
      <slot :props="root" :open="isOpen" :remaining="remaining" :duration="resolvedDuration" />
      <span v-if="showAnnounce" v-bind="announce">
        <template v-for="(chunk, idx) in announceChunks" :key="idx">{{ chunk }}</template>
      </span>
    </div>
    <component :is="as" v-else v-bind="mergeProps(attrs, root)" :ref="root.ref">
      <slot :props="root" :open="isOpen" :remaining="remaining" :duration="resolvedDuration" />
      <span v-if="showAnnounce" v-bind="announce">
        <template v-for="(chunk, idx) in announceChunks" :key="idx">{{ chunk }}</template>
      </span>
    </component>
  </Teleport>
  <template v-else-if="as === 'template' && rendered">
    <TemplateMerge :part="mergeProps(attrs, root)">
      <slot :props="mergeProps(attrs, root)" :open="isOpen" :remaining="remaining" :duration="resolvedDuration" />
    </TemplateMerge>
    <span v-if="showAnnounce" v-bind="announce">
      <template v-for="(chunk, idx) in announceChunks" :key="idx">{{ chunk }}</template>
    </span>
  </template>
  <div v-else-if="as === 'div' && rendered" v-bind="root" :ref="root.ref">
    <slot :props="root" :open="isOpen" :remaining="remaining" :duration="resolvedDuration" />
    <span v-if="showAnnounce" v-bind="announce">
      <template v-for="(chunk, idx) in announceChunks" :key="idx">{{ chunk }}</template>
    </span>
  </div>
  <component :is="as" v-else-if="rendered" v-bind="root" :ref="root.ref">
    <slot :props="root" :open="isOpen" :remaining="remaining" :duration="resolvedDuration" />
    <span v-if="showAnnounce" v-bind="announce">
      <template v-for="(chunk, idx) in announceChunks" :key="idx">{{ chunk }}</template>
    </span>
  </component>
</template>
