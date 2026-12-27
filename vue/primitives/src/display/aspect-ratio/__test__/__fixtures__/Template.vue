<script setup lang="ts">
import { shallowRef } from 'vue';
import { AspectRatio } from '../../index';

const props = withDefaults(defineProps<{
  initialRatio?: number;
}>(), {
  initialRatio: 16 / 9,
});

const liveRatio = shallowRef(props.initialRatio);
</script>

<template>
  <div class="ar-host">
    <button type="button" data-set-square @click="liveRatio = 1">
      1:1
    </button>
    <button type="button" data-set-classic @click="liveRatio = 4 / 3">
      4:3
    </button>

    <AspectRatio
      id="hero-frame"
      v-slot="{ props: contentProps, ratio, aspect }"
      as="template"
      :ratio="liveRatio"
      class="frame-box"
      data-frame
    >
      <figure v-bind="contentProps" :ref="contentProps.ref" class="custom-figure">
        <img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="Preview frame">
        <output data-geometry>{{ ratio.toFixed(4) }}|{{ aspect.toFixed(2) }}</output>
      </figure>
    </AspectRatio>
  </div>
</template>
