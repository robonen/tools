<script setup lang="ts">
import { ref } from 'vue';
import {
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionRoot,
  AccordionTrigger,
  CalendarCell,
  CalendarCellTrigger,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHead,
  CalendarGridRow,
  CalendarHeadCell,
  CalendarHeader,
  CalendarHeading,
  CalendarNext,
  CalendarPrev,
  CalendarRoot,
  CarouselNext,
  CarouselPrev,
  CarouselRoot,
  CarouselViewport,
  CarouselVirtualizer,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
  PopoverClose,
  PopoverContent,
  PopoverPortal,
  PopoverRoot,
  PopoverTrigger,
  RadioGroupItem,
  RadioGroupRoot,
  TabsContent,
  TabsList,
  TabsRoot,
  TabsTrigger,
  TreeItem,
  TreeRoot,
} from '../index';

defineProps<{
  widget: 'tabs' | 'radio' | 'accordion' | 'calendar' | 'tree' | 'dialog' | 'popover' | 'carousel';
}>();

const virtualSlides = Array.from({ length: 1000 }, (_, i) => ({
  id: `slide-${i}`,
  label: `Slide ${i + 1}`,
}));

const calendarVal = ref<Date | Date[] | undefined>(new Date(2026, 5, 15));
const calendarPlaceholder = ref<Date>(new Date(2026, 5, 1));

interface NodeItem {
  id: string;
  label: string;
  disabled?: boolean;
  children?: NodeItem[];
}

const treeItems: NodeItem[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      { id: 'src/a', label: 'a.ts' },
      { id: 'src/b', label: 'b.ts' },
      { id: 'src/locked', label: 'locked.ts', disabled: true },
    ],
  },
  {
    id: 'docs',
    label: 'docs',
    children: [{ id: 'docs/readme', label: 'readme.md' }],
  },
  { id: 'pkg', label: 'package.json' },
];
</script>

<template>
  <TabsRoot v-if="widget === 'tabs'" default-value="a">
    <TabsList>
      <TabsTrigger value="a">Tab A</TabsTrigger>
      <TabsTrigger value="b">Tab B</TabsTrigger>
      <TabsTrigger value="c" disabled>Tab C</TabsTrigger>
      <TabsTrigger value="d">Tab D</TabsTrigger>
    </TabsList>
    <TabsContent value="a">Panel A</TabsContent>
    <TabsContent value="b">Panel B</TabsContent>
    <TabsContent value="c">Panel C</TabsContent>
    <TabsContent value="d">Panel D</TabsContent>
  </TabsRoot>

  <RadioGroupRoot v-else-if="widget === 'radio'" default-value="r1" aria-label="Plan">
    <RadioGroupItem value="r1">Starter</RadioGroupItem>
    <RadioGroupItem value="r2">Pro</RadioGroupItem>
    <RadioGroupItem value="r3" disabled>Enterprise</RadioGroupItem>
    <RadioGroupItem value="r4">Team</RadioGroupItem>
  </RadioGroupRoot>

  <AccordionRoot v-else-if="widget === 'accordion'" type="single" collapsible default-value="s1">
    <AccordionItem value="s1">
      <AccordionHeader><AccordionTrigger>One</AccordionTrigger></AccordionHeader>
      <AccordionContent>Body One</AccordionContent>
    </AccordionItem>
    <AccordionItem value="s2">
      <AccordionHeader><AccordionTrigger>Two</AccordionTrigger></AccordionHeader>
      <AccordionContent>Body Two</AccordionContent>
    </AccordionItem>
    <AccordionItem value="s3" disabled>
      <AccordionHeader><AccordionTrigger>Three</AccordionTrigger></AccordionHeader>
      <AccordionContent>Body Three</AccordionContent>
    </AccordionItem>
  </AccordionRoot>

  <CalendarRoot
    v-else-if="widget === 'calendar'"
    v-slot="{ grid, weekDays }"
    v-model="calendarVal"
    v-model:placeholder="calendarPlaceholder"
  >
    <CalendarHeader>
      <CalendarPrev aria-label="Previous month">Prev</CalendarPrev>
      <CalendarHeading />
      <CalendarNext aria-label="Next month">Next</CalendarNext>
    </CalendarHeader>
    <CalendarGrid v-for="month in grid" :key="month.value.toISOString()" :month="month.value">
      <CalendarGridHead>
        <CalendarGridRow>
          <CalendarHeadCell v-for="(wd, i) in weekDays" :key="wd + i">{{ wd }}</CalendarHeadCell>
        </CalendarGridRow>
      </CalendarGridHead>
      <CalendarGridBody>
        <CalendarGridRow v-for="(week, w) in month.weeks" :key="w">
          <CalendarCell v-for="day in week" :key="day.toISOString()" :date="day">
            <CalendarCellTrigger v-slot="{ dayValue }" :day="day" :month="month.value">
              {{ dayValue }}
            </CalendarCellTrigger>
          </CalendarCell>
        </CalendarGridRow>
      </CalendarGridBody>
    </CalendarGrid>
  </CalendarRoot>

  <TreeRoot
    v-else-if="widget === 'tree'"
    v-slot="{ flatItems }"
    :items="treeItems"
    :get-key="item => item.id"
    :get-children="item => item.children"
    :get-disabled="item => item.disabled === true"
    :default-expanded="['src']"
    aria-label="Files"
  >
    <TreeItem v-for="fi in flatItems" :key="fi.key" :item="fi">
      {{ fi.value.label }}
    </TreeItem>
  </TreeRoot>

  <DialogRoot v-else-if="widget === 'dialog'">
    <DialogTrigger>Open dialog</DialogTrigger>
    <DialogPortal>
      <DialogOverlay />
      <DialogContent>
        <DialogTitle>Confirm</DialogTitle>
        <DialogDescription>Check formal dialog invariants.</DialogDescription>
        <DialogClose>Close</DialogClose>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>

  <PopoverRoot v-else-if="widget === 'popover'">
    <PopoverTrigger>Toggle popover</PopoverTrigger>
    <PopoverPortal>
      <PopoverContent aria-label="Inspector settings">
        <div>Popover body</div>
        <PopoverClose>Done</PopoverClose>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>

  <CarouselRoot v-else-if="widget === 'carousel'" aria-label="Virtualized gallery">
    <CarouselPrev aria-label="Previous slide">Prev</CarouselPrev>
    <CarouselNext aria-label="Next slide">Next</CarouselNext>
    <CarouselViewport style="width: 320px; height: 120px">
      <CarouselVirtualizer
        v-slot="{ item }"
        :items="virtualSlides"
        :estimate-size="160"
        :gap="8"
        :overscan="2"
        :get-item-key="it => it.id"
      >
        <div style="width: 160px; height: 100px">{{ item.label }}</div>
      </CarouselVirtualizer>
    </CarouselViewport>
  </CarouselRoot>
</template>
