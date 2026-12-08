import type { FlatConfigArray } from '../types';

/**
 * `vue` exports that work only with the virtual DOM renderer. Code that must
 * also compile to Vapor (composables, SFCs built twice) can't use them.
 *
 * Mirrors `VDOM_ONLY_VUE_APIS` in `@robonen/tsdown` (`vueDualBuild`), which
 * checks the built Vapor entries; this preset catches the same imports while
 * writing the code.
 */
export const VDOM_ONLY_VUE_APIS = [
  'h',
  'cloneVNode',
  'createVNode',
  'createElementVNode',
  'createTextVNode',
  'createCommentVNode',
  'createBlock',
  'createElementBlock',
  'openBlock',
  'renderSlot',
  'withCtx',
  'isVNode',
  'Fragment',
  'Comment',
  'Text',
  'Static',
  'render',
  'getCurrentInstance',
  'resolveComponent',
  'resolveDynamicComponent',
  'defineAsyncComponent',
] as const;

export interface VaporOptions {
  /**
   * Files that must stay Vapor-portable.
   *
   * @default ['**\/*.vue', '**\/use*.ts']
   */
  files?: string[];
  /**
   * Files exempt from the check, like renderer-specific modules a Vapor build
   * replaces, or tests.
   *
   * @default ['**\/__test__/**', '**\/*.test.ts', '**\/*.spec.ts', '**\/*.bench.ts']
   */
  ignores?: string[];
}

const MESSAGE = 'VDOM-only API: code built for Vapor too must not use it. Keep it behind a renderer-specific module (a Vapor build override) or use a renderer-neutral API.';

/**
 * Vapor portability: forbids VDOM-only imports from `vue` (`h`, `cloneVNode`,
 * `getCurrentInstance`, `defineAsyncComponent`, …) and direct imports of
 * `@vue/runtime-core` / `@vue/runtime-dom` in code that is also compiled to
 * Vue Vapor. A factory, since which files are portable is per package.
 *
 * @example
 * compose(base, typescript, vue, vapor({
 *   files: ['src/**\/*.vue', 'src/**\/use*.ts'],
 *   ignores: ['src/internal/primitive/**'],
 * }));
 */
export function vapor(options: VaporOptions = {}): FlatConfigArray {
  return [
    {
      name: 'robonen/vapor',
      files: options.files ?? ['**/*.vue', '**/use*.ts'],
      ignores: options.ignores ?? ['**/__test__/**', '**/*.test.ts', '**/*.spec.ts', '**/*.bench.ts'],
      rules: {
        'no-restricted-imports': ['error', {
          paths: [
            { name: 'vue', importNames: [...VDOM_ONLY_VUE_APIS], message: MESSAGE },
            { name: '@vue/runtime-core', message: 'Import from `vue`: Vapor builds swap the runtime behind it.' },
            { name: '@vue/runtime-dom', message: 'Import from `vue`: Vapor builds swap the runtime behind it.' },
          ],
        }],
      },
    },
  ];
}
