<script setup lang="ts">
import { shallowRef } from 'vue';
import AvatarFallback from '../../components/AvatarFallback.vue';
import AvatarImage from '../../components/AvatarImage.vue';
import AvatarRoot from '../../components/AvatarRoot.vue';

const VALID_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const { n = 1 } = defineProps<{ n?: number }>();
const showImg = shallowRef(false);
</script>

<template>
  <button data-flip type="button" @click="showImg = !showImg">
    Flip
  </button>
  <AvatarRoot v-for="i in n" :key="i">
    <AvatarImage :src="showImg ? VALID_PIXEL : ''" :alt="`User ${i}`" />
    <AvatarFallback>U{{ i }}</AvatarFallback>
  </AvatarRoot>
</template>
