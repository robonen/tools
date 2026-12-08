# vapor preset

## Purpose

Переносимость в Vue Vapor: код, который компилируется и для VDOM, и для Vapor (composables, SFC с двойной
сборкой), не должен импортировать API, работающие только с виртуальным DOM. Это фабрика `vapor(options)`,
потому что набор переносимых файлов у каждого пакета свой.

Сборочный двойник — `vueDualBuild` в `@robonen/tsdown`: он проверяет то же самое по собранным Vapor-входам.
Пресет ловит это раньше, в редакторе.

## Key Rules

- `no-restricted-imports`:
  - из `vue` запрещены `VDOM_ONLY_VUE_APIS`: `h`, `cloneVNode`, `createVNode`, `renderSlot`, `withCtx`, `Fragment`,
    `getCurrentInstance`, `resolveComponent`, `defineAsyncComponent` и другие;
  - `@vue/runtime-core` и `@vue/runtime-dom` напрямую: Vapor-сборка подменяет runtime за `vue`.

## Options

- `files` — переносимые файлы. По умолчанию `**/*.vue`, `**/use*.ts`.
- `ignores` — исключения: модули, которые Vapor-сборка заменяет своими версиями, и тесты.
  По умолчанию `**/__test__/**`, `**/*.test.ts`, `**/*.spec.ts`, `**/*.bench.ts`.

## Examples

```ts
// eslint.config.ts
export default compose(base, typescript, vue, vapor({
  files: ['src/**/*.vue', 'src/**/use*.ts'],
  ignores: ['src/internal/primitive/**'],
}));
```

```ts
// ✅ Good
import { computed, inject, ref, useId } from 'vue';

// ❌ Bad
import { cloneVNode, getCurrentInstance, h } from 'vue';
import { ref } from '@vue/runtime-core';
```
