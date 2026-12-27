<script setup lang="ts">
import type { SwipeDirection, ToastType } from '../../composables/utils';
import { shallowRef } from 'vue';
import ToastAction from '../../components/ToastAction.vue';
import ToastAnnounceExclude from '../../components/ToastAnnounceExclude.vue';
import ToastClose from '../../components/ToastClose.vue';
import ToastDescription from '../../components/ToastDescription.vue';
import ToastProvider from '../../components/ToastProvider.vue';
import ToastRoot from '../../components/ToastRoot.vue';
import ToastTitle from '../../components/ToastTitle.vue';
import ToastViewport from '../../components/ToastViewport.vue';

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
const openSecond = shallowRef(true);
</script>

<template>
  <div class="toast-fixture">
    <ToastProvider
      :duration="duration"
      :swipe-direction="swipeDirection"
      :swipe-threshold="swipeThreshold"
      :disable-swipe="disableSwipe"
    >
      <button type="button" class="before-btn" @click="openState = true">
        Show notification
      </button>

      <ToastViewport :label="viewportLabel" :hotkey="hotkey">
        <ToastRoot
          v-model:open="openState"
          :default-open="defaultOpen"
          :force-mount="forceMount"
          :duration="duration"
          :type="type"
          class="toast-first"
        >
          <ToastTitle>Message archived</ToastTitle>
          <ToastDescription>Moved Weekly digest to archive.</ToastDescription>
          <ToastAnnounceExclude as="span" alt-text="just now">
            2s
          </ToastAnnounceExclude>
          <ToastAction alt-text="Undo archiving" class="action-first">
            Undo
          </ToastAction>
          <ToastClose aria-label="Dismiss" class="close-first">
            ×
          </ToastClose>
        </ToastRoot>

        <ToastRoot
          v-if="showSecond"
          v-model:open="openSecond"
          :duration="Infinity"
          class="toast-second"
        >
          <ToastTitle>File uploaded</ToastTitle>
          <ToastClose aria-label="Dismiss second" class="close-second">
            ×
          </ToastClose>
        </ToastRoot>
      </ToastViewport>

      <button type="button" class="after-btn">
        After
      </button>
    </ToastProvider>
    <output>{{ openState }}</output>
  </div>
</template>
