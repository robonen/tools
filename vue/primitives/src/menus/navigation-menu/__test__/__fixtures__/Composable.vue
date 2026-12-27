<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { NavigationMenuOrientation } from '../../composables/useNavigationMenu';
import { ref } from 'vue';
import { useNavigationMenu } from '../../composables/useNavigationMenu';
import { useNavigationMenuContent } from '../../composables/useNavigationMenuContent';
import { useNavigationMenuIndicator } from '../../composables/useNavigationMenuIndicator';
import { useNavigationMenuItem } from '../../composables/useNavigationMenuItem';
import { useNavigationMenuLink } from '../../composables/useNavigationMenuLink';
import { useNavigationMenuTrigger } from '../../composables/useNavigationMenuTrigger';
import { useNavigationMenuViewport } from '../../composables/useNavigationMenuViewport';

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

const selected = ref('none');

function onLinkSelect(name: string, event: CustomEvent<{ originalEvent: Event }>) {
  selected.value = name;
  event.detail.originalEvent.preventDefault();
  if (keepOpen)
    event.preventDefault();
}

const nav = useNavigationMenu({
  defaultValue,
  orientation: () => orientation,
  dir: () => dir,
  delayDuration: () => delayDuration,
  unmountOnHide: () => unmountOnHide,
});
const { value: activeValue, parts: { root, listWrapper, list } } = nav;

// ── Products item ───────────────────────────────────────────────────────────
const productsItem = useNavigationMenuItem({ menu: nav, value: 'products' });
const { parts: { item: productsLi } } = productsItem;
const { parts: { trigger: productsTrigger } } = useNavigationMenuTrigger({ item: productsItem });
const productsContent = useNavigationMenuContent({ item: productsItem });
const { rendered: productsRendered, viewport: productsVp, parts: { content: productsPanel } } = productsContent;
const { parts: { link: analyticsLink } } = useNavigationMenuLink({
  menu: nav,
  content: productsContent,
  onSelect: e => onLinkSelect('analytics', e),
});
const { parts: { link: reportsLink } } = useNavigationMenuLink({
  menu: nav,
  content: productsContent,
  onSelect: e => onLinkSelect('reports', e),
});

// ── Resources item ──────────────────────────────────────────────────────────
const resourcesItem = useNavigationMenuItem({ menu: nav, value: 'resources' });
const { parts: { item: resourcesLi } } = resourcesItem;
const { parts: { trigger: resourcesTrigger } } = useNavigationMenuTrigger({ item: resourcesItem });
const resourcesContent = useNavigationMenuContent({ item: resourcesItem });
const { rendered: resourcesRendered, viewport: resourcesVp, parts: { content: resourcesPanel } } = resourcesContent;
const { parts: { link: guidesLink } } = useNavigationMenuLink({
  menu: nav,
  content: resourcesContent,
  onSelect: e => onLinkSelect('guides', e),
});
const { parts: { link: apiLink } } = useNavigationMenuLink({
  menu: nav,
  content: resourcesContent,
  onSelect: e => onLinkSelect('api', e),
});

// ── Top-level Pricing link ──────────────────────────────────────────────────
const pricingItem = useNavigationMenuItem({ menu: nav, value: 'pricing' });
const { parts: { item: pricingLi } } = pricingItem;
const { parts: { link: pricingLink } } = useNavigationMenuLink({
  menu: nav,
  active: true,
  onSelect: e => onLinkSelect('pricing', e),
});

// ── Indicator & Viewport ────────────────────────────────────────────────────
const indicatorApi = useNavigationMenuIndicator({ menu: nav });
const { rendered: indicatorRendered, track: indicatorTrack, parts: { indicator } } = indicatorApi;

const viewportApi = useNavigationMenuViewport({ menu: nav });
const { rendered: viewportRendered, parts: { viewport } } = viewportApi;
</script>

<template>
  <button type="button" class="before">
    Before
  </button>

  <nav v-bind="root" :ref="root.ref" class="nav-root">
    <div v-bind="listWrapper" :ref="listWrapper.ref">
      <ul v-bind="list" :ref="list.ref" class="nav-list">
        <li v-bind="productsLi" :ref="productsLi.ref">
          <button v-bind="productsTrigger" :ref="productsTrigger.ref" class="trig-products">
            Products
          </button>
          <Teleport v-if="productsRendered" :to="productsVp ?? 'body'" :disabled="!productsVp">
            <div v-bind="productsPanel" :ref="productsPanel.ref" class="panel-products">
              <a v-bind="analyticsLink" :ref="analyticsLink.ref" href="#analytics" class="link-analytics">
                Analytics
              </a>
              <a v-bind="reportsLink" :ref="reportsLink.ref" href="#reports" class="link-reports">
                Reports
              </a>
              <input type="text" aria-label="Filter products" class="panel-input">
            </div>
          </Teleport>
        </li>

        <li v-bind="resourcesLi" :ref="resourcesLi.ref">
          <button v-bind="resourcesTrigger" :ref="resourcesTrigger.ref" class="trig-resources">
            Resources
          </button>
          <Teleport v-if="resourcesRendered" :to="resourcesVp ?? 'body'" :disabled="!resourcesVp">
            <div v-bind="resourcesPanel" :ref="resourcesPanel.ref" class="panel-resources">
              <a v-bind="guidesLink" :ref="guidesLink.ref" href="#guides" class="link-guides">
                Guides
              </a>
              <a v-bind="apiLink" :ref="apiLink.ref" href="#api" class="link-api">
                API
              </a>
            </div>
          </Teleport>
        </li>

        <li v-bind="pricingLi" :ref="pricingLi.ref">
          <a v-bind="pricingLink" :ref="pricingLink.ref" href="#pricing" class="link-pricing">
            Pricing
          </a>
        </li>

        <Teleport v-if="indicatorTrack && indicatorRendered" :to="indicatorTrack">
          <div v-bind="indicator" :ref="indicator.ref" class="nav-indicator" />
        </Teleport>
      </ul>
    </div>

    <div v-if="withViewport && viewportRendered" v-bind="viewport" :ref="viewport.ref" class="nav-viewport" />
  </nav>

  <button type="button" class="after" :style="{ marginLeft: '420px' }">
    After
  </button>

  <output data-active>{{ activeValue || 'none' }}</output>
  <output data-selected>{{ selected }}</output>
</template>
