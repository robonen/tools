# AGENTS.md — UI Primitives

Руководство по работе с пакетом `@robonen/primitives` (`vue/primitives/`): как устроены компоненты, как писать новые и как их тестировать.

> Прочитай этот файл **до** того, как трогать код в `src/`.

Все компоненты пакета следуют единой многослойной архитектуре (§3–§10): логика живёт в renderer-agnostic L2-композаблах (`use<Name>`), а тонкие L3 SFC-оболочки собираются одновременно для VDOM (`@robonen/primitives`) и Vue 3.6 Vapor (`@robonen/primitives/vapor`).

---

## 0. Tooling и команды

- **Менеджер пакетов:** `pnpm` (workspaces + catalogs).
- **Линтер и форматтер:** `eslint` (flat config, пресеты `@robonen/eslint`, включая `vapor()`). Prettier/Biome не использовать.
- **Сборка:** `tsdown` + `vueDualBuild` из `@robonen/tsdown`: из одного исходника собираются `dist/` (VDOM), `dist/vapor/` и `dist/vapor-ssr/`. Только ESM.
- **Тесты:** `vitest` в Chromium (browser mode, `@vitest/browser-playwright`) и в Node. Три конфига, каждый в своём процессе: VDOM и Vapor не должны делить кэш компиляции SFC.

```bash
pnpm test                           # всё: VDOM + логика + Vapor
pnpm test:vdom                      # vitest.config.ts: все *.test.ts и *.spec.ts в браузере, VDOM
pnpm test:vapor                     # vitest.vapor.config.ts: *.spec.ts на Vue 3.6, SFC в Vapor
pnpm test:logic                     # vitest.logic.config.ts: *.logic.test.ts в Node, без DOM
pnpm exec vitest run src/<path>     # один компонент (VDOM)
pnpm bench / pnpm bench:vapor       # бенчмарки (фикстура `bench` Vitest 5); bench:vapor — только компоненты из VAPOR_COMPONENTS
pnpm build && pnpm size             # бюджет размера (size-budget.json; pnpm size:update — принять новые размеры)
pnpm lint:check / pnpm lint:fix     # eslint
```

Соседние пакеты primitives видит через их `dist`: после изменений в `@robonen/stdlib`, `@robonen/platform`, `@robonen/vue` или `@robonen/eslint` пересобери их (`pnpm build` в пакете) и удали `node_modules/.vite` в primitives.

---

## 1. Жёсткие правила

Нарушать нельзя, даже «временно».

- **`src/core/primitive/` (`Primitive`, `Slot`) и `src/internal/utils/getRawChildren.ts` не трогать.** Они настроены по бенчмаркам. Для Vapor есть отдельные файлы в `src/core/primitive/vapor/`.
- **Никакого `asChild`.** Слияние со своим элементом — `as="template"` (§6).
- **Зависимости — только `@robonen/*`** и собственный код пакета. Никаких внешних UI-библиотек и `@internationalized/date` (даты на нативном `Date`). Новая рантайм-зависимость — только по согласованию и через catalog.
- **Общий код не копируется.** Нужен хелпер, который полезен вне UI-компонентов? Сначала вынеси его в соседний пакет (§2), потом используй.
- **DOM-элементы — только в `shallowRef` / `useTemplateRef`**, никогда в глубоком `ref()`. Для коллекций элементов, которые меняются на месте, — `shallowRef` + `triggerRef`.
- **`defineExpose` раньше `useForwardExpose`**, иначе предупреждение «expose() called only once» и затёртые `$el`/props.
- **`useEventListener` без статического `document`/`globalThis`** в качестве target: на сервере это падает. Используй вариант без target (window) или getter `() => globalThis.document`.
- **Не переводи props на reactive destructure** там, где идёт `v-bind="props"`, `toRefs(props)` или обход приведения `boolean` к `false` (`{ x: undefined }` в `withDefaults`).
- **В коде, комментариях, тестах, доках и коммитах нет имён сторонних UI-библиотек** и внутренних кодовых названий. Компоненты описываются ролью (`dialog`, `spinbutton`) и паттерном (`roving-focus`, `dismissable-layer`).

---

## 2. Соседние пакеты: чёткие критерии размещения и выноса

