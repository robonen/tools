<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { ComboboxItemSelectEvent } from '../../composables/useComboboxItem';
import { ref } from 'vue';
import { HIDDEN_STYLE } from '../../../../core/behaviors/useFormControl';
import { usePopperArrow } from '../../../../overlays/popper/composables/usePopperArrow';
import { useCombobox } from '../../composables/useCombobox';
import { useComboboxContent, useComboboxViewport } from '../../composables/useComboboxContent';
import {
  useComboboxAnchor,
  useComboboxCancel,
  useComboboxInput,
  useComboboxTrigger,
} from '../../composables/useComboboxInput';
import {
  useComboboxEmpty,
  useComboboxGroup,
  useComboboxItem,
  useComboboxItemIndicator,
  useComboboxLabel,
  useComboboxSeparator,
} from '../../composables/useComboboxItem';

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

function onItemSelect(event: ComboboxItemSelectEvent<string>) {
  if (props.vetoSelect)
    event.preventDefault();
}

const cb = useCombobox<string>({
  modelValue: () => chosen.value,
  defaultValue: props.defaultValue,
  defaultOpen: () => props.defaultOpen,
  defaultSearchTerm: props.defaultSearchTerm,
  multiple: () => props.multiple,
  loop: () => props.loop,
  items: catalog,
  displayValue: formatDisplay,
  resetModelValueOnClear: () => props.resetModelValueOnClear,
  dir: () => props.dir,
  disabled: () => props.disabled,
  required: () => props.required,
  name: () => props.name,
  onChange: (val) => {
    chosen.value = val;
  },
});

const anchor = useComboboxAnchor({ combobox: cb });
const inp = useComboboxInput({ combobox: cb });
const cancel = useComboboxCancel({ combobox: cb });
const trig = useComboboxTrigger({ combobox: cb });

const content = useComboboxContent({ combobox: cb, sideOffset: 4 });
const vp = useComboboxViewport({ content });
const arrow = usePopperArrow({ content: content.popper });
const empty = useComboboxEmpty({ combobox: cb });

const drinksGrp = useComboboxGroup({ combobox: cb });
const drinksLbl = useComboboxLabel({ group: drinksGrp });

const cafeItem = useComboboxItem({ combobox: cb, group: drinksGrp, value: 'cafe', textValue: 'Café', onSelect: onItemSelect });
const cafeInd = useComboboxItemIndicator({ item: cafeItem });

const chaiItem = useComboboxItem({ combobox: cb, group: drinksGrp, value: 'chai', textValue: 'Chai', onSelect: onItemSelect });
const chaiInd = useComboboxItemIndicator({ item: chaiItem });

const sep = useComboboxSeparator();

const orchardGrp = useComboboxGroup({ combobox: cb });
const orchardLbl = useComboboxLabel({ group: orchardGrp });

const appleItem = useComboboxItem({ combobox: cb, group: orchardGrp, value: 'apple', textValue: 'Apple', onSelect: onItemSelect });
const appleInd = useComboboxItemIndicator({ item: appleItem });

const apricotItem = useComboboxItem({ combobox: cb, group: orchardGrp, value: 'apricot', textValue: 'Apricot', disabled: true, onSelect: onItemSelect });
const apricotInd = useComboboxItemIndicator({ item: apricotItem });

const bananaItem = useComboboxItem({ combobox: cb, group: orchardGrp, value: 'banana', textValue: 'Banana', onSelect: onItemSelect });
const bananaInd = useComboboxItemIndicator({ item: bananaItem });

const {
  rendered: portalRendered,
  announceText,
  value: committed,
  searchTerm: queryText,
  name: fieldName,
  form: fieldForm,
  disabled: rootDisabled,
  hasFormControl,
  hiddenInputs,
  needsRequiredValidation,
} = cb;
const { validationInput } = cb.parts;

const { anchor: anchorPart } = anchor.parts;
const { input: inputPart } = inp.parts;
const { cancel: cancelPart } = cancel.parts;
const { trigger: trigPart } = trig.parts;

const { rendered: contentRendered, isPopper } = content;
const { wrapper: wrapPart, content: contentPart, liveRegion } = content.parts;
const { viewport: vpPart } = vp.parts;
const { wrapper: arrowWrap, svg: arrowSvg } = arrow.parts;
const { path: arrowPath } = arrow;
const { rendered: emptyRendered } = empty;
const { empty: emptyPart } = empty.parts;

const { group: drinksGroupPart } = drinksGrp.parts;
const { label: drinksLabelPart } = drinksLbl.parts;
const { rendered: cafeRendered } = cafeItem;
const { item: cafePart } = cafeItem.parts;
const { rendered: cafeIndRendered } = cafeInd;
const { indicator: cafeIndPart } = cafeInd.parts;

const { rendered: chaiRendered } = chaiItem;
const { item: chaiPart } = chaiItem.parts;
const { rendered: chaiIndRendered } = chaiInd;
const { indicator: chaiIndPart } = chaiInd.parts;

