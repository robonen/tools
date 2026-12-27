<script setup lang="ts">
import { ref } from 'vue';
import { useTagsInput } from '../../composables/useTagsInput';
import Tag from './parts/Tag.vue';

const { defaultValue = ['ada', 'grace'], addOnPaste = false, addOnTab = false, addOnBlur = false, duplicate = false, max = 0, disabled = false, required = false, name, dir, delimiter = ',' } = defineProps<{ defaultValue?: string[]; addOnPaste?: boolean; addOnTab?: boolean; addOnBlur?: boolean; duplicate?: boolean; max?: number; disabled?: boolean; required?: boolean; name?: string; dir?: 'ltr' | 'rtl'; delimiter?: string }>();
const invalid = ref('');

const api = useTagsInput<string>({
  id: 'people',
  defaultValue,
  addOnPaste,
  addOnTab,
  addOnBlur,
  duplicate,
  max,
  disabled: () => disabled,
  required,
  name,
  dir,
  delimiter,
  onInvalid: (tag, reason) => {
    invalid.value = `${tag}:${reason}`;
  },
});
const { root, input, clear } = api.parts;
const { tags: model, hiddenInputs } = api;
</script>

<template>
  <form aria-label="Invite" @submit.prevent>
    <label for="people">People</label>
    <div v-bind="root" :ref="root.ref">
      <Tag v-for="(tag, i) in model" :key="i" :tags="api" :value="tag" :index="i" />
      <input v-bind="input" :ref="input.ref" placeholder="Add a name">
      <button v-bind="clear">
        Clear
      </button>
      <input v-for="(hidden, i) in hiddenInputs" :key="i" v-bind="hidden">
    </div>
    <button type="reset">
      Reset
    </button>
  </form>
  <output data-tags>{{ model.join("|") }}</output>
  <output data-refused>{{ invalid }}</output>
  <button type="button" data-outside>
    Outside
  </button>
</template>