В `vue/primitives` живёт **только** то, что специфично для headless UI-компонентов (WAI-ARIA, `Part`/`definePart`, `ConfigProvider`, `useAgentDescriptor`). Перед написанием любой вспомогательной функции или composable проверяй слои снизу вверх по критериям ниже:

| Слой / пакет | Критерии включения (должны выполняться все) | Что **запрещено** класть сюда | Примеры |
|---|---|---|---|
| **L0: `@robonen/stdlib`** | 1. **0 DOM, 0 Browser globals, 0 Vue** — работает в Node, Worker, браузере.<br>2. Чистая функция, математический алгоритм, колориметрия, математика дат, работа со строками/массивами или структура данных.<br>3. Полезно вне UI-библиотеки. | `Element`, `Event`, `Intl`/локаль, Vue `Ref`/`computed`, ARIA-атрибуты. | `clamp`, `round`, `lerp`, `decimalPlaces`, `roundToStep`, `scaleLinear`, `normalizeAngle`, `shortestAngleDelta`, `toArray`, `unique`, `rotate`, `isEqual`, `findTypeaheadMatch`, `isPointInPolygon`, `noop`, `color/*`, `date/*`, `StateMachine`, `LRUCache` |
| **L0: `@robonen/platform`** (`./browsers`, `./multi`) | 1. Работает с платформенными/DOM/Intl API (`Element`, `Node`, `Document`, `Window`, `PointerEvent`, `CSS`, `Intl`).<br>2. **0 Vue** (без `Ref`, `watch`, `onScopeDispose`).<br>3. Переносимо между фреймворками и vanilla JS. | Vue-реактивность, `PartBindings`, виджет-специфичные `data-*` атрибуты. | `getOwnerDocument`, `getOwnerWindow`, `byDocumentOrder`, `capturePointer`/`releasePointer`, `createRafScheduler`, `getActiveElement`, `focusFirst`, `getTabbableEdges`, `hideOthers`, `getAccessibleName`, `getVisibleText`, `animationLifecycle`, `inputState`, `isClient`, `intl/*` |
| **L0: `@robonen/vue`** (toolkit) | 1. Использует реактивность/жизненный цикл Vue (`Ref`, `computed`, `watch`, `tryOnScopeDispose`, `provide`/`inject`).<br>2. **0 привязки к контракту UI-примитивов** (не знает про `Part`, `ConfigProvider`, `useAgentDescriptor`, ARIA-роли виджетов).<br>3. Полезно в любом Vue-приложении. | `definePart`, `useAgentDescriptor`, `ConfigProvider`, WAI-ARIA виджеты. | `useControllable`, `useId`, `useContextFactory`, `useKeymap`, `useEventListener`, `useResizeObserver`, `useMutationObserver`, `useElementSize`, `useTimeoutFn`, `useRafCoalesce`, `useRafFn`, `useDebounceFn`, `refAutoReset`, `useBodyScrollLock`, `acquireFocusGuard`, `isFocusedElementEditable`, `unrefElement` |
| **L1: `src/core/behaviors/`** | 1. Привязано к контракту примитивов (`Part`, `useElement`, `ConfigProvider`, WAI-ARIA).<br>2. Переиспользуется **≥ 2 примитивами** (или является публичным behavior-слоем).<br>3. Полностью Vapor-совместимо (0 VDOM-only API). | Чистая математика (→ `stdlib`), чистый DOM (→ `platform`), общие Vue-хуки (→ `@robonen/vue`). | `useCollection`, `useRovingFocus`, `useTypeahead`, `useListSelection`, `useDismissable`, `useFocusScope`, `usePresence`, `usePresenceRegistry`, `useFormControl`, `useNativeButton`, `useIsUsingKeyboard` |
| **L1.5: `src/internal/`** | 1. Узкоспециализированная подсистема **для группы родственных виджетов** (например, 2D-холсты, drag-жесты, сплайны, snapping, viewport).<br>2. Используется **≥ 2 примитивами** внутри пакета, но слишком предметно-специфична для публичного API `stdlib`/`vue`. | То, что уже есть в L0, или дубликаты в 2+ компонентах. | `internal/pointer-drag`, `internal/scale`, `internal/spline`, `internal/snapping`, `internal/viewport`, `internal/utils/useGraceArea` |
| **L2: `src/<cat>/<name>/`** | Специфично ровно для **1 примитива** (уникальная DOM-структура, доменные инварианты виджета) и не обобщается без искусственных флагов. | Любой хелпер, скопированный в ≥ 2 примитива или дублирующий L0/L1. | `useCrop` aspect-handles, `useWaveform` peak path, `useQrCode` SVG matrix |

