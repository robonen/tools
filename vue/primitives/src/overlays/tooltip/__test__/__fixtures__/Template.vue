<script setup lang="ts">
import { ref } from 'vue';
import TooltipContent from '../../components/TooltipContent.vue';
import TooltipPortal from '../../components/TooltipPortal.vue';
import TooltipProvider from '../../components/TooltipProvider.vue';
import TooltipRoot from '../../components/TooltipRoot.vue';
import TooltipTrigger from '../../components/TooltipTrigger.vue';
import { TooltipArrow } from '../../index';

const { defaultOpen = false, delayDuration = 0, disableHoverableContent = false } = defineProps<{ defaultOpen?: boolean; delayDuration?: number; disableHoverableContent?: boolean }>();
const open = ref(defaultOpen);
</script>

<template>
  <TooltipProvider :delay-duration="delayDuration" :skip-delay-duration="0" :disable-hoverable-content="disableHoverableContent">
    <p style="padding: 80px 40px 40px">
      <TooltipRoot v-model:open="open" :default-open="defaultOpen">
        <TooltipTrigger v-slot="{ props }" as="template">
          <button v-bind="props" :ref="props.ref" class="mine">
            Save
          </button>
        </TooltipTrigger>
        <TooltipPortal>
          <TooltipContent v-slot="{ props }" :side-offset="4" as="template">
            <section v-bind="props" :ref="props.ref" class="content" style="width: 120px; height: 24px">
              Save the file
              <TooltipArrow />
            </section>
          </TooltipContent>
        </TooltipPortal>
      </TooltipRoot>
      <button type="button" class="other">
        Other
      </button>
    </p>
    <button type="button" class="outside" style="margin-top: 200px">
      Outside
    </button>
    <output data-open>{{ open }}</output>
  </TooltipProvider>
</template>
