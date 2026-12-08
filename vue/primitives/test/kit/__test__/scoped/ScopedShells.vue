<script setup lang="ts">
import CollapsibleContent from '../../../../src/disclosure/collapsible/components/CollapsibleContent.vue';
import CollapsibleRoot from '../../../../src/disclosure/collapsible/components/CollapsibleRoot.vue';
import CollapsibleTrigger from '../../../../src/disclosure/collapsible/components/CollapsibleTrigger.vue';
import CheckboxGroupRoot from '../../../../src/forms/checkbox/components/CheckboxGroupRoot.vue';
import CheckboxIndicator from '../../../../src/forms/checkbox/components/CheckboxIndicator.vue';
import CheckboxRoot from '../../../../src/forms/checkbox/components/CheckboxRoot.vue';
import DialogClose from '../../../../src/overlays/dialog/components/DialogClose.vue';
import DialogContent from '../../../../src/overlays/dialog/components/DialogContent.vue';
import DialogDescription from '../../../../src/overlays/dialog/components/DialogDescription.vue';
import DialogOverlay from '../../../../src/overlays/dialog/components/DialogOverlay.vue';
import DialogPortal from '../../../../src/overlays/dialog/components/DialogPortal.vue';
import DialogRoot from '../../../../src/overlays/dialog/components/DialogRoot.vue';
import DialogTitle from '../../../../src/overlays/dialog/components/DialogTitle.vue';
import DialogTrigger from '../../../../src/overlays/dialog/components/DialogTrigger.vue';
import ListboxContent from '../../../../src/selection/listbox/components/ListboxContent.vue';
import ListboxFilter from '../../../../src/selection/listbox/components/ListboxFilter.vue';
import ListboxGroup from '../../../../src/selection/listbox/components/ListboxGroup.vue';
import ListboxGroupLabel from '../../../../src/selection/listbox/components/ListboxGroupLabel.vue';
import ListboxItem from '../../../../src/selection/listbox/components/ListboxItem.vue';
import ListboxItemIndicator from '../../../../src/selection/listbox/components/ListboxItemIndicator.vue';
import ListboxRoot from '../../../../src/selection/listbox/components/ListboxRoot.vue';
import SwitchRoot from '../../../../src/forms/switch/components/SwitchRoot.vue';
import SwitchThumb from '../../../../src/forms/switch/components/SwitchThumb.vue';
import TabsContent from '../../../../src/disclosure/tabs/components/TabsContent.vue';
import TabsIndicator from '../../../../src/disclosure/tabs/components/TabsIndicator.vue';
import TabsList from '../../../../src/disclosure/tabs/components/TabsList.vue';
import TabsRoot from '../../../../src/disclosure/tabs/components/TabsRoot.vue';
import TabsTrigger from '../../../../src/disclosure/tabs/components/TabsTrigger.vue';
</script>

<template>
  <form aria-label="Scoped">
    <SwitchRoot class="scoped" name="a" aria-label="With input">
      <SwitchThumb class="scoped" />
    </SwitchRoot>
    <SwitchRoot class="scoped" aria-label="Without input" />
    <CheckboxGroupRoot class="scoped" name="b" :default-value="['b']" aria-label="Group">
      <CheckboxRoot class="scoped" value="b" aria-label="Checkbox">
        <CheckboxIndicator class="scoped" />
      </CheckboxRoot>
    </CheckboxGroupRoot>
    <CollapsibleRoot class="scoped" default-open>
      <CollapsibleTrigger class="scoped">
        More
      </CollapsibleTrigger>
      <CollapsibleContent class="scoped">
        Text
      </CollapsibleContent>
    </CollapsibleRoot>
    <TabsRoot class="scoped" default-value="a">
      <TabsList class="scoped" aria-label="Tabs">
        <TabsTrigger class="scoped" value="a">
          A
        </TabsTrigger>
        <TabsIndicator class="scoped" />
      </TabsList>
      <TabsContent class="scoped" value="a">
        Panel
      </TabsContent>
    </TabsRoot>
    <DialogRoot default-open :modal="false">
      <DialogTrigger class="scoped">
        Open
      </DialogTrigger>
      <DialogPortal disabled>
        <DialogOverlay class="scoped" />
        <DialogContent class="scoped">
          <DialogTitle class="scoped">
            Title
          </DialogTitle>
          <DialogDescription class="scoped">
            Text
          </DialogDescription>
          <DialogClose class="scoped">
            Close
          </DialogClose>
        </DialogContent>
      </DialogPortal>
    </DialogRoot>
    <ListboxRoot class="scoped" default-value="a">
      <ListboxFilter class="scoped" aria-label="Search" />
      <ListboxContent class="scoped" aria-label="List">
        <ListboxGroup class="scoped">
          <ListboxGroupLabel class="scoped">
            Group
          </ListboxGroupLabel>
          <ListboxItem class="scoped" value="a">
            A
            <ListboxItemIndicator class="scoped">
              ✓
            </ListboxItemIndicator>
          </ListboxItem>
        </ListboxGroup>
      </ListboxContent>
    </ListboxRoot>
  </form>
</template>

<style scoped>
.scoped { outline: 3px solid red; }
</style>