**Правило порога выноса:**
- **Правило 1 (есть в L0):** если функция/composable уже есть в `@robonen/stdlib`, `@robonen/platform`, `@robonen/encoding` или `@robonen/vue` — **импортируй напрямую**, локальные копии запрещены.
- **Правило 2 (расширение L0):** если пишется чистая утилита/DOM-хелпер/общий Vue-composable без привязки к UI-примитивам и он нужен хотя бы 2 местам (или очевидно общеполезен: математика дат/цвета/углов, `ownerDocument`, `capturePointer`, `useRafCoalesce`) — **сначала добавь его в L0 с тестами и пересобери пакет**, затем импортируй.
- **Правило 3 (вынос в L1 / `internal`):** если UI-специфичный кусок логики или SFC-обвязки повторяется в **≥ 2 примитивах** (например, `usePresenceRegistry`, `useNativeButton`, `useColorChannelSlider`, `forwardPopperOptions`, `useInteractionState`) — выноси в `core/behaviors/` или `internal/`.
- **Правило 4 (не ломать горячий путь и чанкинг):** не выноси 1–2-строчные проверки в общие чанки между независимыми горячими путями (`TemplateMerge` vs `mergeParts`), чтобы rolldown не склеивал их графы импортов; чистые константы и функции (`HIDDEN_STYLE`, `resolveRovingStep`, `usePresenceRegistry`) держи в отдельных листовых файлах, а не рядом со stateful-композаблами (`useFormControl`, `useRovingFocus`, `usePresence`). В бенчмарк-критичных местах (`core/primitive/`, `core/parts/`) намеренная инлайн-проверка должна быть обоснована комментарием.

---

## 3. Архитектура и структура

```
L4  src/core/agent/                          agent bridge (snapshot/query/act, WebMCP)
L3  src/<category>/<name>/components/*.vue   тонкие SFC-оболочки, по одной на part
L2  src/<category>/<name>/composables/       use<Name>: state + actions + parts + agent descriptor
L1  src/core/behaviors/                      formControl, focus, roving, typeahead, dismiss, presence, popper, collection, …
    src/core/parts/                          definePart, useElement, mergeParts, TemplateMerge
    src/core/primitive/                      Primitive, Slot
L0  @robonen/stdlib, @robonen/platform, @robonen/vue
```

Внутренние модули с Vapor-версией держат её в подпапке `vapor/` рядом с оригиналом (`core/primitive/vapor/`, `core/parts/vapor/`). Старые хелперы legacy-компонентов остаются в `src/internal/`.

Слой импортирует только нижние слои. Папка компонента:

```
src/<category>/<name>/              # kebab-case: forms, selection, overlays, menus, …
  index.ts                          # composable, компоненты, контекст, типы
  demo.vue                          # демо для документации
  composables/
    use<Name>.ts                    # L2-composable
    context.ts                      # useContextFactory<Use<Name>Return>('<name>')
  components/
    <Name>Root.vue, <Name><Part>.vue  # оболочки (PascalCase)
  __test__/
    <name>.spec.ts                  # типовой набор (§10), VDOM и Vapor
    <name>.logic.test.ts            # логика composable в Node
    <name>.api.test.ts              # опционально: VDOM-only проверки API оболочек
    <name>.bench.ts                 # бенчмарк на фикстуре
    __fixtures__/*.vue              # фикстуры спеки (только файлы прямо в папке)
    __fixtures__/parts/*.vue        # вспомогательные компоненты фикстур, на сервере отдельно не рендерятся
```

Имена тестов одинаковые во всех компонентах: тип файла виден по суффиксу, а не по названию сценария.

- Новый компонент регистрируется в `src/index.ts` (`export * from './<category>/<name>'`).
- Никаких циклических зависимостей между компонентами. Общий код — в behaviors или соседних пакетах.
- Образец новой архитектуры целиком — `test/kit/__test__/sample/`.

