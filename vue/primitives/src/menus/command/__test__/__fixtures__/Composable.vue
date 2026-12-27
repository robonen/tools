<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { CommandSelectDetail } from '../../composables/useCommand';
import { ref } from 'vue';
import { useCommand } from '../../composables/useCommand';
import { useCommandGroup, useCommandGroupLabel } from '../../composables/useCommandGroup';
import { useCommandInput } from '../../composables/useCommandInput';
import { useCommandItem, useCommandItemIndicator } from '../../composables/useCommandItem';
import { useCommandList } from '../../composables/useCommandList';
import {
  useCommandCancel,
  useCommandEmpty,
  useCommandLoading,
  useCommandSeparator,
} from '../../composables/useCommandStates';

const props = withDefaults(defineProps<{
  defaultValue?: string | string[];
  defaultSearchTerm?: string;
  multiple?: boolean;
  loop?: boolean;
  disabled?: boolean;
  shouldFilter?: boolean;
  dir?: Direction;
  name?: string;
  required?: boolean;
  loading?: boolean;
  vetoSelect?: boolean;
}>(), {
  multiple: false,
  loop: false,
  disabled: false,
  shouldFilter: true,
  dir: 'ltr',
  required: false,
  loading: false,
  vetoSelect: false,
});

const selected = ref<string | string[] | undefined>(props.defaultValue);
const query = ref<string>(props.defaultSearchTerm ?? '');
const lastRan = ref('none');

function handleSelect(event: CustomEvent<CommandSelectDetail<string>>) {
  if (props.vetoSelect) {
    event.preventDefault();
    return;
  }
  lastRan.value = event.detail.value;
}

const cmd = useCommand<string>({
  modelValue: () => selected.value,
  defaultValue: props.defaultValue,
  multiple: () => props.multiple,
  searchTerm: () => query.value,
  defaultSearchTerm: () => props.defaultSearchTerm,
  loop: () => props.loop,
  disabled: () => props.disabled,
  shouldFilter: () => props.shouldFilter,
  dir: () => props.dir,
  name: () => props.name,
  required: () => props.required,
  label: 'Commands',
  onChange: (val) => {
    selected.value = val;
  },
  onSearchChange: (term) => {
    query.value = term;
  },
});

const input = useCommandInput({ command: cmd });
const cancel = useCommandCancel({ command: cmd });
const list = useCommandList({ command: cmd });
const loadingState = useCommandLoading({
  command: cmd,
  active: () => props.loading,
  label: 'Fetching commands',
  progress: 45,
});
const empty = useCommandEmpty({ command: cmd });
const sep = useCommandSeparator({ command: cmd });

const navGroup = useCommandGroup({ command: cmd, value: 'nav' });
const navLabel = useCommandGroupLabel({ group: navGroup });

const dashboardItem = useCommandItem({
  command: cmd,
  group: navGroup,
  value: 'dashboard',
  textValue: 'Go to Dashboard',
  keywords: ['home', 'overview'],
  onSelect: handleSelect,
});
const dashboardInd = useCommandItemIndicator({ item: dashboardItem });

const settingsItem = useCommandItem({
  command: cmd,
  group: navGroup,
  value: 'settings',
  textValue: 'Open Settings',
  keywords: ['preferences', 'config'],
  onSelect: handleSelect,
});
const settingsInd = useCommandItemIndicator({ item: settingsItem });

const actGroup = useCommandGroup({ command: cmd, value: 'actions' });
const actLabel = useCommandGroupLabel({ group: actGroup });

const newFileItem = useCommandItem({
  command: cmd,
  group: actGroup,
  value: 'new-file',
  textValue: 'Create New File',
  keywords: ['add', 'touch'],
  onSelect: handleSelect,
});
const newFileInd = useCommandItemIndicator({ item: newFileItem });

const archiveItem = useCommandItem({
  command: cmd,
  group: actGroup,
  value: 'archive',
  textValue: 'Archive Workspace',
  keywords: ['delete'],
  disabled: true,
  onSelect: handleSelect,
});
const archiveInd = useCommandItemIndicator({ item: archiveItem });

