import { Linter } from 'eslint';
import { describe, expect, it } from 'vitest';
import { VDOM_ONLY_VUE_APIS, vapor } from '../src/presets/vapor';

const lint = (code: string, filename: string, options?: Parameters<typeof vapor>[0]) =>
  new Linter({ configType: 'flat' })
    .verify(code, [{ files: ['**/*.ts'] }, ...vapor(options)], filename)
    .map(message => message.message);

describe('vapor preset', () => {
  it('forbids VDOM-only vue imports in composables', () => {
    const messages = lint('import { h, ref, getCurrentInstance } from \'vue\';', 'src/useThing.ts');
    expect(messages).toHaveLength(2);
    expect(messages.join('\n')).toMatch(/'h' import from 'vue' is restricted/);
    expect(messages.join('\n')).toMatch(/'getCurrentInstance' import from 'vue' is restricted/);
  });

  it('allows renderer-neutral vue APIs', () => {
    expect(lint('import { computed, inject, ref, useId, watch } from \'vue\';', 'src/useThing.ts')).toEqual([]);
  });

  it('forbids importing the runtime packages directly', () => {
    expect(lint('import { ref } from \'@vue/runtime-core\';', 'src/useThing.ts').join('\n')).toMatch(/Import from `vue`/);
  });

  it('leaves files outside `files` and inside `ignores` alone', () => {
    expect(lint('import { h } from \'vue\';', 'src/helpers.ts')).toEqual([]);
    expect(lint('import { h } from \'vue\';', 'src/__test__/useThing.ts')).toEqual([]);
    expect(lint('import { h } from \'vue\';', 'src/useThing.bench.ts')).toEqual([]);
  });

  it('takes custom files and ignores', () => {
    const options = { files: ['src/**/*.ts'], ignores: ['src/internal/primitive/**'] };
    expect(lint('import { h } from \'vue\';', 'src/agent/engine.ts', options)).toHaveLength(1);
    expect(lint('import { h } from \'vue\';', 'src/internal/primitive/Primitive.ts', options)).toEqual([]);
  });

  it('lists the core VDOM APIs', () => {
    expect(VDOM_ONLY_VUE_APIS).toEqual(expect.arrayContaining(['h', 'cloneVNode', 'createVNode', 'getCurrentInstance', 'defineAsyncComponent']));
  });
});
