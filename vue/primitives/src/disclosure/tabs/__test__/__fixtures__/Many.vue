<script setup lang="ts">
import { ref } from 'vue';
import TabsContent from '../../components/TabsContent.vue';
import TabsList from '../../components/TabsList.vue';
import TabsRoot from '../../components/TabsRoot.vue';
import TabsTrigger from '../../components/TabsTrigger.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const second = ref(false);
</script>

<template>
  <button data-flip type="button" @click="second = !second">
    Flip
  </button>
  <TabsRoot v-for="i in n" :key="i" :model-value="second ? 'b' : 'a'">
    <TabsList :aria-label="`Tabs ${i}`">
      <TabsTrigger value="a">
        A
      </TabsTrigger>
      <TabsTrigger value="b">
        B
      </TabsTrigger>
    </TabsList>
    <TabsContent value="a">
      Panel A
    </TabsContent>
    <TabsContent value="b">
      Panel B
    </TabsContent>
  </TabsRoot>
</template>