---

## 4. L2: composable компонента

```ts
export function useSwitch(options: UseSwitchOptions = {}) {
  const element = useElement<HTMLButtonElement>();
  const model = useControllable<boolean, 'press'>({ value: options.modelValue, defaultValue: false, onChange: options.onChange });
  const checked = computed(() => model.value.value);
  const disabled = computed(() => toValue(options.disabled) === true);

  const root = definePart(() => ({
    'role': 'switch',
    'aria-checked': checked.value,
    'data-state': checked.value ? 'checked' : 'unchecked',
    'onClick': (event: Event) => !disabled.value && model.set(!checked.value, { reason: 'press', source: 'user', event }),
  }), element.setRef);

  useAgentDescriptor({
    kind: 'switch',
    element: () => element.el.value,
    state: () => ({ checked: checked.value }),
    disabled: () => disabled.value,
    actions: { setChecked: (v: boolean) => !disabled.value && model.set(v, { reason: 'press', source: 'agent' }) },
  });

  return { checked, disabled, parts: { root } };
}
```

Правила:

1. **Опции** — `MaybeRefOrGetter`, читаются через `toValue` внутри `computed`. Не делай snapshot опций.
   **Значение по умолчанию — после `toValue`**: `toValue(options.x) ?? default`, а не `options.x === undefined ? default : …`. Оболочки всегда передают getter (`() => props.x`), и он возвращает `undefined` для незаданного пропа.
   **Свойства, зависящие от элемента** (кнопка это или нет и т.п.), решает привязанный элемент (`element.el.value?.tagName`); до привязки и на сервере — подсказка из опций. Так `as="template"` и компоненты-обёртки получают правильные атрибуты, а SSR и первый рендер совпадают.
2. **Состояние наружу — только readonly** (`computed`, `readonly(shallowRef)`). Меняется оно только через действия.
3. **Модель — `useControllable`** из `@robonen/vue`. Внутренний `shallowRef` — синхронный источник истины. Внешнее значение синхронизируется в него; значение, которое владелец не принял, откатывается; записываемый `ref` пишется напрямую.
   **`defineModel({ get: v => v ?? local })` как источник истины не используем**: при серии изменений без `nextTick` (вставка, несколько клавиш) он читает устаревшее значение controlled-пропа и затирает свежие записи.
