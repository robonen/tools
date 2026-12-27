<script setup lang="ts">
import { useDrawer } from '../../composables/useDrawer';
import { useDrawerContent } from '../../composables/useDrawerContent';
import { useDrawerHandle } from '../../composables/useDrawerHandle';
import { useDrawerOverlay } from '../../composables/useDrawerOverlay';

const { defaultOpen = false, modal = true, dismissible = true } = defineProps<{ defaultOpen?: boolean; modal?: boolean; dismissible?: boolean }>();

const drawer = useDrawer({ defaultOpen, modal: () => modal, dismissible: () => dismissible });
const { rendered, open } = drawer;
const { trigger, title, description, close } = drawer.parts;
const { rendered: contentRendered, parts: { content } } = useDrawerContent({ drawer });
const { rendered: overlayRendered, parts: { overlay } } = useDrawerOverlay({ drawer });
const { parts: { handle, hitArea } } = useDrawerHandle({ drawer });
</script>

<template>
  <button v-bind="trigger" :ref="trigger.ref">
    Filters
  </button>
  <Teleport v-if="rendered" to="body">
    <div v-if="overlayRendered" v-bind="overlay" :ref="overlay.ref" class="overlay" />
    <div v-if="contentRendered" v-bind="content" :ref="content.ref" class="content" style="position: fixed; bottom: 0; height: 200px; width: 200px">
      <div v-bind="handle" :ref="handle.ref">
        <span v-bind="hitArea" />
      </div>
      <h2 v-bind="title" :ref="title.ref">
        Filters
      </h2>
      <p v-bind="description" :ref="description.ref">
        Narrow the results.
      </p>
      <button v-bind="close" :ref="close.ref">
        Done
      </button>
    </div>
  </Teleport>
  <output data-open>{{ open }}</output>
</template>
