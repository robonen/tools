<script setup lang="ts">
import { ref } from 'vue';
import TagsInputClear from '../../components/TagsInputClear.vue';
import TagsInputInput from '../../components/TagsInputInput.vue';
import TagsInputItem from '../../components/TagsInputItem.vue';
import TagsInputItemDelete from '../../components/TagsInputItemDelete.vue';
import TagsInputItemText from '../../components/TagsInputItemText.vue';
import TagsInputRoot from '../../components/TagsInputRoot.vue';

const { defaultValue = ['ada', 'grace'], addOnPaste = false, addOnTab = false, addOnBlur = false, duplicate = false, max = 0, disabled = false, required = false, name, dir, delimiter = ',' } = defineProps<{ defaultValue?: string[]; addOnPaste?: boolean; addOnTab?: boolean; addOnBlur?: boolean; duplicate?: boolean; max?: number; disabled?: boolean; required?: boolean; name?: string; dir?: 'ltr' | 'rtl'; delimiter?: string }>();
const invalid = ref('');
const model = ref<string[]>(defaultValue);
</script>

<template>
  <form aria-label="Invite" @submit.prevent>
    <label for="people">People</label>
    <TagsInputRoot v-model="model" id="people" :default-value="defaultValue" :add-on-paste="addOnPaste" :add-on-tab="addOnTab" :add-on-blur="addOnBlur" :duplicate="duplicate" :max="max" :disabled="disabled" :required="required" :name="name" :dir="dir" :delimiter="delimiter" @invalid="(tag, reason) => invalid = `${tag}:${reason}`">
      <TagsInputItem v-for="(tag, i) in model" :key="i" :value="tag" :index="i">
        <TagsInputItemText />
        <TagsInputItemDelete>×</TagsInputItemDelete>
      </TagsInputItem>
      <TagsInputInput placeholder="Add a name" />
      <TagsInputClear>Clear</TagsInputClear>
    </TagsInputRoot>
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
