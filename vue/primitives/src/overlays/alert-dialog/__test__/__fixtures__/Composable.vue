<script setup lang="ts">
import { ref } from 'vue';
import { useDialogOverlay } from '../../../dialog/composables/useDialogOverlay';
import { useAlertDialog } from '../../composables/useAlertDialog';
import { useAlertDialogContent } from '../../composables/useAlertDialogContent';

const { defaultOpen = false } = defineProps<{ defaultOpen?: boolean }>();
const deleted = ref(false);

const dialog = useAlertDialog({ defaultOpen });
const { rendered, open } = dialog;
const { trigger, title, description, cancel, action } = dialog.parts;
const { rendered: contentRendered, parts: { content } } = useAlertDialogContent({ dialog });
const { rendered: overlayRendered, parts: { overlay } } = useDialogOverlay({ dialog });
</script>

<template>
  <button v-bind="trigger" :ref="trigger.ref">
    Delete project
  </button>
  <button type="button" class="outside">
    Outside
  </button>
  <Teleport v-if="rendered" to="body">
    <div v-if="overlayRendered" v-bind="overlay" :ref="overlay.ref" class="overlay" />
    <div v-if="contentRendered" v-bind="content" :ref="content.ref" class="content">
      <h2 v-bind="title" :ref="title.ref">
        Delete project
      </h2>
      <p v-bind="description" :ref="description.ref">
        It cannot be undone.
      </p>
      <button v-bind="cancel" :ref="cancel.ref">
        Cancel
      </button>
      <button v-bind="action" @click="deleted = true">
        Delete
      </button>
    </div>
  </Teleport>
  <output data-open>{{ open }}</output>
  <output data-deleted>{{ deleted }}</output>
</template>
