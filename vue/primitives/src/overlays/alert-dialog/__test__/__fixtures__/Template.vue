<script setup lang="ts">
import { ref } from 'vue';
import AlertDialogAction from '../../components/AlertDialogAction.vue';
import AlertDialogCancel from '../../components/AlertDialogCancel.vue';
import AlertDialogContent from '../../components/AlertDialogContent.vue';
import AlertDialogRoot from '../../components/AlertDialogRoot.vue';
import { AlertDialogDescription, AlertDialogOverlay, AlertDialogPortal, AlertDialogTitle, AlertDialogTrigger } from '../../index';

const { defaultOpen = false } = defineProps<{ defaultOpen?: boolean }>();
const open = ref(defaultOpen);
const deleted = ref(false);
</script>

<template>
  <AlertDialogRoot v-model:open="open" :default-open="defaultOpen">
    <AlertDialogTrigger v-slot="{ props }" as="template">
      <button v-bind="props" :ref="props.ref" class="mine">
        Delete project
      </button>
    </AlertDialogTrigger>
    <button type="button" class="outside">
      Outside
    </button>
    <AlertDialogPortal>
      <AlertDialogOverlay class="overlay" />
      <AlertDialogContent class="content">
        <AlertDialogTitle>Delete project</AlertDialogTitle>
        <AlertDialogDescription>It cannot be undone.</AlertDialogDescription>
        <AlertDialogCancel v-slot="{ props }" as="template">
          <button v-bind="props" :ref="props.ref">
            Cancel
          </button>
        </AlertDialogCancel>
        <AlertDialogAction v-slot="{ props }" as="template">
          <button v-bind="props" :ref="props.ref" @click="deleted = true">
            Delete
          </button>
        </AlertDialogAction>
      </AlertDialogContent>
    </AlertDialogPortal>
  </AlertDialogRoot>
  <output data-open>{{ open }}</output>
  <output data-deleted>{{ deleted }}</output>
</template>
