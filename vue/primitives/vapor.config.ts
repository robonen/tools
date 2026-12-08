// What builds for Vapor, in one place: the build (`tsdown.config.ts`), the
// Vapor tests (`test/kit`, `vitest.vapor.config.ts`) and the lint
// (`eslint.config.ts`) all read it.

/**
 * Component folders (relative to `src/`) that also ship a Vapor build
 * (`@robonen/primitives/vapor/<folder>`). A folder joins once its SFCs are
 * Vapor-ready: logic in composables, no VDOM-only APIs. The build and the lint
 * both fail otherwise.
 */
export const VAPOR_COMPONENTS: string[] = [
  'core/primitive',
  'disclosure/collapsible',
  'disclosure/tabs',
  'forms/checkbox',
  'forms/switch',
  'overlays/dialog',
  'selection/listbox',
];

/**
 * Modules the Vapor builds take instead of their VDOM originals, relative to
 * `src/`. A replacement lives in a `vapor/` folder next to its original.
 */
export const VAPOR_OVERRIDES: Record<string, string> = {
  'core/primitive/index.ts': 'core/primitive/vapor/index.ts',
  'core/parts/TemplateMerge.ts': 'core/parts/vapor/TemplateMerge.ts',
};

/**
 * VDOM-only implementations behind the overrides: the Vapor builds never load
 * them, so they may use VDOM APIs.
 */
const VDOM_ONLY_MODULES = [
  'core/primitive/Primitive.ts',
  'core/primitive/Slot.ts',
  // Legacy: wraps slots in VNode components (`h(Slot, …)`). Replaced by the
  // collection behavior, where items register through their part's ref (NEXT_PLAN.md §3.1).
  'utilities/collection/useCollection.ts',
];

/** Files the `vapor` lint preset checks, and the ones it leaves alone. */
export const VAPOR_LINT = {
  files: [
    ...VAPOR_COMPONENTS.map(folder => `src/${folder}/**/*.{ts,vue}`),
    'src/**/vapor/**/*.{ts,vue}',
    'src/**/composables/**/*.ts',
    'src/**/use*.ts',
    'src/core/**/*.ts',
    // Component specs and their fixtures run in both renderers.
    'src/**/__test__/*.spec.ts',
    'src/**/__test__/__fixtures__/**/*.vue',
    'test/kit/__test__/**/*.{ts,vue}',
  ],
  ignores: [
    ...Object.keys(VAPOR_OVERRIDES).map(file => `src/${file}`),
    ...VDOM_ONLY_MODULES.map(file => `src/${file}`),
    '**/*.bench.ts',
    '**/*.test.ts',
    // VDOM test helpers of the agent bridge (render functions).
    'src/core/agent/__test__/**',
  ],
};

/** Benchmarks the Vapor config runs: those of Vapor components and the kit, not VDOM-only ones. */
export const VAPOR_BENCH = {
  include: [
    ...VAPOR_COMPONENTS.map(folder => `src/${folder}/__test__/*.bench.ts`),
    'test/kit/__test__/**/*.bench.ts',
  ],
  exclude: [
    // Benchmarks the VDOM `Primitive` itself (`h`, `cloneVNode`).
    'src/core/primitive/__test__/Primitive.bench.ts',
  ],
};
