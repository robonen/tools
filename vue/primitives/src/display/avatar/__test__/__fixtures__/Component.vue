<script setup lang="ts">
import { shallowRef } from 'vue';
import { AvatarFallback, AvatarImage, AvatarRoot } from '../../index';

const VALID_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const props = withDefaults(defineProps<{
  mode?: 'valid' | 'empty';
}>(), {
  mode: 'valid',
});

const source = shallowRef(props.mode === 'valid' ? VALID_PIXEL : '');
</script>

<template>
  <div class="av-host">
    <button type="button" data-break @click="source = ''">
      Clear
    </button>
    <button type="button" data-restore @click="source = VALID_PIXEL">
      Load
    </button>

    <AvatarRoot class="av-root">
      <AvatarImage :src="source" alt="Ada Lovelace" class="av-img" />
      <AvatarFallback class="av-fb">
        AL
      </AvatarFallback>
    </AvatarRoot>
  </div>
</template>
