<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { SelectPosition } from '../../composables/useSelectContent';
import type { SelectItemSelectEvent } from '../../composables/useSelectItem';
import { ref } from 'vue';
import SelectArrow from '../../components/SelectArrow.vue';
import SelectContent from '../../components/SelectContent.vue';
import SelectGroup from '../../components/SelectGroup.vue';
import SelectIcon from '../../components/SelectIcon.vue';
import SelectItem from '../../components/SelectItem.vue';
import SelectItemIndicator from '../../components/SelectItemIndicator.vue';
import SelectItemText from '../../components/SelectItemText.vue';
import SelectLabel from '../../components/SelectLabel.vue';
import SelectPortal from '../../components/SelectPortal.vue';
import SelectRoot from '../../components/SelectRoot.vue';
import SelectSeparator from '../../components/SelectSeparator.vue';
import SelectTrigger from '../../components/SelectTrigger.vue';
import SelectValue from '../../components/SelectValue.vue';
import SelectViewport from '../../components/SelectViewport.vue';

const props = withDefaults(defineProps<{
  defaultValue?: string | string[];
  defaultOpen?: boolean;
  multiple?: boolean;
  loop?: boolean;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  dir?: Direction;
  position?: SelectPosition;
  vetoSelect?: boolean;
}>(), {
  defaultOpen: false,
  multiple: false,
  loop: false,
  disabled: false,
  required: false,
  dir: 'ltr',
  position: 'item-aligned',
  vetoSelect: false,
});

const catalog = [
  {
    label: 'Berries',
    items: [
      { value: 'cherry', label: 'Cherry' },
      { value: 'cloudberry', label: 'Cloudberry' },
    ],
  },
  {
    label: 'Orchard',
    items: [
      { value: 'apple', label: 'Apple' },
      { value: 'apricot', label: 'Apricot', disabled: true },
      { value: 'banana', label: 'Banana' },
    ],
  },
];

const chosen = ref<string | string[] | undefined>(props.defaultValue);

function onItemSelect(event: SelectItemSelectEvent<string>) {
  if (props.vetoSelect)
    event.preventDefault();
}
</script>

<template>
  <form aria-label="Order" class="sel-form">
    <SelectRoot
      v-model="chosen"
      :default-value="props.defaultValue"
      :default-open="props.defaultOpen"
      :multiple="props.multiple"
      :items="catalog"
      :dir="props.dir"
      :disabled="props.disabled"
      :required="props.required"
      :name="props.name"
    >
      <SelectTrigger aria-label="Fruit" class="sel-trigger">
        <SelectValue placeholder="Pick a fruit…" class="sel-value" />
        <SelectIcon class="sel-icon">
          ▼
        </SelectIcon>
      </SelectTrigger>

      <SelectPortal>
        <SelectContent :position="props.position" :loop="props.loop" class="sel-content">
          <SelectViewport class="sel-viewport">
            <SelectGroup class="sel-group-berries">
              <SelectLabel class="sel-label-berries">
                Berries
              </SelectLabel>
              <SelectItem value="cherry" class="item-cherry" @select="onItemSelect">
                <SelectItemText class="txt-cherry">
                  Cherry
                </SelectItemText>
                <SelectItemIndicator class="sel-ind">
                  ✓
                </SelectItemIndicator>
              </SelectItem>
              <SelectItem value="cloudberry" class="item-cloudberry" @select="onItemSelect">
                <SelectItemText class="txt-cloudberry">
                  Cloudberry
                </SelectItemText>
                <SelectItemIndicator class="sel-ind">
                  ✓
                </SelectItemIndicator>
              </SelectItem>
            </SelectGroup>

            <SelectSeparator class="sel-sep" />

            <SelectGroup class="sel-group-orchard">
              <SelectLabel class="sel-label-orchard">
                Orchard
              </SelectLabel>
              <SelectItem value="apple" class="item-apple" @select="onItemSelect">
                <SelectItemText class="txt-apple">
                  Apple
                </SelectItemText>
                <SelectItemIndicator class="sel-ind">
                  ✓
                </SelectItemIndicator>
              </SelectItem>
              <SelectItem value="apricot" disabled class="item-apricot" @select="onItemSelect">
                <SelectItemText class="txt-apricot">
                  Apricot
                </SelectItemText>
                <SelectItemIndicator class="sel-ind">
                  ✓
                </SelectItemIndicator>
              </SelectItem>
              <SelectItem value="banana" class="item-banana" @select="onItemSelect">
                <SelectItemText class="txt-banana">
                  Banana
                </SelectItemText>
                <SelectItemIndicator class="sel-ind">
                  ✓
                </SelectItemIndicator>
              </SelectItem>
            </SelectGroup>
          </SelectViewport>

          <SelectArrow class="sel-arrow" />
        </SelectContent>
      </SelectPortal>
    </SelectRoot>
  </form>

  <button type="button" class="outside" :style="{ marginLeft: '360px' }">
    Outside
  </button>

  <output data-value>{{ Array.isArray(chosen) ? (chosen.join(',') || 'empty') : (chosen ?? 'none') }}</output>
</template>
