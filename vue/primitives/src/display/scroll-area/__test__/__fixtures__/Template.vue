<script setup lang="ts">
import type { ScrollAreaType, ScrollDirection } from '../../index';
import { useTemplateRef } from 'vue';
import {
  ScrollAreaCorner,
  ScrollAreaRoot,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from '../../index';

const props = withDefaults(defineProps<{
  type?: ScrollAreaType;
  dir?: ScrollDirection;
  verticalOnly?: boolean;
  shortContent?: boolean;
}>(), {
  type: 'always',
  dir: 'ltr',
  verticalOnly: false,
  shortContent: false,
});

const rootRef = useTemplateRef('rootRef');

function jumpMiddle() {
  rootRef.value?.scrollTo({ top: 150, left: props.dir === 'rtl' ? -150 : 150 });
}

function resetScroll() {
  rootRef.value?.scrollTopLeft();
}
</script>

<template>
  <div class="sa-fixture">
    <ScrollAreaRoot
      ref="rootRef"
      v-slot="{ props: rootProps }"
      as="template"
      :type="type"
      :dir="dir"
    >
      <section
        v-bind="rootProps"
        :ref="rootProps.ref"
        class="sa-root custom-sa-root"
        style="width: 120px; height: 120px; overflow: hidden;"
      >
        <ScrollAreaViewport
          v-slot="{ props: vpProps, contentProps }"
          as="template"
        >
          <div
            v-bind="vpProps"
            :ref="vpProps.ref"
            aria-label="Release notes"
            class="custom-sa-viewport"
            style="width: 100%; height: 100%;"
          >
            <div
              v-bind="contentProps"
              :ref="contentProps.ref"
            >
              <div
                :style="{
                  width: shortContent || verticalOnly ? '80px' : '420px',
                  height: shortContent ? '60px' : '420px',
                }"
              >
                Scrollable payload
              </div>
            </div>
          </div>
        </ScrollAreaViewport>

        <ScrollAreaScrollbar
          v-slot="{ props: sbYProps }"
          as="template"
          orientation="vertical"
        >
          <div
            v-bind="sbYProps"
            :ref="sbYProps.ref"
            class="custom-sa-bar-y"
            style="width: 12px;"
          >
            <ScrollAreaThumb
              v-slot="{ props: thumbYProps }"
              as="template"
            >
              <div
                v-bind="thumbYProps"
                :ref="thumbYProps.ref"
                class="custom-sa-thumb-y"
              />
            </ScrollAreaThumb>
          </div>
        </ScrollAreaScrollbar>

        <ScrollAreaScrollbar
          v-if="!verticalOnly"
          v-slot="{ props: sbXProps }"
          as="template"
          orientation="horizontal"
        >
          <div
            v-bind="sbXProps"
            :ref="sbXProps.ref"
            class="custom-sa-bar-x"
            style="height: 12px;"
          >
            <ScrollAreaThumb
              v-slot="{ props: thumbXProps }"
              as="template"
            >
              <div
                v-bind="thumbXProps"
                :ref="thumbXProps.ref"
                class="custom-sa-thumb-x"
              />
            </ScrollAreaThumb>
          </div>
        </ScrollAreaScrollbar>

        <ScrollAreaCorner
          v-if="!verticalOnly"
          v-slot="{ props: cornerProps }"
          as="template"
        >
          <div
            v-bind="cornerProps"
            :ref="cornerProps.ref"
            class="custom-sa-corner"
          />
        </ScrollAreaCorner>
      </section>
    </ScrollAreaRoot>

    <button
      type="button"
      data-jump
      @click="jumpMiddle"
    >
      Jump
    </button>
    <button
      type="button"
      data-reset
      @click="resetScroll"
    >
      Reset
    </button>
  </div>
</template>
