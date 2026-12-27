<script setup lang="ts">
import { ref } from 'vue';
import NavigationMenuContent from '../../components/NavigationMenuContent.vue';
import NavigationMenuItem from '../../components/NavigationMenuItem.vue';
import NavigationMenuLink from '../../components/NavigationMenuLink.vue';
import NavigationMenuList from '../../components/NavigationMenuList.vue';
import NavigationMenuRoot from '../../components/NavigationMenuRoot.vue';
import NavigationMenuTrigger from '../../components/NavigationMenuTrigger.vue';
import NavigationMenuViewport from '../../components/NavigationMenuViewport.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const flipped = ref(false);
</script>

<template>
  <button data-flip type="button" @click="flipped = !flipped">
    Flip
  </button>
  <NavigationMenuRoot aria-label="Site navigation">
    <NavigationMenuList>
      <NavigationMenuItem v-for="i in n" :key="i" :value="`nav-${i}`">
        <NavigationMenuTrigger>
          {{ flipped ? 'Section' : 'Item' }} {{ i }}
        </NavigationMenuTrigger>
        <NavigationMenuContent>
          <NavigationMenuLink href="#page">
            Page {{ i }}
          </NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>
    </NavigationMenuList>
    <NavigationMenuViewport />
  </NavigationMenuRoot>
</template>
