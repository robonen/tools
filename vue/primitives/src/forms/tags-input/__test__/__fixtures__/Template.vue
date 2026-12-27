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
    <TagsInputRoot v-slot="{ props: root }" v-model="model" id="people" :default-value="defaultValue" :add-on-paste="addOnPaste" :add-on-tab="addOnTab" :add-on-blur="addOnBlur" :duplicate="duplicate" :max="max" :disabled="disabled" :required="required" :name="name" :dir="dir" :delimiter="delimiter" as="template" @invalid="(tag, reason) => invalid = `${tag}:${reason}`">
      <div v-bind="root" :ref="root.ref" class="mine">
        <TagsInputItem v-for="(tag, i) in model" :key="i" v-slot="{ props: item }" :value="tag" :index="i" as="template">
          <span v-bind="item">
            <TagsInputItemText v-slot="{ props: text, text: label }" as="template">
              <b v-bind="text">{{ label }}</b>
            </TagsInputItemText>
            <TagsInputItemDelete v-slot="{ props: remove }" as="template">
              <button v-bind="remove">
                ×
              </button>
            </TagsInputItemDelete>
          </span>
        </TagsInputItem>
        <TagsInputInput v-slot="{ props: input }" as="template">
          <input v-bind="input" :ref="input.ref" placeholder="Add a name">
        </TagsInputInput>
        <TagsInputClear v-slot="{ props: clear }" as="template">
          <button v-bind="clear">
            Clear
          </button>
        </TagsInputClear>
      </div>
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
