<script setup lang="ts">
import { ref } from 'vue';
import DrawerContent from '../../components/DrawerContent.vue';
import DrawerHandle from '../../components/DrawerHandle.vue';
import DrawerOverlay from '../../components/DrawerOverlay.vue';
import DrawerRoot from '../../components/DrawerRoot.vue';
import { DrawerClose, DrawerDescription, DrawerPortal, DrawerTitle, DrawerTrigger } from '../../index';

const { defaultOpen = false, modal = true, dismissible = true } = defineProps<{ defaultOpen?: boolean; modal?: boolean; dismissible?: boolean }>();
const open = ref(defaultOpen);
</script>

<template>
  <DrawerRoot v-model:open="open" :modal="modal" :dismissible="dismissible">
    <DrawerTrigger v-slot="{ props }" as="template">
      <button v-bind="props" :ref="props.ref" class="mine">
        Filters
      </button>
    </DrawerTrigger>
    <DrawerPortal>
      <DrawerOverlay class="overlay" />
      <DrawerContent class="content" style="position: fixed; bottom: 0; height: 200px; width: 200px">
        <DrawerHandle />
        <DrawerTitle v-slot="{ props }" as="template">
          <h3 v-bind="props" :ref="props.ref">
            Filters
          </h3>
        </DrawerTitle>
        <DrawerDescription>Narrow the results.</DrawerDescription>
        <DrawerClose v-slot="{ props }" as="template">
          <button v-bind="props" :ref="props.ref">
            Done
          </button>
        </DrawerClose>
      </DrawerContent>
    </DrawerPortal>
  </DrawerRoot>
  <output data-open>{{ open }}</output>
</template>
