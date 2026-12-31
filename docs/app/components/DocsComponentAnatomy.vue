<script setup lang="ts">
import type { ComponentMeta } from '../../modules/extractor/types';

const props = defineProps<{
  component: ComponentMeta;
  packageName: string;
}>();

type AnatomyMode = 'components' | 'vapor' | 'composable';
const mode = ref<AnatomyMode>('components');

// Reset mode if navigating to a component that lacks the selected mode.
watch(() => props.component.slug, () => {
  if (mode.value === 'vapor' && !props.component.vapor)
    mode.value = 'components';
  if (mode.value === 'composable' && !props.component.composables?.length)
    mode.value = 'components';
});

const subPath = computed(() => props.component.entryPoint.replace(/^\.\/?/, ''));

const importPath = computed(() => {
  const sub = subPath.value;
  if (mode.value === 'vapor')
    return sub ? `${props.packageName}/vapor/${sub}` : `${props.packageName}/vapor`;
  return sub ? `${props.packageName}/${sub}` : props.packageName;
});

const partNames = computed(() => props.component.parts.map(p => p.name));
const primaryComposable = computed(() =>
  props.component.composables?.find(c => c.parts.length > 0) ?? props.component.composables?.[0] ?? null);

/** Import statement + a composition skeleton (SFC parts or headless composable). */
const anatomyCode = computed(() => {
  if (mode.value === 'composable' && primaryComposable.value) {
    const fn = primaryComposable.value;
    if (fn.examples.length > 0)
      return fn.examples[0]!;

    const baseImport = subPath.value ? `${props.packageName}/${subPath.value}` : props.packageName;
    if (fn.parts.length === 0)
      return `import { ${fn.name} } from '${baseImport}';\n\nconst state = ${fn.name}();`;

    const [firstPart, ...otherParts] = fn.parts;
    const bindAttr = (name: string, hasRef: boolean) =>
      hasRef ? `v-bind="parts.${name}" :ref="parts.${name}.ref"` : `v-bind="parts.${name}"`;

    const rootTag = firstPart!.name === 'trigger' || firstPart!.name === 'button' ? 'button' : 'div';
    const children = otherParts
      .filter(p => p.name !== 'input')
      .map(p => `    <div ${bindAttr(p.name, p.hasRef)} />`)
      .join('\n');

    const body = children
      ? `  <${rootTag} ${bindAttr(firstPart!.name, firstPart!.hasRef)}>\n${children}\n  </${rootTag}>`
      : `  <${rootTag} ${bindAttr(firstPart!.name, firstPart!.hasRef)} />`;

    return [
      `<script setup lang="ts">`,
      `import { ${fn.name} } from '${baseImport}';`,
      ``,
      `const { parts } = ${fn.name}();`,
      `</${'script'}>`,
      ``,
      `<template>`,
      body,
      `</template>`,
    ].join('\n');
  }

  const names = partNames.value;
  if (names.length === 0) return '';

  const imports = `import {\n${names.map(n => `  ${n},`).join('\n')}\n} from '${importPath.value}';`;

  const root = (props.component.parts.find(p => p.role === 'Root') ?? props.component.parts[0]!).name;
  const rest = names.filter(n => n !== root);
  const tree = rest.length === 0
    ? `<${root} />`
    : `<${root}>\n${rest.map(n => `  <${n} />`).join('\n')}\n</${root}>`;

  return `${imports}\n\n${tree}`;
});

const hasModeSwitch = computed(() => Boolean(props.component.vapor || props.component.composables?.length));

const roleColor: Record<string, string> = {
  Root: 'bg-bg-inset text-fg border border-border-strong',
};
</script>

