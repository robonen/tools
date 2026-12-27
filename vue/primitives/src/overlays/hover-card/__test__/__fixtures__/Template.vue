<script setup lang="ts">
import { ref } from 'vue';
import HoverCardContent from '../../components/HoverCardContent.vue';
import HoverCardPortal from '../../components/HoverCardPortal.vue';
import HoverCardRoot from '../../components/HoverCardRoot.vue';
import HoverCardTrigger from '../../components/HoverCardTrigger.vue';
import { HoverCardArrow } from '../../index';

const { defaultOpen = false, openDelay = 0, closeDelay = 0 } = defineProps<{ defaultOpen?: boolean; openDelay?: number; closeDelay?: number }>();
const open = ref(defaultOpen);
</script>

<template>
  <p style="padding: 40px">
    <HoverCardRoot v-model:open="open" :default-open="defaultOpen" :open-delay="openDelay" :close-delay="closeDelay">
      <HoverCardTrigger v-slot="{ props }" as="template">
        <a v-bind="props" :ref="props.ref" href="#ada" class="mine">Ada</a>
      </HoverCardTrigger>
      <HoverCardPortal>
        <HoverCardContent v-slot="{ props }" :side-offset="4" as="template">
          <section v-bind="props" :ref="props.ref" class="content" style="width: 160px; height: 60px">
            Ada Lovelace <a href="#profile">Profile</a>
            <HoverCardArrow />
          </section>
        </HoverCardContent>
      </HoverCardPortal>
    </HoverCardRoot>
  </p>
  <button type="button" class="outside" style="margin-top: 200px">
    Outside
  </button>
  <output data-open>{{ open }}</output>
</template>
