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

    <AvatarRoot v-slot="{ props: rootProps }" as="template">
      <span v-bind="rootProps" :ref="rootProps.ref" class="av-root custom-av-root">
        <AvatarImage v-slot="{ props: imgProps }" as="template" :src="source" alt="Ada Lovelace">
          <img v-bind="imgProps" :ref="imgProps.ref" class="av-img custom-av-img">
        </AvatarImage>
        <AvatarFallback v-slot="{ props: fbProps }" as="template">
          <span v-bind="fbProps" :ref="fbProps.ref" class="av-fb custom-av-fb">AL</span>
        </AvatarFallback>
      </span>
    </AvatarRoot>
  </div>
</template>