<template>
  <div class="space-y-12">
    <!-- Anatomy snippet -->
    <section id="anatomy" class="scroll-mt-20">
      <div class="flex items-center justify-between gap-3 mb-2 flex-wrap">
        <h2 class="comment-label">
          anatomy
        </h2>

        <div v-if="hasModeSwitch" role="tablist" aria-label="Usage layer" class="inline-flex items-center p-0.5 rounded-lg bg-bg-inset border border-border text-xs font-mono">
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'components'"
            :class="[
              'px-2.5 py-1 rounded-md transition-colors cursor-pointer',
              mode === 'components' ? 'bg-bg-elevated text-fg font-medium shadow-2xs' : 'text-fg-muted hover:text-fg',
            ]"
            @click="mode = 'components'"
          >
            SFC
          </button>
          <button
            v-if="component.vapor"
            type="button"
            role="tab"
            :aria-selected="mode === 'vapor'"
            :class="[
              'px-2.5 py-1 rounded-md transition-colors cursor-pointer',
              mode === 'vapor' ? 'bg-bg-elevated text-fg font-medium shadow-2xs' : 'text-fg-muted hover:text-fg',
            ]"
            @click="mode = 'vapor'"
          >
            Vapor
          </button>
          <button
            v-if="component.composables?.length"
            type="button"
            role="tab"
            :aria-selected="mode === 'composable'"
            :class="[
              'px-2.5 py-1 rounded-md transition-colors cursor-pointer',
              mode === 'composable' ? 'bg-bg-elevated text-fg font-medium shadow-2xs' : 'text-fg-muted hover:text-fg',
            ]"
            @click="mode = 'composable'"
          >
            Composable
          </button>
        </div>
      </div>

      <p class="text-sm text-fg-muted mb-3">
        <template v-if="mode === 'composable'">
          Call the headless composable directly and spread its reactive <code>parts</code> onto your own elements — zero wrapper components, works identically in VDOM and Vapor.
        </template>
        <template v-else-if="mode === 'vapor'">
          Import the Vapor-compiled shells from <code>{{ packageName }}/vapor/{{ subPath }}</code> for fine-grained DOM effects without virtual DOM overhead.
        </template>
        <template v-else>
          Import the parts and compose them. Each part forwards attributes to its underlying element (or merges onto your element with <code>as="template"</code>).
        </template>
      </p>
      <DocsCode :code="anatomyCode" :lang="mode === 'composable' && !anatomyCode.startsWith('<') ? 'ts' : 'vue'" />
    </section>

    <!-- Component Parts -->
    <section id="components" class="scroll-mt-20">
      <h2 class="comment-label mb-3">
        components
      </h2>
      <div class="space-y-9">
        <div
          v-for="part in component.parts"
          :id="part.name.toLowerCase()"
          :key="part.name"
          class="scroll-mt-20 pt-6 first:pt-0 border-t first:border-t-0 border-border/70"
        >
          <div class="flex items-center gap-2.5 mb-1.5">
            <h3 class="font-mono text-base font-semibold text-fg">{{ part.name }}</h3>
            <span
              :class="[
                'text-[11px] px-2 py-0.5 rounded-full font-medium leading-none',
                roleColor[part.role] ?? 'bg-bg-inset text-fg-muted border border-border',
              ]"
            >
              {{ part.role }}
            </span>
          </div>

          <p v-if="part.description" class="text-sm text-fg-muted mb-3 max-w-2xl">
            <DocsText :text="part.description" />
          </p>

          <div v-if="part.props.length > 0" class="mb-3">
            <DocsPropsTable :properties="part.props" label="Prop" />
          </div>

          <div v-if="part.emits.length > 0" class="mt-5 mb-3">
            <div class="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle mb-1.5">Emits</div>
            <DocsEmitsTable :emits="part.emits" />
          </div>

          <div v-if="part.exposes?.length" class="mt-5 mb-3">
            <div class="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle mb-1.5">Exposes (template ref)</div>
            <DocsExposesTable :exposes="part.exposes" />
          </div>

          <p v-if="part.props.length === 0 && part.emits.length === 0 && !part.exposes?.length" class="text-sm text-fg-subtle italic">
            No props or events — renders its element and forwards attributes.
          </p>
        </div>
      </div>
    </section>

    <!-- Headless Composables (L2) -->
    <section v-if="component.composables?.length" id="composables" class="scroll-mt-20">
      <div class="flex items-center gap-2 mb-3">
        <h2 class="comment-label">
          composables
        </h2>
        <span class="font-mono text-[11px] text-fg-subtle tabular-nums">
          {{ component.composables.length }}
        </span>
      </div>

      <div class="space-y-9">
        <div
          v-for="fn in component.composables"
          :id="fn.name.toLowerCase()"
          :key="fn.name"
          class="scroll-mt-20 pt-6 first:pt-0 border-t first:border-t-0 border-border/70"
        >
          <div class="flex items-center gap-2.5 mb-1.5 flex-wrap">
            <DocsBadge kind="function" size="sm" />
            <h3 class="font-mono text-base font-semibold text-fg">{{ fn.name }}</h3>
            <span
              v-if="fn.parts.length"
              class="text-[11px] font-mono px-2 py-0.5 rounded-full bg-bg-inset border border-border text-fg-muted leading-none"
            >
              {{ fn.parts.length }} {{ fn.parts.length === 1 ? 'part' : 'parts' }}
            </span>
          </div>

          <p v-if="fn.description" class="text-sm text-fg-muted mb-3 max-w-2xl">
            <DocsText :text="fn.description" />
          </p>

          <div v-if="fn.signature" class="mb-4">
            <DocsCode :code="fn.signature" lang="ts" />
          </div>

          <!-- Parts attribute bags -->
          <div v-if="fn.parts.length > 0" class="mt-5 mb-4">
            <div class="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle mb-1.5">
              Parts (<code class="font-mono lowercase">return.parts</code>)
            </div>
            <div class="flex flex-wrap gap-2">
              <div
                v-for="pt in fn.parts"
                :key="pt.name"
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-bg-elevated border border-border font-mono text-xs"
                :title="pt.hasRef ? `Bind with v-bind=&quot;parts.${pt.name}&quot; :ref=&quot;parts.${pt.name}.ref&quot;` : `Bind with v-bind=&quot;parts.${pt.name}&quot;`"
              >
                <span class="text-fg font-medium">parts.{{ pt.name }}</span>
                <span
                  v-if="pt.hasRef"
                  class="text-[10px] px-1.5 py-0.25 rounded bg-bg-inset border border-border text-accent-text"
                >
                  :ref
                </span>
              </div>
            </div>
          </div>

          <!-- Options object properties -->
          <div v-if="fn.options.length > 0" class="mt-5 mb-4">
            <div class="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle mb-1.5">Options</div>
            <DocsPropsTable :properties="fn.options" label="Option" />
          </div>

          <!-- Positional parameters (when not a single options bag) -->
          <div v-if="fn.params.length > 0" class="mt-5 mb-4">
            <div class="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle mb-1.5">Parameters</div>
            <DocsParamsTable :params="fn.params" />
          </div>

          <!-- Return state & actions -->
          <div v-if="fn.returns.length > 0" class="mt-5 mb-2">
            <div class="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle mb-1.5">Returns</div>
            <DocsPropsTable :properties="fn.returns" label="Property" />
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
