<script setup lang="ts">
import type { AccordionMembership } from '../../../composables/useAccordionItem';
import { useAccordionItem } from '../../../composables/useAccordionItem';

const props = defineProps<{ accordion: AccordionMembership; value: string; title: string; body: string; disabled: boolean }>();

const { rendered, parts: { item, header, trigger, content } } = useAccordionItem({
  accordion: props.accordion,
  value: () => props.value,
  disabled: () => props.disabled,
});
</script>

<template>
  <div v-bind="item" :ref="item.ref">
    <h3 v-bind="header">
      <button v-bind="trigger" :ref="trigger.ref">
        {{ title }}
      </button>
    </h3>
    <div v-if="rendered" v-bind="content" :ref="content.ref" class="ac">
      <p>{{ body }}</p>
    </div>
  </div>
</template>