const { separator: sepPart } = sep.parts;
const { group: orchardGroupPart } = orchardGrp.parts;
const { label: orchardLabelPart } = orchardLbl.parts;

const { rendered: appleRendered } = appleItem;
const { item: applePart } = appleItem.parts;
const { rendered: appleIndRendered } = appleInd;
const { indicator: appleIndPart } = appleInd.parts;

const { rendered: apricotRendered } = apricotItem;
const { item: apricotPart } = apricotItem.parts;
const { rendered: apricotIndRendered } = apricotInd;
const { indicator: apricotIndPart } = apricotInd.parts;

const { rendered: bananaRendered } = bananaItem;
const { item: bananaPart } = bananaItem.parts;
const { rendered: bananaIndRendered } = bananaInd;
const { indicator: bananaIndPart } = bananaInd.parts;
</script>

<template>
  <form aria-label="Order" class="cb-form">
    <div v-bind="anchorPart" :ref="anchorPart.ref" class="cb-anchor">
      <input
        v-bind="inputPart"
        :ref="inputPart.ref"
        aria-label="Beverage"
        placeholder="Search items..."
        class="cb-input"
      >
      <button v-bind="cancelPart" :ref="cancelPart.ref" class="cb-cancel">
        ✕
      </button>
      <button v-bind="trigPart" :ref="trigPart.ref" class="cb-trigger">
        ▾
      </button>
    </div>

    <template v-if="hasFormControl">
      <input
        v-for="(serialized, idx) in hiddenInputs"
        :key="`${idx}:${serialized}`"
        type="hidden"
        :name="fieldName"
        :form="fieldForm"
        :value="serialized"
        :disabled="rootDisabled || undefined"
        aria-hidden="true"
        tabindex="-1"
        :style="HIDDEN_STYLE"
      >
      <input
        v-if="needsRequiredValidation"
        v-bind="validationInput"
        :ref="validationInput.ref"
      >
    </template>

    <Teleport v-if="portalRendered" to="body">
      <div v-if="contentRendered" v-bind="wrapPart" :ref="wrapPart.ref">
        <span v-bind="liveRegion">{{ announceText }}</span>
        <div v-bind="contentPart" :ref="contentPart.ref" class="cb-content">
          <div v-bind="vpPart" :ref="vpPart.ref" class="cb-viewport">
            <div v-if="emptyRendered" v-bind="emptyPart" :ref="emptyPart.ref" class="cb-empty">
              No items found.
            </div>

            <div v-bind="drinksGroupPart" :ref="drinksGroupPart.ref" class="cb-group-drinks">
              <div v-bind="drinksLabelPart" :ref="drinksLabelPart.ref" class="cb-label-drinks">
                Drinks
              </div>
              <div v-if="cafeRendered" v-bind="cafePart" :ref="cafePart.ref" class="item-cafe">
                <span>Café</span>
                <span v-if="cafeIndRendered" v-bind="cafeIndPart" class="cb-ind">✓</span>
              </div>
              <div v-if="chaiRendered" v-bind="chaiPart" :ref="chaiPart.ref" class="item-chai">
                <span>Chai</span>
                <span v-if="chaiIndRendered" v-bind="chaiIndPart" class="cb-ind">✓</span>
              </div>
            </div>

            <div v-bind="sepPart" :ref="sepPart.ref" class="cb-sep" />

            <div v-bind="orchardGroupPart" :ref="orchardGroupPart.ref" class="cb-group-orchard">
              <div v-bind="orchardLabelPart" :ref="orchardLabelPart.ref" class="cb-label-orchard">
                Orchard
              </div>
              <div v-if="appleRendered" v-bind="applePart" :ref="applePart.ref" class="item-apple">
                <span>Apple</span>
                <span v-if="appleIndRendered" v-bind="appleIndPart" class="cb-ind">✓</span>
              </div>
              <div v-if="apricotRendered" v-bind="apricotPart" :ref="apricotPart.ref" class="item-apricot">
                <span>Apricot</span>
                <span v-if="apricotIndRendered" v-bind="apricotIndPart" class="cb-ind">✓</span>
              </div>
              <div v-if="bananaRendered" v-bind="bananaPart" :ref="bananaPart.ref" class="item-banana">
                <span>Banana</span>
                <span v-if="bananaIndRendered" v-bind="bananaIndPart" class="cb-ind">✓</span>
              </div>
            </div>
          </div>

          <span v-if="isPopper" v-bind="arrowWrap" :ref="arrowWrap.ref">
            <svg v-bind="arrowSvg" :ref="arrowSvg.ref" class="cb-arrow">
              <path :d="arrowPath" />
            </svg>
          </span>
        </div>
      </div>
    </Teleport>
  </form>

  <button type="button" class="outside" :style="{ marginLeft: '360px' }">
    Outside
  </button>

  <output data-value>{{ Array.isArray(committed) ? (committed.join(',') || 'empty') : (committed ?? 'none') }}</output>
  <output data-search>{{ queryText || 'idle' }}</output>
</template>
