<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { NavigationMenuOrientation } from '../../composables/useNavigationMenu';
import { ref } from 'vue';
import NavigationMenuContent from '../../components/NavigationMenuContent.vue';
import NavigationMenuIndicator from '../../components/NavigationMenuIndicator.vue';
import NavigationMenuItem from '../../components/NavigationMenuItem.vue';
import NavigationMenuLink from '../../components/NavigationMenuLink.vue';
import NavigationMenuList from '../../components/NavigationMenuList.vue';
import NavigationMenuRoot from '../../components/NavigationMenuRoot.vue';
import NavigationMenuTrigger from '../../components/NavigationMenuTrigger.vue';
import NavigationMenuViewport from '../../components/NavigationMenuViewport.vue';

const {
  defaultValue = '',
  orientation = 'horizontal',
  dir = 'ltr',
  delayDuration = 40,
  withViewport = true,
  unmountOnHide = true,
  keepOpen = false,
} = defineProps<{
  defaultValue?: string;
  orientation?: NavigationMenuOrientation;
  dir?: Direction;
  delayDuration?: number;
  withViewport?: boolean;
  unmountOnHide?: boolean;
  keepOpen?: boolean;
}>();

const active = ref(defaultValue);
const selected = ref('none');

function onLinkSelect(name: string, event: CustomEvent<{ originalEvent: Event }>) {
  selected.value = name;
  event.detail.originalEvent.preventDefault();
  if (keepOpen)
    event.preventDefault();
}
</script>

<template>
  <button type="button" class="before">
    Before
  </button>

  <NavigationMenuRoot
    v-slot="{ props: rootProps }"
    v-model="active"
    as="template"
    :default-value="defaultValue"
    :orientation="orientation"
    :dir="dir"
    :delay-duration="delayDuration"
    :unmount-on-hide="unmountOnHide"
  >
    <nav v-bind="rootProps" :ref="rootProps.ref" class="nav-root custom-nav">
      <NavigationMenuList v-slot="{ props: listProps }" as="template">
        <ul v-bind="listProps" :ref="listProps.ref" class="nav-list custom-list">
          <NavigationMenuItem v-slot="{ props: itemProps }" as="template" value="products">
            <li v-bind="itemProps" :ref="itemProps.ref" class="custom-item">
              <NavigationMenuTrigger v-slot="{ props }" as="template">
                <button v-bind="props" :ref="props.ref" class="trig-products custom-trig">
                  Products
                </button>
              </NavigationMenuTrigger>
              <NavigationMenuContent v-slot="{ props }" as="template">
                <div v-bind="props" :ref="props.ref" class="panel-products custom-panel">
                  <NavigationMenuLink v-slot="{ props: lProps }" as="template" @select="e => onLinkSelect('analytics', e)">
                    <a v-bind="lProps" :ref="lProps.ref" href="#analytics" class="link-analytics custom-link">
                      Analytics
                    </a>
                  </NavigationMenuLink>
                  <NavigationMenuLink href="#reports" class="link-reports" @select="e => onLinkSelect('reports', e)">
                    Reports
                  </NavigationMenuLink>
                  <input type="text" aria-label="Filter products" class="panel-input">
                </div>
              </NavigationMenuContent>
            </li>
          </NavigationMenuItem>

          <NavigationMenuItem value="resources">
            <NavigationMenuTrigger class="trig-resources">
              Resources
            </NavigationMenuTrigger>
            <NavigationMenuContent class="panel-resources">
              <NavigationMenuLink href="#guides" class="link-guides" @select="e => onLinkSelect('guides', e)">
                Guides
              </NavigationMenuLink>
              <NavigationMenuLink href="#api" class="link-api" @select="e => onLinkSelect('api', e)">
                API
              </NavigationMenuLink>
            </NavigationMenuContent>
          </NavigationMenuItem>

          <NavigationMenuItem value="pricing">
            <NavigationMenuLink href="#pricing" active class="link-pricing" @select="e => onLinkSelect('pricing', e)">
              Pricing
            </NavigationMenuLink>
          </NavigationMenuItem>

          <NavigationMenuIndicator v-slot="{ props: indProps }" as="template">
            <div v-bind="indProps" :ref="indProps.ref" class="nav-indicator custom-ind" />
          </NavigationMenuIndicator>
        </ul>
      </NavigationMenuList>

      <NavigationMenuViewport v-if="withViewport" v-slot="{ props: vpProps }" as="template">
        <div v-bind="vpProps" :ref="vpProps.ref" class="nav-viewport custom-vp" />
      </NavigationMenuViewport>
    </nav>
  </NavigationMenuRoot>

  <button type="button" class="after" :style="{ marginLeft: '420px' }">
    After
  </button>

  <output data-active>{{ active || 'none' }}</output>
  <output data-selected>{{ selected }}</output>
</template>
