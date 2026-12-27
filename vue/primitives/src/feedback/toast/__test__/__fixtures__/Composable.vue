<script setup lang="ts">
import type { SwipeDirection, ToastType } from '../../composables/utils';
import { shallowRef } from 'vue';
import { useToast } from '../../composables/useToast';
import {
  useToastAction,
  useToastAnnounceExclude,
  useToastClose,
  useToastDescription,
  useToastTitle,
} from '../../composables/useToastParts';
import { useToastProvider } from '../../composables/useToastProvider';
import { useToastViewport } from '../../composables/useToastViewport';

const props = withDefaults(defineProps<{
  defaultOpen?: boolean;
  forceMount?: boolean;
  duration?: number;
  type?: ToastType;
  swipeDirection?: SwipeDirection;
  swipeThreshold?: number;
  disableSwipe?: boolean;
  hotkey?: string[];
  viewportLabel?: string;
  showSecond?: boolean;
}>(), {
  defaultOpen: true,
  forceMount: false,
  duration: Infinity,
  type: 'background',
  swipeDirection: 'right',
  swipeThreshold: 20,
  disableSwipe: false,
  hotkey: undefined,
  viewportLabel: undefined,
  showSecond: false,
});

const openState = shallowRef(props.defaultOpen);

const provider = useToastProvider({
  duration: () => props.duration,
  swipeDirection: () => props.swipeDirection,
  swipeThreshold: () => props.swipeThreshold,
  disableSwipe: () => props.disableSwipe,
});

const viewportApi = useToastViewport({
  provider,
  label: () => props.viewportLabel,
  hotkey: () => props.hotkey,
});
const { parts: { viewport } } = viewportApi;

const toast1 = useToast({
  provider,
  open: openState,
  defaultOpen: props.defaultOpen,
  forceMount: () => props.forceMount,
  duration: () => props.duration,
  type: () => props.type,
  onOpenChange: (next) => {
    openState.value = next;
  },
});
const {
  open: isOpen1,
  rendered: rendered1,
  showAnnounce: showAnnounce1,
  announceChunks: announceChunks1,
  parts: { root: root1, announce: announce1 },
} = toast1;

const { parts: { title: title1 } } = useToastTitle({ toast: toast1 });
const { parts: { description: description1 } } = useToastDescription({ toast: toast1 });
const { parts: { exclude: exclude1 } } = useToastAnnounceExclude({ altText: 'just now' });
const { parts: { action: action1 } } = useToastAction({
  toast: toast1,
  altText: 'Undo archiving',
});
const { parts: { close: close1 } } = useToastClose({ toast: toast1 });

// Optional second toast to verify newest-to-oldest Tab order across multiple toasts.
const openSecond = shallowRef(true);
const toast2 = useToast({
  provider,
  open: () => (props.showSecond ? openSecond.value : false),
  defaultOpen: false,
  duration: Infinity,
  onOpenChange: (next) => {
    openSecond.value = next;
  },
});
const {
  rendered: rendered2,
  parts: { root: root2 },
} = toast2;
const { parts: { title: title2 } } = useToastTitle({ toast: toast2 });
const { parts: { close: close2 } } = useToastClose({ toast: toast2 });
</script>

<template>
  <div class="toast-fixture">
    <button type="button" class="before-btn" @click="openState = true">
      Show notification
    </button>

    <div v-bind="viewport" :ref="viewport.ref">
      <div v-if="rendered1" v-bind="root1" :ref="root1.ref" class="toast-first">
        <div v-bind="title1" :ref="title1.ref">
          Message archived
        </div>
        <div v-bind="description1" :ref="description1.ref">
          Moved Weekly digest to archive.
        </div>
        <span v-bind="exclude1" :ref="exclude1.ref">2s</span>
        <button v-bind="action1" :ref="action1.ref" class="action-first">
          Undo
        </button>
        <button v-bind="close1" :ref="close1.ref" aria-label="Dismiss" class="close-first">
          ×
        </button>
        <span v-if="showAnnounce1" v-bind="announce1">
          <template v-for="(chunk, idx) in announceChunks1" :key="idx">{{ chunk }}</template>
        </span>
      </div>

      <div v-if="showSecond && rendered2" v-bind="root2" :ref="root2.ref" class="toast-second">
        <div v-bind="title2" :ref="title2.ref">
          File uploaded
        </div>
        <button v-bind="close2" :ref="close2.ref" aria-label="Dismiss second" class="close-second">
          ×
        </button>
      </div>
    </div>

    <button type="button" class="after-btn">
      After
    </button>
    <output>{{ isOpen1 }}</output>
  </div>
</template>
