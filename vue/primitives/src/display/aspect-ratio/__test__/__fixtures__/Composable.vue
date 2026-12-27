<script setup lang="ts">
import { shallowRef } from 'vue';
import { useAspectRatio } from '../../index';

const props = withDefaults(defineProps<{
  initialRatio?: number;
}>(), {
  initialRatio: 16 / 9,
});

const liveRatio = shallowRef(props.initialRatio);
const { ratio, aspect, parts: { wrapper, content } } = useAspectRatio({
  ratio: liveRatio,
});
</script>

<template>
  <div class="ar-host">
    <button type="button" data-set-square @click="liveRatio = 1">
      1:1
    </button>
    <button type="button" data-set-classic @click="liveRatio = 4 / 3">
      4:3
    </button>

    <div v-bind="wrapper" :ref="wrapper.ref">
      <div v-bind="content" :ref="content.ref" id="hero-frame" class="frame-box" data-frame>
        <img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="Preview frame">
        <output data-geometry>{{ ratio.toFixed(4) }}|{{ aspect.toFixed(2) }}</output>
      </div>
    </div>
  </div>
</template>
