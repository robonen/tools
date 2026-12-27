<script setup lang="ts">
import { ref } from 'vue';
import EditableArea from '../../components/EditableArea.vue';
import EditableCancelTrigger from '../../components/EditableCancelTrigger.vue';
import EditableEditTrigger from '../../components/EditableEditTrigger.vue';
import EditableInput from '../../components/EditableInput.vue';
import EditablePreview from '../../components/EditablePreview.vue';
import EditableRoot from '../../components/EditableRoot.vue';
import EditableSubmitTrigger from '../../components/EditableSubmitTrigger.vue';

const { defaultValue = 'Ada', activationMode = 'focus', submitMode = 'blur', disabled = false, readonly = false, required = false, name, selectOnFocus = false, autoResize = false, defaultEditing = false, maxLength } = defineProps<{ defaultValue?: string; activationMode?: 'focus' | 'dblclick' | 'none'; submitMode?: 'blur' | 'enter' | 'both' | 'none'; disabled?: boolean; readonly?: boolean; required?: boolean; name?: string; selectOnFocus?: boolean; autoResize?: boolean; defaultEditing?: boolean; maxLength?: number }>();
const submitted = ref<string[]>([]);
const model = ref(defaultValue);
</script>

<template>
  <form aria-label="Profile" @submit.prevent>
    <label for="name-input">Name</label>
    <EditableRoot v-model="model" id="name-input" :default-value="defaultValue" :activation-mode="activationMode" :submit-mode="submitMode" :disabled="disabled" :readonly="readonly" :required="required" :name="name" :select-on-focus="selectOnFocus" :auto-resize="autoResize" :default-editing="defaultEditing" :max-length="maxLength" placeholder="Your name" @submit="submitted.push($event)">
      <EditableArea>
        <EditablePreview />
        <EditableInput />
      </EditableArea>
      <EditableEditTrigger />
      <EditableSubmitTrigger />
      <EditableCancelTrigger />
    </EditableRoot>
    <button type="reset">
      Reset
    </button>
  </form>
  <output data-value>{{ model }}</output>
  <output data-submitted>{{ submitted.join(",") }}</output>
  <button type="button" data-outside>
    Outside
  </button>
</template>
