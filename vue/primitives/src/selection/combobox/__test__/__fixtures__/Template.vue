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
      <ComboboxAnchor v-slot="{ props: anchorProps }" as="template">
        <div v-bind="anchorProps" :ref="anchorProps.ref" class="cb-anchor custom-anchor">
          <ComboboxInput v-slot="{ props: inputProps }" as="template">
            <input
              v-bind="inputProps"
              :ref="inputProps.ref"
              aria-label="Beverage"
              placeholder="Search items..."
              class="cb-input custom-input"
            >
          </ComboboxInput>
          <ComboboxCancel v-slot="{ props: cancelProps }" as="template">
            <button v-bind="cancelProps" :ref="cancelProps.ref" class="cb-cancel custom-cancel">
              ✕
            </button>
          </ComboboxCancel>
          <ComboboxTrigger v-slot="{ props: trigProps }" as="template">
            <button v-bind="trigProps" :ref="trigProps.ref" class="cb-trigger custom-trigger">
              ▾
            </button>
          </ComboboxTrigger>
        </div>
      </ComboboxAnchor>

      <ComboboxPortal>
        <ComboboxContent v-slot="{ props: contentProps }" as="template" :side-offset="4">
          <div v-bind="contentProps" :ref="contentProps.ref" class="cb-content custom-content">
            <ComboboxViewport v-slot="{ props: vpProps }" as="template">
              <div v-bind="vpProps" :ref="vpProps.ref" class="cb-viewport custom-viewport">
                <ComboboxEmpty v-slot="{ props: emptyProps }" as="template">
                  <div v-bind="emptyProps" :ref="emptyProps.ref" class="cb-empty custom-empty">
                    No items found.
                  </div>
                </ComboboxEmpty>

                <ComboboxGroup v-slot="{ props: grpDrinks }" as="template">
                  <div v-bind="grpDrinks" :ref="grpDrinks.ref" class="cb-group-drinks custom-group">
                    <ComboboxLabel v-slot="{ props: lblDrinks }" as="template">
                      <div v-bind="lblDrinks" :ref="lblDrinks.ref" class="cb-label-drinks custom-label">
                        Drinks
                      </div>
                    </ComboboxLabel>
                    <ComboboxItem v-slot="{ props: pCafe }" as="template" value="cafe" text-value="Café" @select="onItemSelect">
                      <div v-bind="pCafe" :ref="pCafe.ref" class="item-cafe custom-item">
                        <span>Café</span>
                        <ComboboxItemIndicator v-slot="{ props: indCafe }" as="template">
                          <span v-bind="indCafe" :ref="indCafe.ref" class="cb-ind custom-ind">✓</span>
                        </ComboboxItemIndicator>
                      </div>
                    </ComboboxItem>
                    <ComboboxItem v-slot="{ props: pChai }" as="template" value="chai" text-value="Chai" @select="onItemSelect">
                      <div v-bind="pChai" :ref="pChai.ref" class="item-chai custom-item">
                        <span>Chai</span>
                        <ComboboxItemIndicator v-slot="{ props: indChai }" as="template">
                          <span v-bind="indChai" :ref="indChai.ref" class="cb-ind custom-ind">✓</span>
                        </ComboboxItemIndicator>
                      </div>
                    </ComboboxItem>
                  </div>
                </ComboboxGroup>

                <ComboboxSeparator v-slot="{ props: sepProps }" as="template">
                  <div v-bind="sepProps" :ref="sepProps.ref" class="cb-sep custom-sep" />
                </ComboboxSeparator>

                <ComboboxGroup v-slot="{ props: grpOrchard }" as="template">
                  <div v-bind="grpOrchard" :ref="grpOrchard.ref" class="cb-group-orchard custom-group">
                    <ComboboxLabel v-slot="{ props: lblOrchard }" as="template">
                      <div v-bind="lblOrchard" :ref="lblOrchard.ref" class="cb-label-orchard custom-label">
                        Orchard
                      </div>
                    </ComboboxLabel>
                    <ComboboxItem v-slot="{ props: pApple }" as="template" value="apple" text-value="Apple" @select="onItemSelect">
                      <div v-bind="pApple" :ref="pApple.ref" class="item-apple custom-item">
                        <span>Apple</span>
                        <ComboboxItemIndicator v-slot="{ props: indApple }" as="template">
                          <span v-bind="indApple" :ref="indApple.ref" class="cb-ind custom-ind">✓</span>
                        </ComboboxItemIndicator>
                      </div>
                    </ComboboxItem>
                    <ComboboxItem v-slot="{ props: pApricot }" as="template" value="apricot" text-value="Apricot" disabled @select="onItemSelect">
                      <div v-bind="pApricot" :ref="pApricot.ref" class="item-apricot custom-item">
                        <span>Apricot</span>
                        <ComboboxItemIndicator v-slot="{ props: indApricot }" as="template">
                          <span v-bind="indApricot" :ref="indApricot.ref" class="cb-ind custom-ind">✓</span>
                        </ComboboxItemIndicator>
                      </div>
                    </ComboboxItem>
                    <ComboboxItem v-slot="{ props: pBanana }" as="template" value="banana" text-value="Banana" @select="onItemSelect">
                      <div v-bind="pBanana" :ref="pBanana.ref" class="item-banana custom-item">
                        <span>Banana</span>
                        <ComboboxItemIndicator v-slot="{ props: indBanana }" as="template">
                          <span v-bind="indBanana" :ref="indBanana.ref" class="cb-ind custom-ind">✓</span>
                        </ComboboxItemIndicator>
                      </div>
                    </ComboboxItem>
                  </div>
                </ComboboxGroup>
              </div>
            </ComboboxViewport>

            <ComboboxArrow v-slot="{ props: arrowProps }" as="template">
              <svg v-bind="arrowProps" :ref="arrowProps.ref" class="cb-arrow custom-arrow" />
            </ComboboxArrow>
          </div>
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
