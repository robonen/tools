<script setup lang="ts">
import { useDialog } from '../../composables/useDialog';
import { useDialogContent } from '../../composables/useDialogContent';
import { useDialogOverlay } from '../../composables/useDialogOverlay';

const { defaultOpen = false, modal = true } = defineProps<{ defaultOpen?: boolean; modal?: boolean }>();

const dialog = useDialog({ defaultOpen, modal: () => modal });
const { rendered } = dialog;
const { trigger, title, description, close } = dialog.parts;
const { rendered: contentRendered, parts: { content } } = useDialogContent({ dialog });
const { rendered: overlayRendered, parts: { overlay } } = useDialogOverlay({ dialog });
</script>

<template>
  <button v-bind="trigger" :ref="trigger.ref">
    Edit profile
  </button>
  <button type="button" class="outside">
    Outside
  </button>
  <Teleport v-if="rendered" to="body">
    <div v-if="overlayRendered" v-bind="overlay" :ref="overlay.ref" class="overlay" />
    <div v-if="contentRendered" v-bind="content" :ref="content.ref" class="content">
      <h2 v-bind="title" :ref="title.ref">
        Edit profile
      </h2>
      <p v-bind="description" :ref="description.ref">
        Change your public name.
      </p>
      <input aria-label="Name">
      <button v-bind="close" :ref="close.ref">
        Done
      </button>
    </div>
  </Teleport>
</template>
