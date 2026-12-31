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
  'canvas/angle-dial',
  'canvas/canvas-stage',
  'canvas/compare-slider',
  'canvas/crop',
  'canvas/curve-editor',
  'canvas/flow',
  'canvas/gradient-editor',
  'canvas/histogram',
  'canvas/keyframe-track',
  'canvas/levels',
  'canvas/time-ruler',
  'canvas/timeline',
  'canvas/transform-box',
  'canvas/waveform',
  'canvas/zoom-pan',
  'color/alpha-slider',
  'color/color-area',
  'color/color-field',
  'color/color-picker',
  'color/color-swatch',
  'color/color-swatch-picker',
  'color/hue-slider',
  'core/primitive',
  'disclosure/collapsible',
  'disclosure/tabs',
  'disclosure/accordion',
  'display/aspect-ratio',
  'display/avatar',
  'display/calendar',
  'display/carousel',
  'display/date-picker',
  'display/date-range-picker',
  'display/progress',
  'display/qr-code',
  'display/range-calendar',
  'display/scroll-area',
  'display/separator',
  'display/splitter',
  'display/virtual-list',
  'feedback/toast',
  'forms/checkbox',
  'forms/switch',
  'forms/toggle',
  'forms/toggle-group',
  'forms/radio-group',
  'forms/slider',
  'forms/number-field',
  'forms/pin-input',
  'forms/editable',
  'forms/tags-input',
  'forms/stepper',
  'forms/label',
  'forms/date-field',
  'forms/date-range-field',
  'forms/field',
  'forms/file-drop',
  'forms/form',
  'forms/masked-input',
  'forms/rating',
  'forms/repeater',
  'forms/slider-area',
  'forms/tag-group',
  'forms/time-field',
  'forms/time-range-field',
  'menus/command',
  'menus/context-menu',
  'menus/dropdown-menu',
  'menus/menu',
  'menus/menubar',
  'menus/navigation-menu',
  'menus/toolbar',
  'navigation/pagination',
  'navigation/tree',
  'overlays/dialog',
  'overlays/alert-dialog',
  'overlays/drawer',
  'overlays/popper',
  'overlays/popover',
  'overlays/hover-card',
  'overlays/tooltip',
  'selection/autocomplete',
  'selection/combobox',
  'selection/listbox',
  'selection/select',
  'utilities/sortable',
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
