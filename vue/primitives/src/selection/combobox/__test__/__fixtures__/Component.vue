<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { ComboboxItemSelectEvent } from '../../composables/useComboboxItem';
import { ref } from 'vue';
import {
  ComboboxAnchor,
  ComboboxArrow,
  ComboboxCancel,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxLabel,
  ComboboxPortal,
  ComboboxRoot,
  ComboboxSeparator,
  ComboboxTrigger,
  ComboboxViewport,
} from '../../index';

const props = withDefaults(defineProps<{
  defaultValue?: string | string[];
  defaultOpen?: boolean;
  defaultSearchTerm?: string;
  multiple?: boolean;
  loop?: boolean;
  disabled?: boolean;
  required?: boolean;
  resetModelValueOnClear?: boolean;
  name?: string;
  dir?: Direction;
  vetoSelect?: boolean;
}>(), {
  defaultOpen: false,
  multiple: false,
  loop: true,
  disabled: false,
  required: false,
  resetModelValueOnClear: false,
  dir: 'ltr',
  vetoSelect: false,
});

const catalog = [
  {
    label: 'Drinks',
    items: [
      { value: 'cafe', label: 'Café' },
      { value: 'chai', label: 'Chai' },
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

const flatLabels: Record<string, string> = {
  cafe: 'Café',
  chai: 'Chai',
  apple: 'Apple',
  apricot: 'Apricot',
  banana: 'Banana',
};

function formatDisplay(val: string | string[] | undefined): string {
  if (!val)
    return '';
  if (Array.isArray(val))
    return val.map(v => flatLabels[v] ?? v).join(', ');
  return flatLabels[val] ?? val;
}

const chosen = ref<string | string[] | undefined>(props.defaultValue);
const queryText = ref(props.defaultSearchTerm ?? '');

function onItemSelect(event: ComboboxItemSelectEvent<string>) {
  if (props.vetoSelect)
    event.preventDefault();
}
</script>

<template>
  <form aria-label="Order" class="cb-form">
    <ComboboxRoot
      :model-value="chosen as never"
      :default-value="props.defaultValue as never"
      :default-open="props.defaultOpen"
      :default-search-term="props.defaultSearchTerm"
      :multiple="props.multiple"
      :loop="props.loop"
      :items="catalog"
      :display-value="formatDisplay"
      :reset-model-value-on-clear="props.resetModelValueOnClear"
      :dir="props.dir"
      :disabled="props.disabled"
      :required="props.required"
      :name="props.name"
      @update:model-value="(val: string | string[] | undefined) => { chosen = val; }"
      @update:search-term="(val: string) => { queryText = val; }"
    >
      <ComboboxAnchor class="cb-anchor">
        <ComboboxInput
          aria-label="Beverage"
          placeholder="Search items..."
          class="cb-input"
        />
        <ComboboxCancel class="cb-cancel">
          ✕
        </ComboboxCancel>
        <ComboboxTrigger class="cb-trigger">
          ▾
        </ComboboxTrigger>
      </ComboboxAnchor>

      <ComboboxPortal>
        <ComboboxContent :side-offset="4" class="cb-content">
          <ComboboxViewport class="cb-viewport">
            <ComboboxEmpty class="cb-empty">
              No items found.
            </ComboboxEmpty>

            <ComboboxGroup class="cb-group-drinks">
              <ComboboxLabel class="cb-label-drinks">
                Drinks
              </ComboboxLabel>
              <ComboboxItem value="cafe" text-value="Café" class="item-cafe" @select="onItemSelect">
                <span>Café</span>
                <ComboboxItemIndicator class="cb-ind">
                  ✓
                </ComboboxItemIndicator>
              </ComboboxItem>
              <ComboboxItem value="chai" text-value="Chai" class="item-chai" @select="onItemSelect">
                <span>Chai</span>
                <ComboboxItemIndicator class="cb-ind">
                  ✓
                </ComboboxItemIndicator>
              </ComboboxItem>
            </ComboboxGroup>

            <ComboboxSeparator class="cb-sep" />

            <ComboboxGroup class="cb-group-orchard">
              <ComboboxLabel class="cb-label-orchard">
                Orchard
              </ComboboxLabel>
              <ComboboxItem value="apple" text-value="Apple" class="item-apple" @select="onItemSelect">
                <span>Apple</span>
                <ComboboxItemIndicator class="cb-ind">
                  ✓
                </ComboboxItemIndicator>
              </ComboboxItem>
              <ComboboxItem value="apricot" text-value="Apricot" disabled class="item-apricot" @select="onItemSelect">
                <span>Apricot</span>
                <ComboboxItemIndicator class="cb-ind">
                  ✓
                </ComboboxItemIndicator>
              </ComboboxItem>
              <ComboboxItem value="banana" text-value="Banana" class="item-banana" @select="onItemSelect">
                <span>Banana</span>
                <ComboboxItemIndicator class="cb-ind">
                  ✓
                </ComboboxItemIndicator>
              </ComboboxItem>
            </ComboboxGroup>
          </ComboboxViewport>

          <ComboboxArrow class="cb-arrow" />
        </ComboboxContent>
      </ComboboxPortal>
    </ComboboxRoot>
  </form>

  <button type="button" class="outside" :style="{ marginLeft: '360px' }">
    Outside
  </button>

  <output data-value>{{ Array.isArray(chosen) ? (chosen.join(',') || 'empty') : (chosen ?? 'none') }}</output>
  <output data-search>{{ queryText || 'idle' }}</output>
</template>
