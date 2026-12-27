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

      <ToastViewport v-slot="{ props: vpProps }" as="template" :label="viewportLabel" :hotkey="hotkey">
        <div v-bind="vpProps" :ref="vpProps.ref" class="mine">
          <ToastRoot
            v-slot="{ props: rootProps }"
            v-model:open="openState"
            as="template"
            :default-open="defaultOpen"
            :force-mount="forceMount"
            :duration="duration"
            :type="type"
          >
            <div v-bind="rootProps" :ref="rootProps.ref" class="toast-first mine-toast">
              <ToastTitle v-slot="{ props: titleProps }" as="template">
                <div v-bind="titleProps" :ref="titleProps.ref">
                  Message archived
                </div>
              </ToastTitle>
              <ToastDescription v-slot="{ props: descProps }" as="template">
                <div v-bind="descProps" :ref="descProps.ref">
                  Moved Weekly digest to archive.
                </div>
              </ToastDescription>
              <ToastAnnounceExclude v-slot="{ props: exProps }" as="template" alt-text="just now">
                <span v-bind="exProps" :ref="exProps.ref">2s</span>
              </ToastAnnounceExclude>
              <ToastAction v-slot="{ props: actProps }" as="template" alt-text="Undo archiving">
                <button v-bind="actProps" :ref="actProps.ref" class="action-first">
                  Undo
                </button>
              </ToastAction>
              <ToastClose v-slot="{ props: closeProps }" as="template">
                <button v-bind="closeProps" :ref="closeProps.ref" aria-label="Dismiss" class="close-first">
                  ×
                </button>
              </ToastClose>
            </div>
          </ToastRoot>

          <ToastRoot
            v-if="showSecond"
            v-slot="{ props: root2Props }"
            v-model:open="openSecond"
            as="template"
            :duration="Infinity"
          >
            <div v-bind="root2Props" :ref="root2Props.ref" class="toast-second">
              <ToastTitle v-slot="{ props: title2Props }" as="template">
                <div v-bind="title2Props" :ref="title2Props.ref">
                  File uploaded
                </div>
              </ToastTitle>
              <ToastClose v-slot="{ props: close2Props }" as="template">
                <button v-bind="close2Props" :ref="close2Props.ref" aria-label="Dismiss second" class="close-second">
                  ×
                </button>
              </ToastClose>
            </div>
          </ToastRoot>
        </div>
      </ToastViewport>

      <button type="button" class="after-btn">
        After
      </button>
    </ToastProvider>
    <output>{{ openState }}</output>
  </div>
</template>
