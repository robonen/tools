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
      <SelectTrigger v-slot="{ props: trigProps }" as="template">
        <button v-bind="trigProps" :ref="trigProps.ref" aria-label="Fruit" class="sel-trigger custom-trigger">
          <SelectValue v-slot="{ props: valProps, selectedLabel }" as="template" placeholder="Pick a fruit…">
            <span v-bind="valProps" :ref="valProps.ref" class="sel-value custom-value">
              {{ selectedLabel.length ? selectedLabel.join(', ') : 'Pick a fruit…' }}
            </span>
          </SelectValue>
          <SelectIcon v-slot="{ props: iconProps }" as="template">
            <span v-bind="iconProps" class="sel-icon custom-icon">▼</span>
          </SelectIcon>
        </button>
      </SelectTrigger>

      <SelectPortal>
        <SelectContent
          v-slot="{ props: contentProps }"
          as="template"
          :position="props.position"
          :loop="props.loop"
        >
          <div v-bind="contentProps" :ref="contentProps.ref" class="sel-content custom-content">
            <SelectViewport v-slot="{ props: vpProps }" as="template">
              <div v-bind="vpProps" :ref="vpProps.ref" class="sel-viewport custom-viewport">
                <SelectGroup v-slot="{ props: grpProps }" as="template">
                  <div v-bind="grpProps" class="sel-group-berries custom-group">
                    <SelectLabel v-slot="{ props: lblProps }" as="template">
                      <div v-bind="lblProps" class="sel-label-berries custom-label">
                        Berries
                      </div>
                    </SelectLabel>
                    <SelectItem
                      v-slot="{ props: itemProps }"
                      as="template"
                      value="cherry"
                      @select="onItemSelect"
                    >
                      <div v-bind="itemProps" :ref="itemProps.ref" class="item-cherry custom-item">
                        <SelectItemText v-slot="{ props: txtProps }" as="template">
                          <span v-bind="txtProps" :ref="txtProps.ref" class="txt-cherry custom-text">Cherry</span>
                        </SelectItemText>
                        <SelectItemIndicator v-slot="{ props: indProps }" as="template">
                          <span v-bind="indProps" class="sel-ind custom-ind">✓</span>
                        </SelectItemIndicator>
                      </div>
                    </SelectItem>
                    <SelectItem
                      v-slot="{ props: itemProps }"
                      as="template"
                      value="cloudberry"
                      @select="onItemSelect"
                    >
                      <div v-bind="itemProps" :ref="itemProps.ref" class="item-cloudberry custom-item">
                        <SelectItemText v-slot="{ props: txtProps }" as="template">
                          <span v-bind="txtProps" :ref="txtProps.ref" class="txt-cloudberry custom-text">Cloudberry</span>
                        </SelectItemText>
                        <SelectItemIndicator v-slot="{ props: indProps }" as="template">
                          <span v-bind="indProps" class="sel-ind custom-ind">✓</span>
                        </SelectItemIndicator>
                      </div>
                    </SelectItem>
                  </div>
                </SelectGroup>

                <SelectSeparator v-slot="{ props: sepProps }" as="template">
                  <div v-bind="sepProps" class="sel-sep custom-sep" />
                </SelectSeparator>

                <SelectGroup v-slot="{ props: grpProps }" as="template">
                  <div v-bind="grpProps" class="sel-group-orchard custom-group">
                    <SelectLabel v-slot="{ props: lblProps }" as="template">
                      <div v-bind="lblProps" class="sel-label-orchard custom-label">
                        Orchard
                      </div>
                    </SelectLabel>
                    <SelectItem
                      v-slot="{ props: itemProps }"
                      as="template"
                      value="apple"
                      @select="onItemSelect"
                    >
                      <div v-bind="itemProps" :ref="itemProps.ref" class="item-apple custom-item">
                        <SelectItemText v-slot="{ props: txtProps }" as="template">
                          <span v-bind="txtProps" :ref="txtProps.ref" class="txt-apple custom-text">Apple</span>
                        </SelectItemText>
                        <SelectItemIndicator v-slot="{ props: indProps }" as="template">
                          <span v-bind="indProps" class="sel-ind custom-ind">✓</span>
                        </SelectItemIndicator>
                      </div>
                    </SelectItem>
                    <SelectItem
                      v-slot="{ props: itemProps }"
                      as="template"
                      value="apricot"
                      disabled
                      @select="onItemSelect"
                    >
                      <div v-bind="itemProps" :ref="itemProps.ref" class="item-apricot custom-item">
                        <SelectItemText v-slot="{ props: txtProps }" as="template">
                          <span v-bind="txtProps" :ref="txtProps.ref" class="txt-apricot custom-text">Apricot</span>
                        </SelectItemText>
                        <SelectItemIndicator v-slot="{ props: indProps }" as="template">
                          <span v-bind="indProps" class="sel-ind custom-ind">✓</span>
                        </SelectItemIndicator>
                      </div>
                    </SelectItem>
                    <SelectItem
                      v-slot="{ props: itemProps }"
                      as="template"
                      value="banana"
                      @select="onItemSelect"
                    >
                      <div v-bind="itemProps" :ref="itemProps.ref" class="item-banana custom-item">
                        <SelectItemText v-slot="{ props: txtProps }" as="template">
                          <span v-bind="txtProps" :ref="txtProps.ref" class="txt-banana custom-text">Banana</span>
                        </SelectItemText>
                        <SelectItemIndicator v-slot="{ props: indProps }" as="template">
                          <span v-bind="indProps" class="sel-ind custom-ind">✓</span>
                        </SelectItemIndicator>
                      </div>
                    </SelectItem>
                  </div>
                </SelectGroup>
              </div>
            </SelectViewport>

            <SelectArrow v-slot="{ props: arrowProps }" as="template">
              <span v-bind="arrowProps" :ref="arrowProps.ref" class="sel-arrow custom-arrow" />
            </SelectArrow>
          </div>
        </SelectContent>
      </SelectPortal>
    </SelectRoot>
  </form>

  <button type="button" class="outside" :style="{ marginLeft: '360px' }">
    Outside
  </button>

  <output data-value>{{ Array.isArray(chosen) ? (chosen.join(',') || 'empty') : (chosen ?? 'none') }}</output>
</template>