4. **Каждое изменение несёт `ChangeDetails`**: `reason`, `source` (`user` / `agent` / `api`), `event`, `cancel()` в `onBeforeChange`.
5. **Parts — через `definePart(build, setRef)`**: это `computed` с атрибутами, `on*`-обработчиками и `ref`. Элемент хранится в `useElement()` (`shallowRef` + стабильный setter).
6. **В setup никакого чтения DOM.** Всё, что требует элемента, выполняется после привязки `ref` part'а. Это нужно для SSR и для гидрации без mismatch.
7. **Горячие атрибуты** (подсветка при навигации, позиция при drag) пишутся прямо в элемент вне пересборки parts.
8. **Клавиатура — через `useKeymap`** с дефолтной картой по APG и опцией `keymap` для override. Значения любые (`T`), сравнение через `by` (по умолчанию `Object.is`).
9. **`useAgentDescriptor`** в каждом L2 (§9). Без установленного агента это бесплатно.
10. **ID — `useId` из `@robonen/vue`** с префиксом `'<name>-<part>'`.
11. **Связь composables — явной опцией, не через `inject`.** Член группы получает группу аргументом (`useCheckbox({ group })`); `inject` делает только оболочка (`injectCheckboxGroupContext(null)`) и передаёт результат. Тип опции — узкий `Pick<UseXReturn<unknown>, …>` из нужных методов с параметрами `unknown`, тогда подходит группа с любым типом значений (без `any`). Контекст, у которого есть `null`-fallback, объявляется как `useContextFactory<X | null>`.
12. **Состояние, которое видно на сервере, считается из опций, а не из регистрации детей.** Родитель рендерится раньше, чем дети успеют зарегистрироваться, поэтому, например, parent checkbox берёт список из `allValues`, а регистрация детей нужна только для действий (пропустить disabled).
13. **Видимость части с анимацией выхода — `usePresence` в оболочке**, а не в L2: composable отдаёт атрибуты part'а, оболочка решает, монтировать ли. L2 не платит за presence, если индикатор не нужен.
14. **Behaviors импортируются из своего файла** (`core/behaviors/useFormControl`), не из barrel `core/behaviors`: через barrel rolldown собирает общие чанки по графу модулей, и switch получил в бандл roving focus и config-provider (+25–32%). Barrel — только публичный вход пакета.
15. **Навигация стрелками — `useRovingFocus`** (`core/behaviors`): клавиши привязаны к физическим направлениям (`left`/`right`/`up`/`down`/`first`/`last`), ориентация и `dir` превращают их в «следующий/предыдущий». Элемент регистрируется через `roving.item({ key, disabled })` и биндит `tabindex`, `onKeydown` (возвращает `true`, если обработал), `onFocus`, `onBlur`, `ref`. Tab stop: фокусированный элемент, пока фокус в группе, потом `preferred` (выбранная вкладка), потом первый доступный.
16. **Слои и фокус — `useDismissable` и `useFocusScope`** (`core/behaviors`): общие стеки с legacy `DismissableLayer`/`FocusScope`, так что новые и старые слои вкладываются друг в друга. Слушатели (Escape, pointer/focus outside) вешаются **только пока элемент слоя привязан** — закрытые диалоги ничего не стоят. Escape идёт через один общий слушатель к верхнему слою стека: стек тулкита `useEscapeKey` зовёт последнего зарегистрированного, а это не верхний слой, когда родитель и ребёнок открываются вместе (ref'ы привязываются от детей к родителю; стек слоёв поэтому ставит слой ниже тех, что внутри него).
17. **Очистка в одном watcher'е:** при dispose scope Vue сначала выполняет cleanup watcher'ов, потом `onScopeDispose`. Состояние, которое cleanup должен видеть уже изменённым (слой удалён из стека, прежде чем решать, вернуть ли `pointer-events` странице), меняется в том же cleanup.
18. **Списки — `useCollection` + `useListSelection` + `useTypeahead`** (`core/behaviors`): коллекция в порядке страницы с кэшем сортировки (ключ — значение элемента, данные — текст и id), выбор single/multiple с `by` (глубокое равенство по умолчанию), toggle/replace и диапазонами, typeahead с буфером на секунду. Подсветка списков — **`aria-activedescendant`**, фокус остаётся на списке или фильтре: одна модель для клавиатуры, фильтра и будущей виртуализации. Shift-варианты клавиш (`'Shift+ArrowDown'`) нужно биндить явно: `useKeymap` сравнивает модификаторы точно.

---

## 5. Parts и композиция

- **Привязка:** `<button v-bind="root" :ref="root.ref">`. `ref` указывается отдельно: в Vapor ключ `ref` внутри `v-bind`-объекта игнорируется.
- `parts` возвращаются объектом `computed`. Деструктурируй их (`const { parts: { root } } = useX()`), тогда шаблон развернёт значение на верхнем уровне.
- **Несколько behaviors на одном элементе — `mergeParts(a, b, …)`:**
  - обработчики вызываются по порядку, `preventDefault()` останавливает следующие;
  - `class` и `style` объединяются, id-списки (`aria-labelledby`, `aria-describedby`, …) объединяются;
  - `id` и `data-state` принадлежат первому part'у; вторичные behaviors публикуют своё состояние в `data-<behavior>-state`;
  - все `ref` вызываются, по остальным ключам побеждает последний.

---

## 6. L3: оболочки и `as="template"`

- **Один SFC на part, без логики.** Root вызывает `use<Name>()` и кладёт **весь его возврат** в контекст (`useContextFactory`). Части берут свой part из контекста.
- **Root принимает `modelValue` (с `default: undefined`) + `emit('update:modelValue')`** и передаёт их в composable (`modelValue: () => props.modelValue`, `onChange: v => emit(...)`), чтобы composable и компонент вели себя одинаково. **Без `defineModel`**: в неуправляемом режиме он держит свою локальную копию, и состояние раздваивается.
- **Ровно один корневой элемент в каждой ветке** (`v-if`/`v-else-if`/`v-else` по `as`, без оборачивающего `<template>` и без соседних узлов, даже `<x v-if>`). Vue (VDOM) даёт scoped-атрибут родителя (`data-v-…`) только корню однокорневого компонента: у фрагмента `<style scoped>` родителя не достаёт до элемента оболочки. Проверяет `test/kit/__test__/scoped/` в обоих рендерерах; новая оболочка добавляется в его фикстуру.
- **Скрытый form-`input` (`useFormControl`) — последний ребёнок корня**, с `inert` (его ставит part): inert-поле не фокусируется и не в дереве доступности (axe `nested-interactive` молчит), но отправляется формой и проверяет `required`. В режиме `as="template"` (корень — элемент пользователя из его шаблона) input рендерится рядом в `<template v-if="as === 'template'">`.
- **Атрибуты — обычный fallthrough Vue:** корень биндит `v-bind="part"`, атрибуты пользователя ложатся поверх (без `inheritAttrs: false` и `mergeProps`). Пропсы оболочки — `extends /* @vue-ignore */ PrimitiveAttributes`, чтобы `strictTemplates` пропускал `aria-*`, `data-*` и `on*`. Каждая ветка `<slot>` получает `:props="<part>"`. Атрибут со значением `undefined` от обёртки затирает атрибут part'а: обёртке не передавать ключ вовсе (`v-bind="cond ? { type: 'button' } : undefined"`).
- **Никаких комментариев в корне `<template>`:** в dev комментарий делает корень фрагментом, и ref обёртки (`useForwardExpose`, legacy `as="template"`) получает текстовый узел вместо элемента. Пояснения — в `<script>`.
- **Тег по умолчанию рендерится напрямую**: `<button v-bind="root" :ref="root.ref"><slot /></button>`. Лишний компонент на part дорог: `Primitive` даёт +28% mount в VDOM и +64% в Vapor. `Primitive`/`<component :is>` используется только когда задан `as`.
- **`as="template"`:**
  - **каноническая и единственная переносимая форма** — scoped-slot: `<XRoot as="template" v-slot="{ props }"><MyEl v-bind="props" :ref="props.ref" /></XRoot>`. Документация и демо пишутся в ней;
  - в VDOM-сборке дополнительно работает **авто-слияние**: `<TemplateMerge :part="root"><slot :props="root" /></TemplateMerge>` из `core/parts`. Атрибуты элемента побеждают, обработчик элемента вызывается первым, одинаковые значения не дублируются. Это отдельный компонент, а не `Primitive`: у `Primitive` при конфликте побеждают атрибуты ядра;
  - в Vapor `TemplateMerge` только рендерит слот (Vapor-override) и в dev предупреждает, если элемент не связан.

---

## 7. Vapor

- В Vapor-сборку попадают папки из `VAPOR_COMPONENTS` в [`vapor.config.ts`](./vapor.config.ts). Там же `VAPOR_OVERRIDES` (модули, которые Vapor берёт вместо VDOM-оригиналов) и globs для lint-пресета. Сборка, Vapor-тесты и lint читают этот один файл.
- **В переносимом коде запрещены VDOM-only API**: `h`, `cloneVNode`, `createVNode`, `renderSlot`, `withCtx`, `Fragment`, `getCurrentInstance`, `resolveComponent`, `defineAsyncComponent`, … и прямые импорты `@vue/runtime-core` / `@vue/runtime-dom`. Это ловят lint (`vapor()` из `@robonen/eslint`) и сборка (`vueDualBuild` падает со списком «вход → чанк: API»).
- Рендерер-специфичный код живёт за override в подпапке `vapor/` рядом с оригиналом (`X.ts` → `vapor/X.ts`, пара прописана в `VAPOR_OVERRIDES`), а не за `if`.
- **`v-show` только на элементах**, не на компонентах.
- Видимость с анимацией выхода (`usePresence`): решение «ждать ли» принимается после рендера закрытого состояния (post-flush), потому что exit-анимация обычно задана на `[data-state=closed]`. Без анимации элемент уходит на следующий flush, а не синхронно.
- Composables и контексты не импортируют `.vue`, поэтому они общие для VDOM и Vapor: части из обеих сборок можно смешивать.
- **Gotcha Vue 3.6 SSR:** если родитель скомпилирован в Vapor, его слоты на сервере приходят непрозрачным `VaporSlot`, и код, который обходит VNode слота, на сервере ничего не видит.

---

## 8. SSR

- `renderToString` должен работать в Node без DOM-глобалов: никаких `window`/`document` в setup и в верхнем уровне модулей.
- id стабильны между сервером и клиентом (`useId`), начальные `data-state` / `aria-*` / `hidden` совпадают.
- Закрытые popups на сервере не рендерят ничего; hidden form inputs рендерятся, чтобы форма работала до гидрации.
- Kit рендерит все фикстуры на сервере (§10), так что нарушение видно сразу.

---

## 9. Agent bridge

- Каждый L2 вызывает `useAgentDescriptor({ kind, element, state, actions, items?, disabled?, secret?, owns? })` из `src/core/agent/descriptor.ts`.
  - `state()` — то, что видит и меняет человек (`checked`, `value`, `open`, `min`/`max`);
  - `actions` — стандартные имена `setValue`, `setChecked`, `press`, `setOpen`. Они идут **через ту же модель, что и клик**, с `source: 'agent'`;
  - `items()` — для списков; `owns()` — элементы порталов, кнопки которых принадлежат компоненту.
- Без установленного агента (`app.use(createAgent())` / `AgentPlugin`) и на сервере descriptor ничего не делает.
- Пометки в разметке: `data-agent-hidden` (агент не видит), `data-agent-secret` (видно только, заполнено ли поле), `data-agent-confirm="…"` (шаг требует человека).
- Компонент с секретом (пароль, PIN) ставит `secret: true`.

---

## 10. Тесты

Новые и мигрированные компоненты тестируются **типовым набором** через kit `test/kit/` (образец — `test/kit/__test__/sample/`). Компонент готов, только когда зелёные все шесть групп во всех режимах.

| Группа | Файл | Что |
|---|---|---|
| 1. Логика | `<name>.logic.test.ts` | composable в Node через `runComposable` (`test/kit/composable.ts`): переходы, controlled/uncontrolled, `cancel()`, `disabled`, `keymap`, крайние значения |
| 2. Рендер | `<name>.spec.ts` | сценарии для каждого способа использования (composable / компонент / `as="template"`) + проверка, что после unmount на `window`/`document`/`body` не остаётся listener'ов |
| 3. SSR | `<name>.spec.ts` | все `__test__/__fixtures__/*.vue` рендерятся на сервере в `globalSetup`, затем гидрация без mismatch и интерактивность |
| 4. Agent | `<name>.spec.ts` | компонент виден в `snapshot`, шаги `act` применяются, без агента регистраций нет |
| 5. Доступность | `<name>.spec.ts` | axe в каждом состоянии, клавиатура по APG настоящими событиями (`userEvent`) |
| 6. Перф | `<name>.bench.ts` + `pnpm size` | `benchComponent` на фикстуре с `n` экземпляров; бюджет размера бандла |

- Спека: `runComponentSpec(defineComponentSpec({ name, fixtures, target, render, ssr, agent, a11y }))`. Для частей в портале — `a11y.context: () => document.body` (axe по умолчанию смотрит только контейнер фикстуры). Сценарии взаимодействуют через `t.user` (`click`, `keyboard('{Space}')`, `tab()`) и ждут `t.settle()`.
- Фикстуры — SFC с одинаковыми props, переносимые в Vapor (`v-bind="part" :ref="part.ref"`, scoped-форма `as="template"`). Они же проверяются lint-пресетом `vapor`.
- Бенчмарки — фикстура Vitest 5: `it('группа', async ({ bench }) => bench.compare(bench('a', fn), bench('b', fn)))`, одиночный — `bench(…).run()`; для подготовки — `bench(name, { beforeAll, afterAll }, fn)`. В измеряемой функции не жди кадров (`mountFixtureNow`). Бенчмарки компонентов из `VAPOR_COMPONENTS` запускаются и в Vapor (`VAPOR_BENCH` в `vapor.config.ts`), остальные только в VDOM.
- Базовая линия бенчмарков — `.bench-baseline.txt`, бюджет размера — `size-budget.json` (допуск +3%).
- Старые компоненты тестируются обычными `*.test.ts` (`@vue/test-utils`, `mount(..., { attachTo: document.body })`, `wrapper.unmount()` после теста). Полный браузерный прогон иногда флакает 1–3 теста фокуса и таймингов под нагрузкой: перед выводом о регрессии перезапусти их отдельно.

---

## 11. Workflow: добавление нового компонента

1. **Спецификация** — WAI-ARIA APG для паттерна: роли, состояния, клавиатура.
2. **Общий код** — чего нет в соседних пакетах и behaviors, сначала выносится туда (§2).
3. **L2** `composables/use<Name>.ts` по §4: модель, parts, keymap, descriptor.
4. **Оболочки** в `components/` по §6 и `composables/context.ts`.
5. **Тесты** по §10: спека, фикстуры, логика, бенчмарк, формальные инварианты `@robonen/vue-verify`.
6. **Vapor:** папка добавляется в `VAPOR_COMPONENTS` (`vapor.config.ts`), `pnpm test:vapor` и `pnpm build` зелёные.
7. **Доки и демо** — `demo.vue` в папке компонента, полиморфизм в scoped-форме `as="template"`.
8. `pnpm test`, `pnpm lint:fix`, `pnpm build && pnpm size` — всё зелёное. Изменение бюджета размера объясни.

---

## 13. Стиль кода

- Всегда `<script setup lang="ts">`, Composition API. Options API запрещён.
- Отдельный `<script lang="ts">` в SFC — только для экспорта типов пропсов.
- Импорты типов — `import type { … }`. В `.ts` без default exports; в `.vue` только дефолтный экспорт компонента.
- Не пиши docstring/комментарии к коду, который не меняешь. Без лишних type-аннотаций и защитного error handling: валидируй на границах.
- Derived state (`data-state`, `aria-*`) — `computed`/parts, а не выражения в `<template>`.
- После правок — `pnpm lint:fix`. Осторожно с `unicorn/no-useless-spread`: снимок `for (const x of [...set])` автоисправление превращает в живой обход; присваивай копию в переменную (`const snapshot = [...set]`).

---

## 14. Что **не** делать

- ❌ Внешние UI-зависимости и любые рантайм-зависимости вне `@robonen/*` без согласования.
- ❌ `asChild`; правки `core/primitive/` и `getRawChildren.ts`.
- ❌ Ручные `Symbol(...)` / `InjectionKey` / прямые `provide()`/`inject()` — только `useContextFactory`.
- ❌ `defineModel` как источник истины в новом коде — только `useControllable`.
- ❌ VDOM-only API в переносимом коде (§7) и `if (vapor)` вместо override.
- ❌ Чтение DOM в setup; глубокий `ref()` для элементов.
- ❌ Копирование хелпера, который уже есть или должен быть в соседнем пакете.
- ❌ Имена сторонних UI-библиотек и внутренние кодовые имена в коде, доках, тестах и коммитах.
- ❌ Markdown-документация по компоненту без запроса.
- ❌ `git push --force`, `git reset --hard`, удаление файлов без подтверждения, `--no-verify`.

---

## 15. Memory-протокол для агентов

- Большая задача (≥3 шага) — план в `/memories/session/plan.md`.
- Этап завершён — прогресс в `/memories/session/progress-log.md`.
- Repo-факты, проверенные на практике (команды, версии, гочи) — в `/memories/repo/`.
- Встретил гочу, которая проявится снова, — добавь её в этот `AGENTS.md`.

---

## 16. Чеклист перед PR

- [ ] Жёсткие правила §1 соблюдены.
- [ ] Общий код взят из соседних пакетов или вынесен в них (§2).
- [ ] L2 по §4: `useControllable`, readonly-состояние, parts, `useKeymap`, `useAgentDescriptor`, без DOM в setup.
- [ ] Оболочки по §6: одна на part, без логики, тег по умолчанию напрямую, scoped-форма `as="template"`.
- [ ] Папка в `VAPOR_COMPONENTS`; `pnpm test:vapor` и `pnpm build` зелёные, lint-пресет `vapor` без ошибок.
- [ ] Типовой набор §10 зелёный во всех режимах; бенчмарк и `pnpm size` в норме.
- [ ] ARIA, клавиатура и `data-state` соответствуют APG.
- [ ] `pnpm lint:fix` без diff'а, `src/index.ts` обновлён.
