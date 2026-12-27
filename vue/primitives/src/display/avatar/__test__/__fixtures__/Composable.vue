<script setup lang="ts">
import { shallowRef } from 'vue';
import { useAvatar, useAvatarFallback, useAvatarImage } from '../../index';

const VALID_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const props = withDefaults(defineProps<{
  mode?: 'valid' | 'empty';
}>(), {
  mode: 'valid',
});

const source = shallowRef(props.mode === 'valid' ? VALID_PIXEL : '');

const avatar = useAvatar();
const { parts: { root } } = avatar;
const { parts: { image } } = useAvatarImage({
  avatar,
  src: source,
  alt: 'Ada Lovelace',
});
const { visible: showFallback, parts: { fallback } } = useAvatarFallback({
  avatar,
});
</script>

<template>
  <div class="av-host">
    <button type="button" data-break @click="source = ''">
      Clear
    </button>
    <button type="button" data-restore @click="source = VALID_PIXEL">
      Load
    </button>

    <span v-bind="root" :ref="root.ref" class="av-root">
      <img v-bind="image" :ref="image.ref" class="av-img">
      <span v-if="showFallback" v-bind="fallback" :ref="fallback.ref" class="av-fb">AL</span>
    </span>
  </div>
</template>