const { root: rootPart, liveRegion: livePart } = cmd.parts;
const { announceText, hiddenInputs, value: committedValue, searchTerm: currentSearch } = cmd;
const { input: inputPart } = input.parts;
const { cancel: cancelPart } = cancel.parts;
const { list: listPart } = list.parts;
const { loading: loadingPart } = loadingState.parts;
const { empty: emptyPart } = empty.parts;
const { rendered: emptyRendered } = empty;
const { separator: sepPart } = sep.parts;
const { rendered: sepRendered } = sep;

const { group: navGroupPart } = navGroup.parts;
const { label: navLabelPart } = navLabel.parts;
const { item: dashboardPart } = dashboardItem.parts;
const { indicator: dashboardIndPart } = dashboardInd.parts;
const { rendered: dashboardIndRendered } = dashboardInd;
const { item: settingsPart } = settingsItem.parts;
const { indicator: settingsIndPart } = settingsInd.parts;
const { rendered: settingsIndRendered } = settingsInd;

const { group: actGroupPart } = actGroup.parts;
const { label: actLabelPart } = actLabel.parts;
const { item: newFilePart } = newFileItem.parts;
const { indicator: newFileIndPart } = newFileInd.parts;
const { rendered: newFileIndRendered } = newFileInd;
const { item: archivePart } = archiveItem.parts;
const { indicator: archiveIndPart } = archiveInd.parts;
const { rendered: archiveIndRendered } = archiveInd;
</script>

<template>
  <form aria-label="Launcher" class="cmd-form">
    <div v-bind="rootPart" :ref="rootPart.ref" class="cmd-root">
      <span v-bind="livePart">{{ announceText }}</span>

      <div class="cmd-header">
        <input v-bind="inputPart" :ref="inputPart.ref" placeholder="Type a command…" class="cmd-input">
        <button v-bind="cancelPart" :ref="cancelPart.ref" class="cmd-cancel">
          Clear
        </button>
      </div>

      <div v-bind="listPart" :ref="listPart.ref" class="cmd-list">
        <div v-if="props.loading" v-bind="loadingPart" class="cmd-loading">
          Loading…
        </div>
        <div v-if="emptyRendered" v-bind="emptyPart" class="cmd-empty">
          No matching commands.
        </div>

        <div v-bind="navGroupPart" class="group-nav">
          <div v-bind="navLabelPart" class="group-nav-label">
            Navigation
          </div>
          <div v-bind="dashboardPart" :ref="dashboardPart.ref" class="item-dashboard">
            Go to Dashboard
            <span v-if="dashboardIndRendered" v-bind="dashboardIndPart" class="cmd-ind">✓</span>
          </div>
          <div v-bind="settingsPart" :ref="settingsPart.ref" class="item-settings">
            Open Settings
            <span v-if="settingsIndRendered" v-bind="settingsIndPart" class="cmd-ind">✓</span>
          </div>
        </div>

        <div v-if="sepRendered" v-bind="sepPart" class="cmd-sep" />

        <div v-bind="actGroupPart" class="group-actions">
          <div v-bind="actLabelPart" class="group-actions-label">
            Actions
          </div>
          <div v-bind="newFilePart" :ref="newFilePart.ref" class="item-new-file">
            Create New File
            <span v-if="newFileIndRendered" v-bind="newFileIndPart" class="cmd-ind">✓</span>
          </div>
          <div v-bind="archivePart" :ref="archivePart.ref" class="item-archive">
            Archive Workspace
            <span v-if="archiveIndRendered" v-bind="archiveIndPart" class="cmd-ind">✓</span>
          </div>
        </div>
      </div>

      <input v-for="(inp, idx) in hiddenInputs" :key="idx" v-bind="inp">
    </div>
  </form>

  <output data-value>{{ Array.isArray(committedValue) ? (committedValue.join(',') || 'empty') : (committedValue ?? 'none') }}</output>
  <output data-search>{{ currentSearch }}</output>
  <output data-ran>{{ lastRan }}</output>
</template>
