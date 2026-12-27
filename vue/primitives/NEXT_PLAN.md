# @robonen/primitives next — план новой версии

> Статус: **план, не начато**. Дата: 2026-12-01. Цель релиза: **`1.0.0`, ESM-only, без совместимости со старым API** (§10).
> Ориентиры на эту дату: reka-ui `2.12.0` (stable) и `3.0.0-alpha.0` (ветка `v3`),
> Vue `3.5.46` (stable) и `3.6.0-rc.17` (Vapor), UI SDK (`vercel-labs/ui`, beta).

## 0. Цель в одном абзаце

Переносим логику каждого примитива из SFC в **renderer-agnostic composables на
реактивности Vue**. Каждый composable отдаёт состояние, действия и **parts**:
реактивные объекты атрибутов, событий и ref, которые вешаются на любой элемент через
`v-bind`. Компоненты становятся тонкими оболочками над composables. Из одного
исходника они собираются **дважды**: в VDOM и в Vapor. Тот же composable регистрирует
компонент в **agent bridge**, совместимом по протоколу с UI SDK и reka. Поэтому агент
видит компонент в любом режиме: composable без компонента, VDOM или Vapor.

### Цели

1. **Один источник логики.** Composable `use<Name>()` — единственное место, где живут
   состояние, клавиатура, ARIA и фокус. SFC не содержит логики.
2. **Три способа использования с одинаковым поведением:** composable + свой
   элемент, компонент, компонент с `as="template"`.
3. **Vapor наравне с VDOM**, без текстовых трансформов исходников. Контексты общие
   для обоих entry, так что части можно смешивать.
4. **Agent bridge с нулевой ценой**, пока он не установлен. Работает в Vapor и без
   компонентов, совместим с инструментами UI SDK.
5. **Закрыть недоработки reka** (§6) и **430 подтверждённых гэпов** из
   `REKA_COMPARISON.md` в ходе миграции, а не отдельным проектом.
6. **Легко и компонуемо.** Composables собираются из behaviors и друг из друга,
   parts сливаются по определённым правилам (`mergeParts`).
7. **SSR в обоих entry** (§4.4): рендер на сервере и гидрация без mismatch.
8. **Типовой набор тестов на каждый компонент** (§9): логика, рендер, SSR, agent bridge,
   доступность, перф. Без него компонент не считается готовым.
9. **Максимум переиспользования соседних библиотек** (§3.0). Чего не хватает, сначала выносим
   в `@robonen/stdlib`, `@robonen/platform`, `@robonen/vue`, и только потом используем.

### Не цели

- Мультифреймворковость в духе UI SDK (React/Svelte/…). Мы остаёмся на Vue и
  используем его реактивность. Второй store и мост, как у UI SDK, не нужны.
- Стили и темы. Пакет остаётся headless.
- Переписывать работающее core-поведение «для красоты». Миграция переносит код в
  composables и сохраняет SSR-guards, mount/unmount и механику teleport/focus.

---

## 1. Исходная точка

| Что | Состояние |
|---|---|
| Компоненты | ~50 «классических» + канвас-семейство (timeline, curve-editor, crop, flow, …), 478 SFC, ~68k строк |
| Логика | В основном внутри SFC (`<script setup>`): `defineModel`, контекст через `useContextFactory` |
| Polymorphism | `Primitive` (`as`) + `as="template"` через `cloneVNode` (`core/primitive/Slot.ts`). **Только VDOM** |
| Infra-composables | Уже есть: `internal/{scale,spline,color,pointer-drag,snapping}`, `zoom-pan`, `utilities/{collection,roving-focus,dismissable-layer,focus-scope,presence}` |
| Паритет | `REKA_COMPARISON.md` (против reka 2.9.7): 11 reka-better, 39 better-with-gaps, 430 подтверждённых гэпов |
| Перф | `PERF_AUDIT.md` + bench-сьюты, `.bench-baseline.txt` |

**Жёсткие ограничения**, они остаются в силе (см. AGENTS.md и память):

- `core/primitive/` и `utils/getRawChildren.ts` настроены по бенчмаркам. Для VDOM-сборки
  они **используются как есть**. Для Vapor пишется отдельный `Primitive`, VDOM-версия не трогается.
- **Никакого `asChild`.** Режим слияния — `as="template"`.
- Зависимости: только `@robonen/*`. Никакого `@internationalized/date`, даты на нативном `Date`.
- DOM-элементы хранятся только в `shallowRef`/`useTemplateRef`, никогда в глубоком `ref`.
- `defineExpose` вызывается до `useForwardExpose`. `useEventListener` без статического `document`-target
  (SSR). Не деструктурировать props там, где идёт `v-bind`-passthrough или `toRefs`.
- Имена сторонних UI-библиотек не появляются в коде, комментариях, тестах и доках пакета (AGENTS.md §2).
  Совместимость протокола агента описывается как «стандартные инструменты snapshot/query/act», без названий.

---

## 2. Что берём у ориентиров и что нет

| | Берём | Не берём |
|---|---|---|
| **reka v3** | Headless composables на каждый компонент; change details с `cancel()`; «one component per part»; закрытые popups не рендерят portal; модалка не трогает `<body>`; transition-aware exits; detached triggers; Shadow DOM; `strictTemplates` | Composable, прикрученный к уже существующему SFC («одна derivation, два caller'а»); Vapor через вторую компиляцию **с текстовыми патчами** и раздельными контекстами; `@internationalized/date`/Temporal-зависимость |
| **UI SDK** | Протокол агента (`snapshot`/`query`/`act`, WebMCP `registerTools`, `data-agent-hidden/secret/confirm`, обязательный `allow`); `live`-атрибуты горячих путей мимо рендера; порядок событий «пользовательский обработчик → ядро, `defaultPrevented` останавливает»; size-budget на компонент | Собственный store вне Vue + мост подписок; schema-DSL `definePrimitive`; мультифреймворковость |

---

## 3. Архитектура

```
L4  core/agent/                          bridge: registry, snapshot/query/act, WebMCP, marks
L3  <category>/<name>/components/*.vue   тонкие SFC-оболочки (одна на part)      ← собираются VDOM + Vapor
L2  <category>/<name>/composables/       use<Name>: state + actions + parts + agent descriptor
L1  core/behaviors/, core/parts/, core/primitive/   focus, roving, typeahead, dismiss, scroll-lock, presence, popper, collection, form-control, …
L0  @robonen/platform/browsers, @robonen/vue (useContextFactory, useId, …), @robonen/stdlib
```

### 3.0. Переиспользование соседних библиотек

Принцип: **в primitives живёт только то, что специфично для headless UI-компонентов.** Всё
остальное берём из соседних пакетов монорепо, а если нужного там нет, сначала выносим туда
(со своими тестами и доками), и только потом используем.

Куда выносить:

| Что | Куда |
|---|---|
| Чистые алгоритмы и структуры без DOM и Vue (сравнение, геометрия, даты, поиск текста, стеки, кэши) | `@robonen/stdlib` |
| DOM- и платформенные алгоритмы без Vue (фокус, tabbable, порядок узлов, стили, hide-others, root-нода, Intl) | `@robonen/platform` (`browsers` / `multi`) |
| Общие Vue-composables, полезные вне UI-компонентов (модель значения, scroll lock, virtual list, keymap, формы) | `@robonen/vue` (toolkit) |
| UI-specific behaviors (roving, typeahead, list selection, dismiss-стек слоёв, popper, presence-обвязка) | `@robonen/primitives` `core/behaviors/` |
| Lint-правила и общие настройки сборки | `@robonen/eslint`, `@robonen/tsdown` |

Что уже есть и используется в плане:

| Нужда плана | Существующий код |
|---|---|
| Контекст, id, ref/expose | `@robonen/vue`: `useContextFactory`, `useId`, `useForwardExpose`, `useForwardProps`, `unrefElement`, `useCurrentElement` |
| Общие стеки, singleton-состояние | `@robonen/vue` `createSharedComposable`; `@robonen/stdlib` `Stack`, `PriorityQueue`, `LRUCache` |
| События, клавиши, dismiss | `@robonen/vue` `useEventListener` (SSR-safe форма), `onKeyStroke`, `useMagicKeys`, `useEscapeKey`, `useClickOutside`, `useCloseWatcher` |
| Фокус, модальность | `@robonen/platform/browsers` `focusScope`, `focusGuard`, `hideOthers`, `inputState`; `@robonen/vue` `useFocusGuard`, `useActiveElement` |
| Scroll lock | `@robonen/vue` `useScrollLock`, `useBodyScrollLock` (доводим до `scrollbar-gutter`, без мутаций body) |
| Presence и анимации | `@robonen/platform/browsers` `animationLifecycle`; `@robonen/stdlib` `StateMachine` / `@robonen/vue` `useStateMachine` |
| Измерения, позиционирование | `@robonen/vue` `useResizeObserver`, `useElementSize`, `useElementBounding`, `useIntersectionObserver`, `useMutationObserver` |
| Виртуализация | `@robonen/vue` `useVirtualList` (доводим: динамическая высота, группы) |
| Drag, жесты | `@robonen/vue` `useDraggable`, `usePointerSwipe`, `useDropZone`; primitives `internal/pointer-drag` |
| Формы: Field, Form, Repeater | `@robonen/vue` `useField`, `useForm`, `useFieldArray`, `useFormContext` |
| Маски: MaskedInput, PhoneInput | `@robonen/vue` `mask/`, `useMaskedInput`, `useMaskedField`; `@robonen/platform/multi` `intl` (`findPhoneCountry`, `flag`) |
| Ввод номера карты (новый компонент) | `@robonen/platform/multi` `card` (`findCardBrand`, `validate`) |
| Файлы | `@robonen/vue` `useFileDialog`, `useDropZone`, `useObjectUrl` |
| QR | `@robonen/encoding` |
| Сравнение значений, `by` | `@robonen/stdlib` `isEqual` |
| События bridge, change-подписки | `@robonen/stdlib` `PubSub`; `@robonen/vue` `createEventHook` |
| Медиа-предпочтения | `@robonen/vue` `usePreferredReducedMotion`, `usePreferredDark` |

Что выносим из primitives в соседние пакеты (фаза 1, до миграции компонентов):

Статус на 2026-12-01: ✅ сделано, ⏳ при постройке соответствующего behavior (выносим под реальную
потребность, не заранее), ↻ пересмотрено после чтения кода.

| | Сейчас в primitives | Куда | Зачем |
|---|---|---|---|
| ✅ | `internal/utils/geometry.ts` (`Point`, `Polygon`, point-in-polygon) | `@robonen/stdlib` `math/geometry` (`isPointInPolygon`, `Point`, `Polygon`) | чистая геометрия; локальный дубль `Point`/`Polygon` в `menus/menu/utils.ts` тоже убран |
| ✅ | 4 копии `wrapArray` (roving-focus, tree, listbox, select) | `@robonen/stdlib` `arrays/rotate` | дубль; `wrapArray` убран из публичного API roving-focus |
| ✅ | 4 копии typeahead-матчера `getNextMatch` (menu, tree, listbox, select) | `@robonen/stdlib` `text/findTypeaheadMatch` | дубль. Меню при наборе нескольких букв уходило с текущего пункта, хотя он подходил под префикс; теперь везде поведение по APG |
| ✅ ↻ | `internal/utils/useHideOthers.ts` | `@robonen/vue` `elements/useHideOthers` | не дубль: это Vue-обёртка над `hideOthers` из platform, ей место в toolkit. Попутно исправлено: без `immediate` уже заданный элемент не скрывал соседей |
| ✅ | `useControllable` + `ChangeDetails` (новые) | `@robonen/vue` `state/useControllable` | общий паттерн controlled/uncontrolled; запись в writable ref без `onChange` |
| ✅ | `useKeymap` (новый) | `@robonen/vue` `sensors/useKeymap` | разбор комбинаций, слияние карт, `Mod`, IME |
| ↻ | `utilities/focus-scope/*` | остаётся | не дубль: алгоритмы уже в `platform/browsers/focusScope`, в primitives только стек и Vue-обвязка |
| ↻ | `internal/utils/compare-values.ts` | остаётся до `useListSelection` | не дубль `isEqual`: это сравнение по `by` (ключ или функция), уйдёт в `useListSelection` |
| ⏳ | `utilities/config-provider/date-adapter.ts` | математика дат в `@robonen/stdlib` (новый `date/`), формат и локаль в `@robonen/platform/multi/intl` | при миграции дат |
| ⏳ | порядок узлов коллекции | `@robonen/platform/browsers/dom` | при `useCollection` в behaviors |
| ⏳ | root-нода, Shadow DOM-safe `contains` | `@robonen/platform/browsers/dom` | при первом behavior, которому это нужно (`getActiveElement` уже есть в platform) |
| ⏳ | `internal/{scale,spline,snapping}` | оценить для `@robonen/stdlib` `math` | чистая математика |
| ✅ | запрет VDOM-only импортов при написании кода (§4.5) | `@robonen/eslint`, фабрика `vapor({ files, ignores })` | в primitives globs берутся из `vapor.config.ts` (там же `VAPOR_COMPONENTS` и `VAPOR_OVERRIDES` для сборки и тестов); старый `utilities/collection/useCollection.ts` помечен VDOM-only до замены behavior'ом |
| ✅ | сборка VDOM + Vapor из одного исходника | `@robonen/tsdown` `vueDualBuild` | §4.1 |

Правило зависимостей: слой импортирует только нижние. L1 и L2 **не импортируют** VDOM-only
API (`h`, `cloneVNode`, `getCurrentInstance`, `Fragment`, `resolveComponent`). Это
проверяют eslint-правило и пост-билд проверка `dist/vapor` (§4.5).

### 3.1. L1 — behaviors

Переиспользуемые куски поведения. Это composables без UI, с одной ответственностью каждый.
Часть уже есть в `utilities/`, её переносим и выравниваем по контракту.

| Behavior | Откуда | Примечания |
|---|---|---|
| `useControllable` | новое, живёт в `@robonen/vue` | Единая модель controlled/uncontrolled (§3.3) |
| `useCollection` | ✅ `core/behaviors` (2026-12-02) | порядок страницы + кэш сортировки, ключ = значение, данные элемента (текст, id); legacy `utilities/collection` остаётся для старых компонентов |
| `useRovingFocus` | ✅ `core/behaviors` (2026-12-02) | физические направления в keymap, порядок страницы, disabled-skip, tab stop возвращается к `preferred`, когда фокус уходит |
| `useTypeahead` | ✅ `core/behaviors` (2026-12-02) на `findTypeaheadMatch` из stdlib | один на все списки |
| `useListSelection` | ✅ `core/behaviors` (2026-12-02) | single/multiple, `by`, toggle/replace, диапазоны; `max` — когда понадобится |
| `useDismissable` | ✅ `core/behaviors` (2026-12-02) | общий стек с legacy, слушатели только пока слой в странице, Escape к верхнему слою, порядок по вложенности |
| `useFocusScope` | ✅ `core/behaviors` (2026-12-02) поверх `platform/browsers` `focusScope` | общий стек с legacy, автофокус, trap, loop |
| `useScrollLock` | `@robonen/vue` `useScrollLock`/`useBodyScrollLock` (доводка там же) | `scrollbar-gutter`, без `pointer-events` на body, opt-out для меню и select |
| `usePresence` | ✅ `core/behaviors` (2026-12-02) | CSS animation **и** transition-aware exit, решение после рендера закрытого состояния, таймаут, если ничего не двигается |
| `usePopper` | `overlays/popper` | Позиционирование, collision fallback; ResizeObserver только пока открыт |
| `useFormControl` | новое | Hidden input, form reset → default, `name`/`required`/`form`, Field-интеграция |
| `useLabelling` | новое | Регистрация id для title/description/label → `aria-labelledby/-describedby` |
| `usePointerDrag` | `internal/pointer-drag` | Уже composable |
| `useDirection`, `useId` | config-provider, toolkit | ConfigProvider с fallback-дефолтом |

### 3.2. L2 — composable компонента: контракт

```ts
interface UseSwitchOptions<T> {
  modelValue?: MaybeRefOrGetter<T | undefined>   // controlled, если не undefined
  defaultValue?: T
  onChange?: (value: T, details: ChangeDetails<'press' | 'keyboard'>) => void
  onBeforeChange?: (value: T, details: ChangeDetails<…>) => void   // details.cancel()
  truthy?: MaybeRefOrGetter<T>
  falsy?: MaybeRefOrGetter<T>
  disabled?: MaybeRefOrGetter<boolean | undefined>
  required?: MaybeRefOrGetter<boolean | undefined>
  name?: MaybeRefOrGetter<string | undefined>
}

interface UseSwitchReturn<T> {
  // состояние: только readonly
  value: Readonly<Ref<T>>
  checked: Readonly<Ref<boolean>>
  disabled: Readonly<Ref<boolean>>
  // действия
  toggle: (details?: Partial<ChangeDetails>) => void
  setChecked: (checked: boolean, details?: Partial<ChangeDetails>) => void
  // части: биндинги для v-bind
  parts: { root: Part; thumb: Part; input: Part }
}
```

Правила:

1. **Опции** принимаются как `MaybeRefOrGetter` и читаются через `toValue` внутри `computed`.
   Composable не делает snapshot опций.
2. **Состояние наружу** только readonly: `computed`/`readonly(shallowRef)`. Пишется только через действия.
   Так закрывается проблема reka «состояние видно только через data-атрибуты» (§6).
3. **`Part`** — это `Readonly<Ref<PartBindings>>`, где `PartBindings` состоит из обычных атрибутов
   (`role`, `aria-*`, `data-*`, `id`, `tabindex`, …), обработчиков `on*` и функции `ref`
   для привязки элемента. Объект строится в `computed` и пересобирается только при изменении
   своих зависимостей.
4. **Ноль DOM-чтений в setup.** Всё, что требует элемента, выполняется после привязки через `ref` part'а
   (элемент лежит в `shallowRef`). Это нужно для SSR и для гидрации без mismatch.
5. **Горячие атрибуты** (подсветка при навигации, позиция при drag) выносятся в `live`-канал:
   composable пишет их прямо в привязанный элемент (`watch(..., { flush: 'sync' })` или RAF-батч)
   и не пересобирает `PartBindings`. Список live-атрибутов перечислен в части явно.
6. **Клавиатура** настраивается через `keymap?: Partial<Record<KeyCombo, Action | null>>`,
   который сливается с дефолтной картой APG. `null` выключает клавишу.
7. **Значения** могут быть любыми (`T`), сравнение идёт через `by?: (a, b) => boolean` (дефолт `Object.is`).
   `boolean`, `null` и объекты являются валидными значениями.
8. **Agent descriptor**: каждый L2 вызывает `useAgentDescriptor(...)` (§5). Если bridge не
   установлен, это no-op.

### 3.3. `useControllable` — модель

Здесь сохраняем урок из прошлых проходов (память `primitives-docs`): паттерн
`get: v => v ?? local` читает устаревший controlled-prop посреди синхронной серии
событий (вставка, несколько keydown без `nextTick`) и затирает свежие записи.

- Источник истины — **внутренний `shallowRef`**, синхронный.
- Внешнее значение `watch(() => toValue(modelValue), v => internal = v, { flush: 'sync' })`;
  `undefined` означает uncontrolled.
- `set(next, details)` выполняет по порядку: `onBeforeChange` (можно отменить) → запись internal → `onChange`.
  В оболочке это превращается в `emit('update:modelValue')`.
- `ChangeDetails = { reason, event?, source: 'user' | 'agent' | 'api', cancel(), isCanceled }`.
  `source: 'agent'` ставит bridge, и приложение отличает действия агента от действий пользователя.
- В SFC-оболочке **не используем `defineModel` как источник истины**. Prop `modelValue`
  и emit передаются в `useControllable`. Тогда поведение composable и компонента идентично.

### 3.4. Композиция: `mergeParts`

Один элемент может нести несколько behaviors, например кнопку-toggle с tooltip.
В reka на этом месте конфликт `data-state` (unovue/reka-ui#1407).

`mergeParts(a, b, …)` / `v-bind="merge(toggle.root, tooltip.trigger)"`:

| Ключ | Правило |
|---|---|
| `on*` | Цепочка в порядке аргументов. Если обработчик вызвал `preventDefault()`, следующие не вызываются |
| `class`, `style` | Конкатенация и слияние |
| `aria-labelledby/-describedby/-controls/-owns` | Объединение id-списков |
| `id` | Первый выигрывает, dev-warning при конфликте |
| `ref` | Все ref-функции вызываются |
| `data-state` | Принадлежит **первому** part'у. Вторичные behaviors всегда дублируют своё состояние в namespaced `data-<behavior>-state` (например `data-tooltip-state`), так что конфликт невозможен |
| прочие | Последний выигрывает, dev-warning |

Пользовательские атрибуты на элементе в шаблоне идут после `v-bind` и потому побеждают.
Пользовательский `@click` вызывается до обработчика part'а, если стоит раньше в `mergeParts(user, part)`.
Рекомендуемый порядок документируем.

Composables компонентов собираются так же:
`useCombobox = useListbox + usePopover + useTextInput + useTypeahead`,
`useDatePicker = useDateField + usePopover + useCalendar`. Это обычные вызовы, без наследования.

### 3.5. L3 — компоненты

- **Один SFC на part.** Каждый SFC вызывает `inject` контекста и `v-bind` своего part'а на `Primitive`.
  Логики в нём нет.
- Root создаёт composable и кладёт его возврат в контекст (`useContextFactory`). Контекст и есть
  `UseXReturn`, поэтому части получают ровно то, что получил бы пользователь composable.
- `as`: в VDOM рендер идёт через существующий `Primitive`, в Vapor через `<component :is>` (`createDynamicComponent`).
- **`as="template"`** (решение после spike, §10 #2):
  1. **Scoped-slot props — каноническая и единственная портируемая форма.**
     `<SwitchRoot as="template" v-slot="{ props }"><MyButton v-bind="props" :ref="props.ref" /></SwitchRoot>`.
     Работает одинаково в VDOM и Vapor, порядок атрибутов определяет пользователь. Доки и демо пишутся в ней.
  2. **Авто-слияние — только в VDOM entry.** `<SwitchRoot as="template"><button class="x" /></SwitchRoot>`.
     В Vapor entry его нет (гейты DX и SSR не пройдены, §4.3.1): `as="template"` рендерит слот напрямую,
     и dev-проверка после mount предупреждает, если элемент part'а не найден («в Vapor нужен `v-bind="props"`»).

  Правила VDOM-слияния (их подтвердил spike):
  - Реализуется **отдельным компонентом `TemplateMerge`** в оболочках. `Primitive` и `renderSlotChild`
    не трогаем (они настроены по бенчмаркам) и для `as="template"` оболочек их не используем: у них
    другой приоритет (атрибуты ядра побеждают атрибуты ребёнка).
  - Атрибуты ребёнка побеждают, `class`/`style` сливаются, обработчик ребёнка вызывается первым, ядро
    пропускается при `defaultPrevented`, `ref` part'а добавляется к ref ребёнка.
  - **Детерминированно:** слияние выполняется всегда, без определения «прочитан ли `props`»
    (чтение расходится между сервером и клиентом и ломает гидрацию). Scoped-форма в VDOM безопасна
    за счёт дедупликации: одинаковые значения и обработчики (та же ссылка из `v-bind="props"`)
    не дублируются.
  - Цена: в VDOM scoped-форма тоже проходит через слияние, а это +23% mount и +33% update против
    прямого рендера слота (§4.3.1). Для больших списков в доках рекомендуем composable напрямую.
  - Ограничение Vue 3.6: внутри Vapor-родителя на сервере слот непрозрачен (`VaporSlot`), так что
    VDOM-слияние в смешанном приложении (VDOM-компонент из primitives внутри Vapor-компонента
    пользователя) при SSR не применит атрибуты. Dev-warning на сервере и строка в доках.

Тогда пользователь выбирает уровень абстракции без смены модели:

```vue
<!-- 1. только composable: свой элемент, работает в Vapor и VDOM -->
<script setup lang="ts" vapor>
const { parts: { root, thumb } } = useSwitch({ modelValue: enabled, onChange: v => (enabled.value = v) })
</script>
<template>
  <!-- ref отдельно: в Vapor ключ `ref` внутри v-bind-объекта игнорируется (§4.3.1) -->
  <button v-bind="root" :ref="root.ref"><span v-bind="thumb" /></button>
</template>

<!-- 2. компоненты -->
<SwitchRoot v-model="enabled"><SwitchThumb /></SwitchRoot>

<!-- 3. компонент + свой элемент -->
<SwitchRoot v-model="enabled" as="template" v-slot="{ props }">
  <MyButton v-bind="props"><SwitchThumb /></MyButton>
</SwitchRoot>
```

`parts` возвращаются плоским объектом ref'ов, чтобы после деструктуризации шаблон
разворачивал их на верхнем уровне (`v-bind="root"`, а не `root.value`).

---

## 4. Vapor

### 4.1. Стратегия: один исходник, две сборки, общий runtime-слой

**Реализовано (2026-12-01): `vueDualBuild` в `@robonen/tsdown`**, подключён в `vue/primitives/tsdown.config.ts`.

```
одна rolldown-сборка, три графа SFC:
  X.vue                    → VDOM (компилятор Vue 3.5 из репо)       → dist/<cat>/<comp>/
  X.__vapor__.vue (вирт.)  → Vapor client (vue-vapor = vue@3.6 RC)   → dist/vapor/<cat>/<comp>/
  X.__vapor-ssr__.vue      → Vapor SSR (ssr: true)                   → dist/vapor-ssr/<cat>/<comp>/
TS-модули, которые не тянут .vue и overrides даже транзитивно (composables, контексты) → общие чанки
TS-модули, которые тянут .vue/override → копия на режим (`?vapor`, `?vapor-ssr`)
overrides: core/primitive/index.ts → core/primitive/vapor/index.ts, core/parts/TemplateMerge.ts → core/parts/vapor/TemplateMerge.ts
```

- Виртуальные копии SFC лежат рядом с исходником, поэтому относительные импорты и вывод типов
  в `defineProps<…>` работают без изменений. Суффиксы не протекают в `__name` и в `ssrContext.modules`.
- Проверка в `generateBundle`: замыкание чанков каждого **клиентского** Vapor-входа не импортирует
  VDOM-only API из `vue` (`h`, `cloneVNode`, `createVNode`, `getCurrentInstance`, `renderSlot`, `withCtx`, …).
  Иначе сборка падает со списком «вход → чанк: API». Для SSR-входов проверки нет: серверный рендер
  законно использует эти хелперы.
- `vue/server-renderer` всегда внешний, как и `vue`.
- Типы Vapor-входов — `.d.mts`, реэкспортирующие типы VDOM-входа. Сам dts-плагин работает только по VDOM-входам.
- В Vapor попадают только папки из `VAPOR_COMPONENTS`. Сейчас это `core/primitive` и `forms/switch`; остальные
  добавляются по мере миграции.
- `package.json` (только ESM): `"./vapor"` и `"./vapor/*"` с условиями `types` → `browser` (dist/vapor) →
  `node` (dist/vapor-ssr) → `default` (dist/vapor). Серверные рендереры резолвят `node` без `browser`
  и получают SSR-сборку.
- Проверено:
  - тест фикстуры в `configs/tsdown/test` (5 тестов): три режима, общий контекст в одном чанке, d.ts,
    VDOM-only компонент вне списка, падение на `h` в Vapor-входе, утечка через TS-барел, импортирующий override;
  - собранный `dist` primitives на Vue 3.6 RC: SSR через условие `node` и гидрация клиентским
    `dist/vapor` без mismatch, интерактивно.
- `@robonen/primitives` — VDOM entry, `@robonen/primitives/vapor` — Vapor entry.
  Subpath на компонент сохраняется: `@robonen/primitives/vapor/forms/switch`.
- L1, L2 и контексты лежат в **общем модуле**, который импортируют оба entry. Поэтому
  `useContextFactory`-ключи одни и те же, и VDOM- и Vapor-части одного компонента можно смешивать
  в приложении с `vaporInteropPlugin`. У reka контексты раздельные.
- Отличаются между сборками только `Primitive`, обёртка `Teleport`/`Presence`, если ей нужен VNode-доступ,
  и `TemplateMerge`: в VDOM он сливает атрибуты (§3.5), в Vapor рендерит слот напрямую и делает dev-проверку.
  Всё остальное — тот же SFC.
- **Текстовых трансформов исходников нет.** reka патчит `src/` регэкспами и сверяет счётчики,
  у нас SFC и так не используют VDOM-API. Override делается на уровне модулей (alias).

### 4.2. Правила для SFC-оболочек, чтобы они компилировались в Vapor

- Без `h`, `cloneVNode`, `getCurrentInstance`, `defineAsyncComponent` и чтения VNode в `<script>`.
- Без `v-show` на компонентах, только на элементах.
- Элемент берётся через `ref` part'а, а не через `$el` или `currentElement` из VNode.
- Ref и expose следуют контракту «element-first»: `defineExpose({ element })`, где `element` — `shallowRef`.
  Отдельный путь `useForwardExpose` для Vapor (у Vapor нет публичного API для поиска root-элемента).

### 4.3. Spike (фаза 0), проверить до старта миграции

Проверяем на `vue@3.6.0-rc.17` и фиксируем результат в этом файле:

1. `v-bind="obj"` с `on*`-ключами и функцией `ref` на нативном элементе в Vapor:
   вешаются ли события, вызывается ли ref, как устроен diff при пересборке объекта.
2. `<component :is="as">` в Vapor с атрибутами и слотами.
3. `Teleport` и `Transition` в Vapor (popups, presence).
4. **Vapor SSR и гидрация в 3.6.** SSR обязателен (§4.4). Если Vue 3.6 это умеет, composables готовы,
   потому что в setup нет DOM-чтений. Если не умеет, это блокер, и решение принимается до фазы 1.
5. VDOM SSR на прототипе: `renderToString` в Node + гидрация `useSwitch`, `SwitchRoot` и открытого по
   умолчанию диалога без warning'ов. Это проверка самого контракта L2 (нет DOM-чтений в setup).
6. Авто-слияние `as="template"` в Vapor: какой минимум внутренностей нужен (у reka это
   `currentInstance`, `block`, `fragment.u`). Все внутренности держим в одном модуле `internals.ts`
   с проверкой версии при импорте. **Авто-слияние остаётся** (в обоих entry), только если проходит оба гейта:
   - **Перф.** Бенч mount, update и unmount на 100/1000 экземплярах: авто-слияние против формы со scoped-slot
     `props` и против `as="button"`. Допуск: не больше **+10%** к форме со scoped-slot `props`,
     ноль лишних аллокаций на update, когда биндинги не менялись. В VDOM текущий `cloneVNode`-путь уже
     в бенчах (`Primitive.bench.ts`), его не трогаем.
   - **DX.** Одинаковый приоритет атрибутов в VDOM и Vapor (атрибуты пользователя на ребёнке побеждают,
     `class`/`style` сливаются, оба обработчика вызываются). Работает при `v-if` и динамическом корне
     слота. Атрибут, появившийся на ребёнке после mount, тоже побеждает (у reka в Vapor он проигрывает).
     Типы проходят `strictTemplates`, никаких `@vue-expect-error`.

   Если любой гейт не проходит, авто-слияния нет, остаётся одна форма со scoped-slot `props`
   (dev-warning, если `as="template"` используется без чтения `props`).
7. Custom directive API в Vapor как запасной канал привязки (`v-part`), если (1) не покрывает `ref`.

### 4.3.1. Результаты spike (2026-12-01)

Стенд: `vue@3.6.0-rc.17`, `@vitejs/plugin-vue@6.0.11` (`features.vapor: true`), `vitest@5.1.2`
(Node + Chromium headless). Прототип: `useControllable`, `definePart`/`mergeParts`, заглушка agent-реестра,
`useSwitch`, оболочки `SwitchRoot`/`SwitchThumb`, два `Primitive` (VDOM-функциональный и Vapor-SFC).
Итог: VDOM 22/22 (2 SSR + 20 в браузере), Vapor 17/22. Все 5 падений Vapor относятся к авто-слиянию:
сама обёртка слияния, scoped-форма, пропущенная через неё, и страница, где она есть. Scoped-форма без
обёртки проходит.

| # | Вопрос | Результат |
|---|---|---|
| — | Один исходник, две сборки | **Да.** `features.vapor: true` компилирует те же `<script setup>` SFC в Vapor без единой правки исходника |
| 1 | `v-bind="obj"` в Vapor | `on*` вешаются, diff при пересборке объекта работает (`setDynamicProps`). **`ref` в объекте игнорируется** (зарезервированный ключ, в VDOM работает). Решение: `ref` передаётся отдельно, `:ref="root.ref"`; так работает в обоих режимах |
| 2 | `<component :is>` в Vapor | Работает с `v-bind`, слотами и функциональным `:ref` |
| 3 | `Teleport` в Vapor | Работает (монтирование и снятие). `Transition` **не проверен** |
| 4 | **Vapor SSR и гидрация** | **Работает.** `renderToString` + `createVaporSSRApp`: composable со своим элементом, компонент с `v-model` и `name`-input, форма со scoped-slot `props` — без mismatch, после гидрации интерактивны. **Блокера нет** |
| 5 | VDOM SSR | Работает, в Node без DOM-глобалов; гидрация чистая во всех формах, включая авто-слияние |
| 6 | Авто-слияние | **Не проходит гейты**, подробности ниже |
| 7 | Директива как канал привязки | Не нужна: `:ref` покрывает задачу. У Vapor другая сигнатура директив (`(el, getter) => cleanup`), общая директива потребовала бы хака с двумя сигнатурами |

Также проверено и работает в обоих режимах:
- `provide`/`inject` в Vapor setup (контекст оболочек и agent-реестр);
- `useControllable`: отмена через `onBeforeChange`, откат controlled-значения, если родитель его не принял;
- agent descriptor из composable: агент видит и компонент, и голый composable, `act` идёт через модель
  с `source: 'agent'`; без реестра ничего не регистрируется. Порядок регистрации совпадает с порядком setup,
  а не с документом, поэтому `snapshot` обязан сортировать по позиции в DOM;
- `mergeParts`: цепочка обработчиков с остановкой на `preventDefault`, `data-state` у первого part'а.

**Авто-слияние `as="template"`:**

| Гейт | VDOM | Vapor |
|---|---|---|
| Атрибуты ребёнка побеждают, `class` сливается | да | да (снимок при mount) |
| Обработчик ребёнка первым, `preventDefault` останавливает ядро | да | **нет**: делегированные Vapor-события срабатывают на document позже прямого listener'а ядра |
| Смена корня слота через `v-if` | да | **нет** без внутренних хуков фрагмента (`fragment.u`) |
| Атрибут, появившийся у ребёнка после mount | да | да |
| SSR: атрибуты ядра в серверном HTML, гидрация без mismatch | да, если merge детерминированный (дедуп по идентичности вместо «прочитан ли `props`»: чтение на сервере и клиенте расходится) | **нет**: на сервере слоты Vapor-родителя приходят непрозрачным `VaporSlot`-узлом, слить в них атрибуты нельзя; рукописный Vapor-компонент даёт другие маркеры гидрации |
| Внутренности Vue | нет | нужны (`block`, `nodes`, хуки фрагментов) |
| **Перф** против scoped-slot (медиана 9 прогонов, 1000 экз.) | mount **+23%**, update **+33%** | mount **+41%**, update **+39%** |

Бенчмарк целиком, мс (mount / update / unmount, 1000 свитчей):

| Вариант | VDOM | Vapor |
|---|---|---|
| scoped-slot `props`, слот без обёртки | **22.1 / 7.2 / 1.1** | **14.0 / 4.1 / 1.0** |
| свой элемент через `Primitive` (`as="button"`) | 28.2 / 13.2 / 1.5 | 22.9 / 7.5 / 2.1 |
| авто-слияние | 27.1 / 9.6 / 1.5 | 19.7 / 5.7 / 1.4 |

Выводы:

1. **Авто-слияние не проходит гейт перфа ни в одном режиме, а в Vapor не проходит и DX/SSR.**
   Рекомендация была убрать его совсем. **Решение: оставить в VDOM entry**, в Vapor только scoped-форма
   (§3.5, §10 #2).
2. **Дополнительный компонент на part стоит дорого**: `Primitive` даёт +28% mount в VDOM и +64% в Vapor
   против прямого рендера. В фазе 1 оболочки рендерят дефолтный тег напрямую
   (`<button v-bind="root" :ref="root.ref">`), а `Primitive`/`<component :is>` берут только при заданном `as`.
   Подтвердить бенчем на пилоте.
3. **Vapor entry требует своей SSR-сборки.** Маркеры гидрации у Vapor свои (`<!--[0-->`, `<!--[1-->`),
   так что сервер рендерит те же SFC, скомпилированные с `features.vapor`.
4. **Gotcha Vue 3.6 SSR:** если родитель скомпилирован в Vapor, его слоты на сервере оборачиваются
   в `VaporSlot`, и любой код, который ходит по VNode слота (`getRawChildren`, `renderSlotChild`), на сервере
   ничего не видит. Для VDOM-приложений это не меняется.
5. **Gotcha инфраструктуры тестов:** VDOM- и Vapor-проекты в одном процессе vitest делят кэш компиляции
   plugin-vue, и часть VDOM-фикстур получает флаг `__vapor`. Тестовый kit запускает каждый режим
   отдельным процессом.

Не покрыто spike'ом (переносится в пилот фазы 2): `Transition`/presence в Vapor, `KeepAlive`,
Teleport при SSR, ноль аллокаций на пустом update, axe, полноценный протокол агента.

Код spike'а лежит вне репозитория, во временной папке сессии.

### 4.4. SSR (обязательно в обоих entry)

Требования к каждому компоненту и composable:

- `renderToString` в Node без DOM-глобалов: ни одного обращения к `window`/`document` вне
  `onMounted`, effect'ов с привязанным элементом или getter-формы `useEventListener`.
- Гидрация без mismatch-warning'ов. id стабильны (`useId` из toolkit), начальные `data-state`,
  `aria-*` и `hidden` совпадают на сервере и клиенте.
- Закрытые popups на сервере не рендерят ничего. Открытые по умолчанию (`defaultOpen`) рендерят
  контент через SSR-teleport Vue, и гидрация не ломает фокус и scroll lock (их включает только клиент).
- Hidden form inputs рендерятся на сервере, чтобы форма работала до гидрации.
- Agent bridge на сервере не создаётся, descriptors на сервере no-op.

**Vapor SSR.** Требование то же. Spike §4.3(4) проверяет, умеет ли Vue 3.6 серверный рендер
и гидрацию Vapor-компонентов. Если умеет, гоняем тот же SSR-сьют на Vapor entry. Если в 3.6 этого нет,
это блокер требования, и решение (ждать Vue, client-only Vapor entry или другой путь) возвращается
на обсуждение до фазы 1.

### 4.5. Гарантии в CI

- `eslint`: запрет VDOM-only импортов из `vue` в `src/core/**`, composables, `vapor/**` и SFC/спеках компонентов
  из `VAPOR_COMPONENTS` (кроме VDOM-оригиналов overrides: `core/primitive/{Primitive,Slot}.ts`).
- Пост-билд проверка: `dist/vapor/**` не импортирует `h`, `cloneVNode`, `createVNode`, `getCurrentInstance`.
- **Типовой набор тестов** на каждый компонент (§9) во всех режимах рендера.
- Peer: `vue ^3.5` для VDOM entry, `vue >=3.6` (optional peer) для Vapor entry, с проверкой версии при импорте.

---

## 5. Agent bridge

### 5.1. Протокол

Совместим с UI SDK (`@ui-sdk/core/agent`) и `reka-ui/agent`: те же имена инструментов,
входы, выходы и описания. Агенты и skills, написанные под них, работают у нас без изменений.

- `createAgent({ allow })`: `allow` обязателен, решает по каждому шагу и может вернуть promise.
- `snapshot()`: компоненты на странице с `ref`, `component`, `label`, `row`, `section`, значением,
  `items`/`more`, `buttons`, `text`, `pending`/`error`, `confirm`, `offPage`.
- `query({ within?, text? })` дочитывает длинные списки (items за пределами snapshot).
- `act(steps[])`: batch шагов (`set`, `toggle`, `select`, `open`, `press`, …) за **один вызов**.
- `registerTools(agent, { allow })` регистрирует инструменты в WebMCP (`document.modelContext.registerTool`),
  если браузер его поддерживает, иначе это no-op.
- Разметка приложения: `data-agent-hidden` (агент не видит), `data-agent-secret` (видно только,
  заполнено ли поле; пароли, карты и OTP секретны всегда), `data-agent-confirm="…"` (шаг требует человека).
- Плагин `AgentPlugin` для `app.use(...)` и `useAgent()` для доступа из компонентов.

### 5.2. Реализация: регистрация из L2

- `useAgentDescriptor({ kind, label, state: () => ({…}), items?, actions: { set, toggle, … } })`
  вызывается внутри каждого `use<Name>()`. Без установленного bridge `inject` возвращает `null`,
  и ничего не создаётся: ни effect, ни подписки.
- Регистрация идёт из composable, а не из SFC, поэтому bridge видит компоненты **в Vapor**,
  **без компонентов** (composable + свои элементы) и в VDOM одинаково. У reka bridge не видит Vapor.
- Действия агента идут через те же `actions` composable'а с `details.source = 'agent'`,
  то есть через ту же валидацию, `disabled` и `onBeforeChange`, что и действия пользователя.
- Label, row и section вычисляются из DOM привязанного элемента лениво, только в `snapshot`.
- Нативные поля и кнопки, не являющиеся нашими компонентами, bridge находит сам, как UI SDK и reka.
- Порталы: контент, перенесённый `Teleport`, сопоставляется с владельцем через контекст, а не через DOM.

### 5.3. Проверка

- Contract-тесты: JSON Schema наших инструментов совпадает со схемой UI SDK.
- Бенчмарк «settings screen» по образцу `vercel-labs/ui/benchmarks/agent`: три таба, 24 участника
  с меню, confirm-диалог, аккордеон свитчей. Цель — 2 tool calls и порядка 2k текста против ~17 calls
  и ~40k текста через accessibility-дерево.
- Тест в Vapor и в режиме «только composable».

### 5.4. Ядро: статус (2026-12-01)

Реализовано в `src/core/agent/` (entry `@robonen/primitives/agent`, один для VDOM и Vapor: чистый TS, общий чанк):

- `useAgentDescriptor(descriptor)`. Composable описывает себя полями `kind`, `element()`, `state()`,
  `actions`, `items?()`, `disabled?()`, `secret?` и `owns?()`. Без установленного агента и на сервере
  это `inject` → `null` и больше ничего.
- `createAgent(options)` возвращает `Agent`, который сам является Vue-плагином: подключение — `app.use(agent)`.
  Есть и `AgentPlugin` (форма с опциями и `webmcp`) и `useAgent()`.
  Контексты сделаны через `useContextFactory`, как требует AGENTS.md.
- `snapshot` / `query` / `act` / `subscribe` / `destroy`:
  - нативные `input`/`textarea`/`select`/`button` вне зарегистрированных компонентов описываются автоматически;
  - порядок — по документу, ref стабильны, и тот же ref возвращается компоненту, который ушёл и вернулся;
  - ушедшие компоненты показываются с `offPage: true` и последним состоянием;
  - ref шага разрешается по ref, label, тексту ряда, kind или пути секций (`"Marketing > Email"`);
    при неоднозначности — ошибка со списком кандидатов;
  - `setValue` принимает label item'а; `press` с текстом нажимает кнопку внутри компонента;
  - `expect` проверяет значение, label item'а или текст ряда;
  - после шага проверяется, что изменение применилось. Отказ в `onBeforeChange` или controlled-откат
    дают ошибку «didn't change»;
  - `act` возвращает изменения по каждому шагу, появившиеся компоненты и значения всех полей.
- Пометки: `data-agent-hidden`, `data-agent-secret` (а также `password`, `cc-*`, `one-time-code`),
  `data-agent-confirm`. Без `allow` шаг с confirm падает с «Needs a person». Компоненты с `inert` или
  `aria-hidden` (за модалкой) отмечаются `disabled`.
- `subscribe` сообщает источник изменения: `agent` / `mouse` / `touch` / `pen` / `keyboard` / `programmatic`.
- `registerTools(agent, { allow })` регистрирует инструменты в WebMCP; `allow` обязателен и
  складывается с `allow` самого агента.
- Имена, входные схемы и форма ответов совпадают с общим протоколом snapshot/query/act.
  **Тексты описаний инструментов написаны свои**: у UI SDK они лицензированы (Apache-2.0)
  и потребовали бы чужой NOTICE-шапки и имени библиотеки в коде (AGENTS.md §2). Для совместимости
  важны имена, схемы и ответы, а не формулировки.
- Вынесено в `@robonen/platform/browsers`: `getAccessibleName` (accname для типовых случаев,
  Shadow DOM-safe) и `getVisibleText`.
- Тесты: 27 (`src/core/agent/__test__`) на фикстурах в стиле L2 (`useControllable` + `definePart` + `useAgentDescriptor`).

Не сделано, переносится:
- открытие свёрнутого перед шагом (меню, вкладка, секция): нужны реальные L2 меню, tabs и accordion,
  это фаза 3;
- `open` в ответе `act`;
- contract-тест схем против эталона и бенчмарк settings screen — фаза 4;
- прогон агента на Vapor-компонентах — вместе с тестовым kit (механика inject в Vapor уже подтверждена spike'ом).

---

## 6. Недоработки reka, которые закрываем

Issue-номера относятся к `unovue/reka-ui` (открытые на 2026-12-01, всего 159).

| Проблема reka | Как решаем |
|---|---|
| Состояние доступно только через data-атрибуты (#1549) | Readonly-состояние и действия в возврате composable |
| Нельзя настроить клавиатуру (#1870, #909, #1576) | `keymap` в каждом composable с навигацией |
| Boolean и произвольные значения как value (#1805), Select API не как у Combobox (#2484) | `useListSelection` с `T` и `by` для всех списков, один API у select/combobox/listbox |
| `@internationalized/date` (#1937, #1676, #1641), в v3 переход на Temporal | Нативный `Date` (наше правило) за интерфейсом `DateAdapter`; Temporal-адаптер позже, опционально, без зависимости |
| `pointer-events: none` на body, reflow и лок скролла (#1540, #786, #1670, #1923) | `useScrollLock` на `scrollbar-gutter`, модальность через `inert`/aria-hide соседей, без мутаций body; лок у меню и select отключаемый |
| Закрытый `SelectContent` всё равно рендерится (#1985) | Закрытые popups не рендерят portal и не создают presence (как в reka v3, у нас по умолчанию) |
| Лаги с Vue Devtools (#1974) | Никакой глубокой реактивности на DOM и больших коллекциях: `shallowRef`, `markRaw`; bench-гейты |
| Shadow DOM (#1667) | Все DOM-хелперы считают от `getRootNode()`; focus-guards и dismiss-стек на root |
| Hydration mismatch в Tabs (#1845) | Ноль DOM-чтений в setup, SSR-стабильные id; SSR-тесты гидрации в CI |
| Barrel-файлы и tree-shaking (#2595, #808) | Subpath на компонент (уже есть), без side-effects, внутренние модули не реэкспортируются из корня |
| Виртуализация с динамической высотой (#1692, #1885) | `useVirtualList` в behaviors с измерением через ResizeObserver; поддержка групп |
| `strictTemplates` (#2875) | Типизированные `PrimitiveAttributes` (уже есть), типы `Part` в публичных типах |
| Конфликт Tooltip + Toggle на одном элементе (#1407) | `mergeParts` и namespaced `data-<behavior>-state` (§3.4) |
| Tooltip только по hover (#2432), тайминги NavigationMenu (#1578) | Опции триггеров (`openOn: 'hover' \| 'focus' \| …`), тайминги в опциях |
| `preventDefault` в pointerdown ломает Tabs и Resizable (#847) | Обработчики ядра проверяют `defaultPrevented` и только его. Порядок «пользователь → ядро» |
| NumberField не обновляется при вводе (#1720, #2103), проблемы на iOS (#2200) | `commitOn: 'input' \| 'blur'`; pointer-события вместо click для stepper-кнопок |
| FocusScope не всегда возвращает фокус (#2211) | Стек фокуса с проверкой «элемент ещё в документе и фокусируем», fallback-цепочка |
| Vapor: нет SSR, частичное покрытие, раздельные контексты, нет bridge в Vapor | §4 и §5: полное покрытие, общие контексты, bridge из composables |
| Vapor через текстовые патчи исходников + внутренности Vue | Module override только для `Primitive`; внутренности Vue только в опциональном авто-слиянии |
| Нет TimePicker (#2440, #1451), Phone/форматированного ввода (#1841, #1463), editable combobox (#1159) | Новые компоненты, см. §7.3 |

Вдобавок закрываем **430 гэпов из `REKA_COMPARISON.md`**: при миграции каждого компонента
его раздел в сравнении служит чек-листом приёмки.

---

## 7. Компоненты

### 7.1. Миграция существующих (по категориям)

| Категория | Компоненты |
|---|---|
| forms | checkbox, editable, label, number-field, pin-input, radio-group, slider, stepper, switch, tags-input, toggle, toggle-group |
| disclosure | accordion, collapsible, tabs |
| overlays | alert-dialog, dialog, drawer, hover-card, popover, popper, tooltip |
| menus | command, context-menu, dropdown-menu, menu, menubar, navigation-menu, toolbar |
| selection | combobox, listbox, select |
| navigation | pagination, tree |
| display | aspect-ratio, avatar, calendar, date-picker, progress, qr-code, scroll-area, separator |
| feedback | toast |
| color | alpha-slider, color-area, color-field, hue-slider |
| canvas | angle-dial, canvas-stage, compare-slider, crop, curve-editor, flow, gradient-editor, histogram, keyframe-track, levels, time-ruler, timeline, transform-box, waveform, zoom-pan |

Канвас-семейство и flow уже держатся на infra-composables. Для них работа в основном сводится к выделению
`use<Name>` и parts. Сохраняем load-bearing решения flow: один transform-слой, `will-change` только
во время взаимодействия, синхронные drag-listeners.

### 7.2. Паритет с reka 2.12 / v3: чего у нас нет

Autocomplete, Carousel, ColorPicker, ColorSwatch и ColorSwatchPicker, DateField, DateRangeField,
DateRangePicker, RangeCalendar, TimeField, TimeRangeField, **Field + Form**, Rating, SliderArea,
Splitter, TagGroup. Плюс фичи v3: detached triggers (`createHandle()`), nested dialogs style hook,
parent checkbox, `unmountOnHide`, toast manager.

### 7.3. Свои компоненты сверх reka

- **MaskedInput / PhoneInput / FormattedNumber** на маск-движке из `@robonen/vue` (toolkit forms `mask/`,
  `useMaskedInput`). Закрывает reka #1841 и #1463.
- **TimePicker / TimeRangePicker** (reka #2440, #1451).
- **Editable combobox** с созданием опции из ввода (reka #1159).
- **Sortable list / drag-and-drop** как behavior + компонент с клавиатурной перестановкой по APG.
- **VirtualList** как самостоятельный primitive, а не только внутри listbox, scroll-area и tree.
- **FileDrop / FileInput** с drag-зоной, `accept`-валидацией, form-интеграцией.
- **Repeater** для Form: массивы полей с add/remove/reorder (reka #2202).
- Канвас-семейство и flow: у reka аналогов нет.

---

## 8. Фазы

Каждая фаза закрывается зелёными тестами всех трёх режимов, линтом, сборкой обоих entry
и бенчмарками без регрессий против `.bench-baseline.txt`.

**Фаза 0. Spike и решения.**
Пункты §4.3 на `vue@3.6.0-rc.17`, включая Vapor SSR. Прототип `useSwitch` + `SwitchRoot/Thumb`
в обеих сборках с SSR. Решения по открытым вопросам §10. Выход: обновлённый §4 этого файла.

**Фаза 1. Фундамент.** Статус на 2026-12-02: ✅ вынос в соседние пакеты (кроме ⏳-пунктов §3.0), ✅ parts +
`mergeParts` + `TemplateMerge`, ✅ ядро agent bridge, ✅ сборка VDOM + Vapor (ESM-only), ✅ тестовый kit
и бенчмарки на Vitest 5, ✅ CI-гарантии (lint-пресет `vapor`, проверка сборки, типовой набор),
✅ переписан `AGENTS.md`. Осталось: behaviors в `core/behaviors/` (их удобнее делать вместе с пилотом)
и генератор доков для composables.
- **Вынос в соседние пакеты** по таблице §3.0, со своими тестами и доками в каждом пакете:
  `stdlib` (геометрия, даты, текст), `platform/browsers` (порядок узлов, root-нода, focus scope),
  `@robonen/vue` (`useControllable`, `useKeymap`, доводка `useScrollLock` и `useVirtualList`),
  `@robonen/eslint` (пресет `vapor`), `@robonen/tsdown` (dual-build).
- `ChangeDetails`, `Part`/`PartBindings`, `mergeParts`, live-канал.
- Перенос behaviors в `core/behaviors/` под контракт §3.1, поверх вынесенного.
- Ядро **agent bridge** (registry, `useAgentDescriptor`, snapshot/query/act, WebMCP, plugin), чтобы
  группа тестов 4 работала с первого компонента.
- Сборка: tsdown-матрица `vdom` + `vapor` (alias-override `Primitive`), **ESM-only** (убрать CJS-выход и `require` из `exports`),
  subpath-экспорты, size-budget на компонент.
- **Тестовый kit** §9: спека компонента, шесть групп, три режима рендера, vitest projects `node`/`browser`/`bench`.
- CI-гарантии §4.5.
- Переписать `AGENTS.md` пакета под новый контракт (сейчас он предписывает `defineModel({ get, set })`
  как источник истины, логику в SFC и `useHideOthers` из пакета).
- Генератор доков: extractor понимает composables (опции, возврат, parts) рядом с props компонентов.

**Фаза 2. Пилот** — статус на 2026-12-02: ✅ **switch** (§8.1), ✅ **checkbox** (§8.3), ✅ **collapsible** (§8.4), ✅ **tabs** (§8.5), ✅ **dialog** (§8.6), ✅ **listbox** (§8.7). Пилот закрыт.

**Фаза 2. Пилот (исходный план)** на компонентах, покрывающих все механики: switch (модель), checkbox (indeterminate
и form), tabs (roving, `keymap`), collapsible (presence), dialog (focus scope, dismiss, scroll lock,
portal), listbox (коллекция, selection, typeahead, virtual). Фиксируем API, перф сравниваем с текущими
версиями.

### 8.1. Пилот: switch (2026-12-02)

Первый компонент по новой архитектуре: `useSwitch` (L2) + `SwitchRoot`/`SwitchThumb` + первый behavior
`core/behaviors/useFormControl`. Публичный API: `Switch` → `SwitchRoot`, `useSwitchContext` → `injectSwitchContext`;
добавлены `useSwitch`, сброс по `form.reset()`, `form`, `keymap`, agent descriptor, `defineExpose({ element })`.
Убраны ручной поиск `<label for>` (у `<button>` его даёт браузер) и `input` внутри кнопки.

Тесты: спека (VDOM 58 + Vapor 58, в том числе отправка формы, `required`, сброс), VDOM API-тесты (10), логика (11).
Vapor-сборка и Vapor-тесты прошли с первого раза. Размер: VDOM 6.96 КБ (было 5.2 КБ: прибавка — сброс формы,
агент, авто-слияние `as="template"`), Vapor 4.96 КБ.

Что пилот нашёл (исправлено, правила записаны в AGENTS.md §4/§6):
- `useControllable` отдавал объектные значения в глубоком readonly-прокси (`readonly(local)`), и идентичность
  ломалась. Теперь значение отдаётся через `computed`; есть тест в toolkit.
- Оболочка всегда передаёт getter (`() => props.truthy`), поэтому проверка `options.x === undefined` не видела
  незаданный проп. Правило: значение по умолчанию — после `toValue`.
- В `as="template"` composable не знал, `<button>` ли элемент пользователя, снимал `type`, и форма отправлялась.
  Правило: свойства, зависящие от элемента, решает привязанный элемент.
- `defineModel` как мост раздваивал состояние в неуправляемом режиме: нужен явный `modelValue` + `emit`.
- Размер: `mergeOntoElement` вынесен из `mergeParts.ts`, контексты агента — из `registry.ts`, чтобы компоненты
  не тянули лишнее в общие чанки.

**Фаза 3. Миграция по категориям** в порядке §7.1: forms → disclosure → overlays → menus → selection →
navigation → display → feedback → color → canvas. Статус на 2026-12-27: forms — ✅ toggle, ✅ toggle-group (§8.8),
✅ radio-group (§8.9), ✅ slider (§8.10), ✅ number-field (§8.11), ✅ pin-input (§8.12), ✅ editable (§8.13), ✅ tags-input (§8.14),
✅ stepper (§8.15), ✅ label (§8.16) — forms
закрыты (checkbox и switch — в фазе 2). disclosure — ✅ accordion (§8.17), collapsible и tabs — в фазе 2:
категория закрыта. overlays — ✅ alert-dialog (§8.18), ✅ drawer (§8.19), ✅ popper (§8.20), ✅ popover (§8.21), ✅ hover-card (§8.22),
✅ tooltip (§8.23), dialog — в фазе 2: категория закрыта. menus — ✅ menu (§8.24), ✅ dropdown-menu (§8.25),
✅ context-menu (§8.26), ✅ menubar (§8.27), ✅ toolbar (§8.28), ✅ navigation-menu (§8.29), ✅ command (§8.30): категория закрыта.
selection — ✅ select (§8.31), ✅ combobox (§8.32), listbox — в фазе 2: категория закрыта.
navigation — ✅ pagination (§8.33), ✅ tree (§8.34): категория закрыта.
display — ✅ aspect-ratio (§8.35), ✅ avatar (§8.36), ✅ progress (§8.37), ✅ separator (§8.38), ✅ qr-code (§8.39), ✅ scroll-area (§8.40), ✅ calendar (§8.41), ✅ date-picker (§8.42): категория закрыта.
feedback — ✅ toast (§8.43): категория закрыта.
color — ✅ hue-slider, ✅ alpha-slider, ✅ color-area, ✅ color-field (§8.44): категория закрыта.
canvas — ✅ histogram, ✅ compare-slider, ✅ angle-dial, ✅ levels, ✅ zoom-pan, ✅ canvas-stage, ✅ crop, ✅ transform-box,
✅ gradient-editor, ✅ curve-editor, ✅ time-ruler, ✅ waveform, ✅ timeline, ✅ keyframe-track, ✅ flow (§8.45): категория закрыта.
**Фаза 3 полностью закрыта** (все 10 категорий и все 62 компонентных модуля пакета собираются в VDOM + Vapor + Vapor-SSR и покрыты
спеками, тестами логики, бенчмарками и дескрипторами Agent Bridge).

Definition of Done для каждого компонента:
1. `use<Name>()` + parts + agent descriptor; общий код вынесен по §3.0, а не скопирован.
2. Оболочки SFC без логики, собираются в обоих entry.
3. Спека и **все шесть групп** §9 зелёные во всех режимах рендера и в обоих entry.
4. Раздел компонента в `REKA_COMPARISON.md` закрыт.
5. Доки (composable + компоненты) и демо.

**Фаза 4. Agent bridge: сквозные проверки.** Contract-тесты схемы инструментов против UI SDK,
бенчмарк settings screen, сценарии на целых экранах из нескольких компонентов, порталы и вложенные
слои. Начинается, как только мигрированы компоненты для такого экрана (tabs, menu, dialog, accordion,
switch, select, text input).

**Фаза 5. Паритет и новые компоненты.** §7.2, затем §7.3.

**Фаза 6. Релиз `1.0.0`.** Список breaking changes в changelog (события, форма `as="template"`,
ESM-only); compat-слоя и codemod нет. Обновление docs-сайта, changeset.

---


### 8.2. Структура файлов (2026-12-02)

После пилота структура переделана (решение пользователя):
- **Папка компонента по слоям:** `composables/` (`use<Name>.ts`, `context.ts`) и `components/` (SFC); в корне
  только `index.ts` и `demo.vue`.
- **Единые имена тестов:** `<name>.spec.ts`, `<name>.logic.test.ts`, `<name>.api.test.ts`, `<name>.bench.ts`,
  фикстуры в `__test__/__fixtures__/`.
- **`src/core/`** для нового ядра: `core/primitive`, `core/parts`, `core/behaviors`, `core/agent`. Vapor-версии —
  в подпапках `vapor/` вместо соседних `*.vapor.*`. Старые хелперы legacy-компонентов остались в `src/internal/`.
- `@robonen/primitives/agent` теперь отдельный экспорт на `dist/core/agent`; бюджет размера переименован без
  изменения размеров. Экстрактор доков читает SFC из `components/`.

### 8.3. Пилот: checkbox (2026-12-02)

`useCheckbox` + `useCheckboxGroup` (L2), оболочки `CheckboxRoot`, `CheckboxIndicator`, `CheckboxGroupRoot`; в
`VAPOR_COMPONENTS`. `usePresence` перенесён в `core/behaviors` (legacy `utilities/presence` реэкспортирует его),
`toFormValue` вынесен в `core/behaviors/useFormControl` (общий с switch).

Публичный API (v1, без совместимости): `v-model:checked` / `defaultChecked` / `trueValue` / `falseValue` →
`v-model` / `defaultValue` / `truthy` / `falsy` (как у switch); `useCheckboxContext` → `injectCheckboxContext`;
убраны `getState`, `isIndeterminate`, `AcceptableValue`, событие `checkedChange` (есть `onChange` в composable),
производный `aria-label` из `<label for>` (у `<button>` имя даёт сам label). Слот: `state`, `value`
(+ `props` в `as="template"`).

Новое: **parent checkbox** (`parent` + `allValues` у группы: mixed-состояние, «выбрать всё», disabled-члены не
трогает, значения вне `allValues` сохраняются), `by` для сравнения значений группы (по умолчанию глубокое),
форма группы как у нативных чекбоксов (каждый отмеченный отправляет своё значение под именем группы; `required`
группы = «хотя бы один»), сброс группы по `form.reset()`, agent bridge (`checked: true | false | 'mixed'`).

Осталось: **roving focus в группе** — opt-in, придёт с behavior `useRovingFocus` в пилоте tabs (по APG у группы
чекбоксов каждый — отдельная tab stop, так что это не регрессия по умолчанию).

Тесты: спека checkbox + спека группы (VDOM 116 + Vapor 116, включая SSR parent-состояния, форму, `required`,
сброс, disabled-члены), VDOM API-тесты (8), логика (17). Размер: VDOM 9.96 КБ (было 16.97 КБ, −41%: старый тянул
RovingFocus, Presence-компонент и VisuallyHidden), Vapor 8.43 КБ. Перф против старой версии (VDOM, chromium):
update ×100 2.23 мс против 5.83 мс (2.6x), ×1000 48 против 120 мс (2.5x); mount+unmount ×100 4.86 против 7.92 мс
(1.6x). Vapor: update ×100 1.88 мс, mount ×100 3.55 мс.

Что пилот нашёл (правила в AGENTS.md §4, пп. 11–13):
- состояние, видимое на сервере (parent checkbox), нельзя считать из регистрации детей: родитель рендерится
  раньше → mismatch гидрации; отсюда явный `allValues`;
- член группы получает группу опцией, тип — узкий `Pick<…<unknown>>` вместо `any`;
- `usePresence` для индикатора — в оболочке, чтобы L2 не платил за неё;
- в `useCheckbox` сужение `current === 'indeterminate' ? current : …` на generic `T` ломает вывод `computed` —
  возвращай литерал;
- общий для оболочек долг (и у switch): строгая типизация шаблонов — слот-проп `props` в `as="template"` не
  выводится из нескольких `<slot>`, а fallthrough-атрибуты (`aria-label`) не входят в props при
  `inheritAttrs: false`. Нужен `defineSlots`/тип attrs в шаблоне оболочки.

### 8.4. Пилот: collapsible (2026-12-02)

`useCollapsible` (L2) + `CollapsibleRoot`/`CollapsibleTrigger`/`CollapsibleContent`, в `VAPOR_COMPONENTS`. Публичный
API почти прежний (`v-model:open`, `defaultOpen`, `disabled`, `unmountOnHide`, `forceMount`, `contentFound`);
`useCollapsibleContext` → `injectCollapsibleContext`, у корня `defineExpose({ open, element })`. Composable отдаёт
`rendered` (рендерить ли content), `size`, `setOpen`/`toggle` с `reason: 'press' | 'keyboard' | 'found'`.

**`usePresence` доведён (behavior L1)** — пилот был про него:
- выход ждёт и CSS-анимацию, и CSS-transition: transition определяется по длительности, `transition: all 150ms`
  тоже считается (раньше `all` игнорировался — Tailwind `transition-all` не работал); `transitionend` завершает
  выход только для самого длинного свойства;
- **решение «ждать ли» принимается после рендера закрытого состояния** (post-flush watcher). Раньше оно
  принималось синхронно по стилям открытого состояния, и exit-анимация на `[data-state=closed]` не работала
  никогда (тесты Presence мокали platform и этого не видели);
- таймаут `getMotionDuration(el) + 50 мс`, если ни `animationend`, ни `transitionend` не пришли (transition на
  свойстве, которое не меняется, раньше держал элемент вечно);
- в `@robonen/platform/browsers` новый `getMotionDuration`, исправлены `isAnimatable`/`shouldSuspendUnmount`,
  `onAnimationSettle` ждёт самый длинный transition.
- **Legacy `Presence.vue` оставлен на синхронном решении** (`usePresence(…, { deferLeave: false })`): menubar
  переключает меню через ArrowRight в расчёте на то, что старый content уходит в том же flush (5 тестов
  menubar это показали). Убрать опцию, когда последний legacy-потребитель Presence переедет.

Content: размер в `--collapsible-content-height/width` пишется прямо в элемент (это результат layout, и он должен
лечь до старта анимации); без анимации появления, если открыт с самого начала (motion выключен до первого
изменения, одинаково на сервере и клиенте); `hidden="until-found"` восстанавливается после SSR (сервер пишет
`hidden` как boolean); `aria-controls` только пока content в странице.

**Найдено по пути (затрагивает switch и checkbox, исправлено):** у оболочки с фрагментом в корне
(`<template v-if>`-обёртка, соседний `<input v-if>`) `<style scoped>` родителя не доходит до элемента — VDOM
даёт `data-v-…` родителя только однокорневому компоненту (в Vapor switch тоже не получал). Теперь в каждой ветке
`as` ровно один корневой элемент; скрытый form-input — последний ребёнок корня с `inert` (axe `nested-interactive`
без `inert` падает; с ним поле отправляется и валидирует `required`), а в `as="template"` — рядом. Kit-тест
`test/kit/__test__/scoped/` проверяет все оболочки в обоих рендерерах. Правило — AGENTS.md §6.

Kit: в SSR рендерятся только файлы прямо в `__fixtures__/`; помощники фикстур — в `__fixtures__/parts/`.

Тесты: спека (VDOM + Vapor, в том числе реальные exit-анимация, transition `all` и таймаут без движения в браузере),
VDOM API-тесты (4), логика (7), платформа (+4). Демо анимирует высоту через `--collapsible-content-height` (проверено
в браузере: открытие и закрытие). Размер: VDOM 7.56 КБ (было 9.74 КБ, −22%), Vapor 7.19 КБ; цена нового presence —
около +470 Б gzip у каждого компонента с presence (dialog, tabs, accordion… +3%). Перф против старой версии (VDOM):
update ×100 6.6 против 10.5 мс (1.6x), ×1000 109 против 263 мс (2.4x); mount ×100 8.3 против 11.4 мс (1.4x). Vapor:
update ×100 4.75 мс, mount ×100 4.28 мс.

### 8.5. Пилот: tabs (2026-12-02)

`useTabs` + `useTabsTrigger` / `useTabsContent` / `useTabsIndicator` (члены получают tabs опцией, как checkbox
группу), оболочки `TabsRoot`/`List`/`Trigger`/`Content`/`Indicator`, в `VAPOR_COMPONENTS`. API почти прежний
(`v-model`, `orientation`, `dir`, `loop`, `activationMode`, `unmountOnHide`, `forceMount`); `useTabsContext` →
`injectTabsContext`; CSS-переменные индикатора `--primitives-tabs-indicator-*` → `--tabs-indicator-*` (как у
collapsible); `keymap`; agent `setValue` по значению или подписи вкладки.

**Новый behavior `useRovingFocus`** (`core/behaviors`), заменит legacy `utilities/roving-focus` при миграции
radio-group, toggle-group, toolbar, menu: keymap на физических направлениях, навигация в порядке страницы
(`compareDocumentPosition` в момент нажатия), disabled-skip, `loop`, `dir`, tab stop = фокусированный → `preferred`
→ первый доступный; когда фокус уходит из группы, tab stop возвращается к `preferred` (в manual-режиме tabs Tab
больше не застревает на сфокусированной, но не выбранной вкладке). Сразу использован в checkbox group:
`rovingFocus` (выключен по умолчанию, по APG) + `orientation`/`dir`/`loop` — закрыт хвост §8.3.

Попутно:
- **Barrel `core/behaviors` в импортах composables раздувал бандлы**: rolldown собирал общие чанки по графу модулей,
  и switch получил roving focus и config-provider (+25–32%). Composables импортируют behaviors из файлов (AGENTS §4.14).
- **config-provider больше не грузит дату ради `dir`**: `ConfigContext.dateAdapter` по умолчанию не задан, нативный
  адаптер подставляет `useDateAdapter`. Иначе любой компонент с `useDirection` тянул date-adapter (~2.6 КБ).
- Legacy tabs падают в браузере на 100 экземплярах (страница chromium крашится в бенчмарке) — в новой версии нет.

Тесты: спека (VDOM 67 + Vapor 67: роли и ARIA-связи, клик, v-model, стрелки с wrap, Home/End/PageUp/PageDown,
disabled-skip, vertical, rtl, manual + Enter/Space, возврат tab stop, disabled, `unmountOnHide`, индикатор, SSR,
agent, axe, Tab → вкладка → панель), VDOM API (4: числовые значения, `dir` из ConfigProvider, expose, forceMount),
логика (7), `useRovingFocus` в браузере (6), группа чекбоксов с roving (+1 сценарий). Kit scoped-тест покрывает
все 5 оболочек tabs. Размер: VDOM 12.3 КБ (было 13.9 КБ, −12%), Vapor 10.9 КБ; checkbox вырос до 14.2 КБ (+3.7 КБ:
roving 2.0 КБ + config-контекст 1.4 КБ, даже когда `rovingFocus` выключен). Перф: legacy сравним только на ×1
(дальше падает): update 0.10 против 0.16 мс (1.5x), mount 0.19 против 0.37 мс (1.9x); новая VDOM ×100 update 15.2 мс,
mount 17.6 мс; Vapor ×100 update 7.9 мс, mount 13.3 мс.

### 8.6. Пилот: dialog (2026-12-02)

`useDialog` + `useDialogContent` / `useDialogOverlay`, оболочки Root/Trigger/Portal/Overlay/Content/Title/Description/
Close, в `VAPOR_COMPONENTS`. **Контракт компонентов сохранён** (props, `v-model:open`, события `openAutoFocus`/
`closeAutoFocus`/`escapeKeyDown`/`pointerDownOutside`/`focusOutside`/`interactOutside` с `preventDefault`,
`forceMount`, `role`), поэтому legacy **alert-dialog и drawer работают на новом dialog без изменений** — их тесты
(и старый `Dialog.test.ts`, теперь `dialog.api.test.ts`) прошли и стали регрессией для совместимости.
`useDialogContext` → `injectDialogContext`.

**Новые behaviors:** `useDismissable` и `useFocusScope` (`core/behaviors`); общие стеки, `useAutoFocus`/`useFocusTrap`
перенесены из `utilities/focus-scope` в `core/behaviors/focus/`, стек слоёв — в `core/behaviors/dismissableStack.ts`;
legacy-компоненты импортируют их оттуда, так что новые и старые слои вкладываются друг в друга.

Найдено по пути (исправлено):
- **Escape уходил не тому диалогу.** Стек `useEscapeKey` тулкита вызывает последний зарегистрированный обработчик, а
  слои регистрировались в setup — закрытый диалог ниже на странице «съедал» Escape открытого. Теперь слушатели
  только пока слой в странице, и Escape идёт через один общий слушатель к верхнему слою стека.
- **Родитель и ребёнок, открытые вместе, вставали в стек наоборот** (ref'ы привязываются от детей к родителю;
  legacy `onMounted` ведёт себя так же). Стек ставит слой ниже слоёв, которые внутри него.
- **`pointer-events: none` оставался на `<body>`**, если модальный диалог размонтировали открытым: cleanup watcher'ов
  выполняется раньше `onScopeDispose`, и проверка «есть ли ещё блокирующий слой» видела сам слой. Регистрация и
  pointer-events теперь в одном watcher'е; исходное значение страницы хранится на документ (вложенные модалки).
- Агент: открытый диалог регистрируется на content (модальный прячет триггер вместе со страницей), закрытый — на
  триггере; оба `owns`, чтобы триггер не появлялся отдельной кнопкой.
- Тесты legacy-файла: `afterEach` чистил body до `cleanup()` из `vitest-browser-vue` — следующий тест падал на
  `nextSibling of null`.
- Kit: `a11y.context` для частей в портале (axe по `document.body`).

`Teleport` в Vapor (клиент и SSR + гидрация) работает; переоткрытие через портал проверено в обоих рендерерах.

Тесты: спека (VDOM 61 + Vapor 61: портал, имя/описание, фокус внутрь и обратно, Escape, Close, клик снаружи,
trap+loop Tab, hideOthers и scroll lock, переоткрытие, defaultOpen, v-model, non-modal фокус снаружи и триггер,
exit-анимация, SSR, agent, axe по body), API (29, включая вложенные диалоги), логика (5); drawer/alert-dialog без
изменений. Размер: VDOM 14.6 КБ (было 16.6, −12%), Vapor 13.2 КБ; alert-dialog 18.1 → 16.0 КБ, drawer 32.9 → 30.8 КБ.
Перф (100/1000 закрытых диалогов, VDOM): mount ×100 6.1 против 7.6 мс (1.2x), ×1000 99 против 109 мс; update ×100
одинаково (0.47 мс), **×1000 медленнее: 8.5 против 5.8 мс** (~3 мкс на диалог; вероятно `mergeProps(part, $attrs)`
на каждый рендер оболочки — проверить в фазе перфа). Vapor: update ×1000 0.52 мс, mount ×1000 48 мс.
Осталось: `scrollBody` из `ConfigProvider` для компенсации полосы прокрутки.

### 8.7. Пилот: listbox (2026-12-02)

`useListbox` + `useListboxOption` / `useListboxGroup` / `useListboxFilter`, оболочки Root/Content/Item/ItemIndicator/
Group/GroupLabel/Filter, в `VAPOR_COMPONENTS`. Новые behaviors: `useCollection`, `useListSelection`, `useTypeahead`.

**Модель клавиатуры сменилась:** вместо переноса фокуса по опциям (legacy) фокус остаётся на списке (или на фильтре),
подсвеченная опция объявляется через `aria-activedescendant`. Одна модель для списка, фильтра и виртуализации.
Фильтр — `role="combobox"` с `aria-controls`; фокус на нём не подсвечивает опцию (первый ArrowDown — первая опция).
API почти прежний (v-model, `multiple`, `by`, `selectionBehavior`, `orientation`, `dir`, `highlightOnHover`, `name`,
`select` на опции, `highlight` на корне); новое: `loop`, `form`, `keymap`, Shift+click диапазон и Ctrl/Cmd+click в
replace-режиме, agent bridge. Императивный API корня: `highlightItem`/`getItems`/`highlightFirstItem` →
`highlight`/`items`/`highlightFirst`. Legacy `Listbox.test.ts` (24 теста) прошёл после трёх исправлений и стал
`listbox.api.test.ts`.

Найдено по пути: `useKeymap` сравнивает модификаторы точно — Shift+стрелки нужно биндить явно (`'Shift+ArrowDown'`);
синтетические и Safari-события не ставят `isComposing` — нужен флаг по `compositionstart/end` (конец — через тик).

Тесты: спека (VDOM 64 + Vapor 64: клик/повторный клик, подсветка при фокусе, стрелки/Home/End без loop, typeahead,
disabled-skip, multiple + Ctrl+A, replace + Shift+click, v-model, форма, фильтр с activedescendant и фокусом на
вводе, SSR, agent, axe), API (24 legacy), логика listbox (7) и behaviors (8). Kit scoped-тест покрывает все 7
оболочек. Размер: VDOM 14.5 КБ (было 17.6, −18%), Vapor 13.1 КБ. Перф (один список из n опций, VDOM): update ×100
0.09 против 5.0 мс (~54x), ×1000 0.75 против 146 мс (~190x); mount ×100 3.0 против 6.8 мс (2.3x), **но mount ×1000
медленнее: 90 против 66 мс (min)** — что-то сверхлинейное на опцию, разобрать в фазе перфа (и это размер, для
которого нужна виртуализация). Vapor: mount ×1000 45 мс, update ×1000 0.5 мс.

Осталось: **`ListboxVirtualizer`** (activedescendant и коллекция по значениям к нему готовы).

### 8.8. Фаза 3, forms: toggle и toggle-group (2026-12-09)

`useToggle` + `useToggleGroup`, оболочки `Toggle`, `ToggleGroupRoot`, `ToggleGroupItem`; обе папки в
`VAPOR_COMPONENTS`. Член группы — тот же `useToggle({ group, value })`, как у checkbox: один composable на
одиночную кнопку и элемент группы. Выбор группы — `useListSelection` (single/multiple, `by`, глубокое равенство),
навигация — `useRovingFocus` (PageUp/PageDown, модификаторы, rtl из `ConfigProvider`, `rovingFocus: false` для
тулбара). Форма как у checkbox group: у каждого элемента свой checkbox-input с именем группы, `required` — «хотя бы
один», `form.reset()` возвращает `defaultValue`. Agent: одиночный `toggle` (`setPressed`), группа `toggle-group`
(`setValue`, items), элементы группы отдельно не регистрируются (как вкладки).

**Breaking:** `Toggle` — `v-model` вместо `v-model:pressed`, `defaultValue` вместо `defaultPressed`;
`ToggleGroupRoot` — `multiple` вместо `type` (без вывода типа из формы значения и без события `valueChange`),
модель generic `<V, M extends boolean>` как у listbox; `aria-orientation` только у `radiogroup` (у `group` его
запрещает ARIA). Тулбар (`ToolbarToggleGroup`/`ToolbarToggleItem`) переведён на новую группу без изменения своего API,
кроме `type` → `multiple`.

Найдено по пути:
- **Комментарий в корне `<template>` в dev превращает корень в фрагмент**, и ref обёртки (`ToolbarButton
  as="template"`, `useForwardExpose`) получает текстовый узел вместо элемента. Комментарии убраны из корня всех
  новых оболочек (switch, checkbox, collapsible, tabs, toggle, toggle-group) — правило в AGENTS.md §6.
- **Атрибут обёртки со значением `undefined` затирает атрибут part'а** (fallthrough `mergeProps`): legacy
  `ToolbarButton` передавал `type: undefined` и снимал `type="button"`. Исправлено в `ToolbarButton`
  (`v-bind="as === 'button' ? { type: 'button' } : undefined"`).
- **`useControllable` считает внешний `undefined` неуправляемым режимом**: управляемую single-группу нельзя
  очистить, записав `undefined` в модель снаружи (то же у listbox и tabs). Очистка — через `setValue(undefined)`
  или клик. Решить для всего пакета (например, `null` как «ничего не выбрано») до релиза.
- `preferred` у roving считался через `roving.entries()` (сортировка всех элементов по DOM на каждую регистрацию):
  mount ×1000 был 966 мс в VDOM. Теперь первый нажатый в порядке регистрации.

Тесты: спеки toggle (VDOM/Vapor) и toggle group (single/multiple, замена и снятие, roving с пропуском disabled,
`rovingFocus: false`, форма, reset, SSR, agent, axe), логика (9 + 8), API-тесты (non-button host, слот, откат
владельцем, числа и объекты, PageUp/PageDown, модификаторы, vertical, rtl, mousedown), legacy-тесты удалены
(сценарии перенесены). Kit scoped-тест покрывает новые оболочки (30 элементов). Размер: toggle 7.2 КБ (было 5.0,
теперь с формой, agent и keymap — как switch 7.0), toggle-group 14.1 КБ (было 10.3; как checkbox 14.4), Vapor 5.8 и
12.8 КБ. **Тулбар вырос до 21.1 КБ (+60%)**: тянет новую группу рядом со своим legacy roving; уйдёт при миграции
тулбара. Перф (VDOM / Vapor): toggle mount ×1000 33 / 32 мс, update ×1000 11 / 11 мс; toggle-group (одна группа
из n) update ×1000 1.8 / 1.0 мс, **mount ×1000 359 / 61 мс при ×100 5.4 / 3.5 мс** — в VDOM остаётся
сверхлинейная часть: общий `tabStop` у roving подписан всеми элементами, и каждая регистрация/удаление обходит
подписчиков. Тот же паттерн у tabs и checkbox group; разобрать в фазе перфа вместе с listbox.

### 8.9. Фаза 3, forms: radio-group (2026-12-09)

`useRadio` + `useRadioGroup`, оболочки `RadioGroupRoot`, `RadioGroupItem`, `RadioGroupIndicator` и одиночный
`Radio`; папка в `VAPOR_COMPONENTS`. Схема как у toggle: один `useRadio({ group, value })` на одиночную радиокнопку
и элемент группы, индикатор — part `indicator` + `usePresence` в оболочке (как у checkbox), он работает и в `Radio`.
Группа — `useListSelection` (single, `by`, глубокое равенство) + `useRovingFocus` с `onNavigate`: стрелки двигают
фокус и отмечают радиокнопку (WAI-ARIA), PageUp/PageDown и Home/End — к краям, модификаторы не перехватываются.
Форма — checkbox-input на каждый элемент под именем группы, `required` — «одна отмечена» (и `aria-required` на
`radiogroup`), `form.reset()`. Agent: `radio-group` (`setValue`, items) и одиночный `radio` (`setChecked`).
Legacy-логика была своей (роутинг выбора через `el.click()`, свой tab stop, `CollectionSlot`) — вся заменена общими
behaviors.

**Breaking:** нет события `select` (вето — `onBeforeChange` в composable или отказ владельца модели), нет
`valueChange`; `Radio` — `v-model` вместо `v-model:checked`; у `RadioGroupItem` нет `required` (требование — у
группы, `aria-required` на радиокнопке ARIA не допускает); `orientation` по умолчанию не задан — стрелки обеих осей,
как у нативных radio (было `vertical`); `aria-label` из `<label for>` не выводится — у кнопки с `id` метка и так
работает нативно (имя и клик); контексты и `AcceptableValue`/`RadioCompareBy` заменены на `inject*Context` и
`SelectionBy`; `update:modelValue` несёт `V | undefined` (сброс формы к пустому `defaultValue`).

Тесты: две спеки (группа и одиночный `Radio`) во всех режимах VDOM/Vapor, логика (10), API (11: числа и объекты,
отказ владельца, PageUp/PageDown, модификаторы, rtl, mousedown, `<label for>`, non-button host, слот, Enter не
отправляет форму), kit scoped-тест (34 элемента), legacy-тесты удалены. Размер: 15.0 КБ (было 11.3; с `Radio`, формой,
agent и keymap — в ряду toggle-group 14.1 и checkbox 14.4), Vapor 13.7 КБ. Перф VDOM на уровне toggle-group: update ×1000 ≈2 мс, mount ×100 ≈5.8 мс, mount ×1000
≈360 мс — та же сверхлинейность общего roving `tabStop` (§8.8). `hasInput` у всех form-composables теперь
`ComputedRef<boolean>`, а не функция.

### 8.10. Фаза 3, forms: slider (2026-12-09)

`useSlider` + `useSliderThumb({ slider })`, оболочки `SliderRoot`, `SliderTrack`, `SliderRange`, `SliderThumb`;
папка в `VAPOR_COMPONENTS`. Модель — `number[]` (по числу на бегунок) через `useControllable` с поэлементным
сравнением; `null` снаружи — «нет значения», записываемый ref пишется обратно. Бегунок получает индекс по порядку
регистрации (как legacy, без DOM-сортировки). Клавиатура — `useKeymap` с физическими действиями
(`left`/`right`/`up`/`down`, `*Large` для Shift+стрелок, PageUp/PageDown, Home/End): вдоль оси стрелки следуют
визуальному направлению (`dir`, `inverted`), поперёк — вправо/вверх увеличивают (WAI-ARIA). Указатель — part
`root` с pointer capture на корне (`onPointerdown/move/up/cancel`), без слушателей на `window`: нажатие на бегунок
хватает его без прыжка, на трек — двигает ближайший. Форма — `useFormControl` на каждый бегунок (`name`, `name[]`
у диапазона), сброс формы. Agent: `slider` (`setValue` числом или массивом; имя — у единственного бегунка, у
диапазона — у корня).

**Breaking:** нет `required` (у слайдера значение есть всегда, а hidden-input не валидируется); отключённый
бегунок без `tabindex` (был `-1`); стрелки обеих осей работают в любой ориентации; `valueCommit` — только когда
значения изменились (раньше на каждую клавишу и любой pointerup), и при `pointercancel` тоже; нажатие на бегунок
не прыгает к ближайшему значению; form-input'ы рендерит бегунок, а не корень.

Найдено по пути: **`mergeOntoElement` (VDOM `TemplateMerge`) складывал `class`/`style` в массив**, а клон vnode
Vue уже не нормализует — первый part со `style` (бегунок) ронял `as="template"` («Failed to set an indexed property
on CSSStyleDeclaration»). Теперь `normalizeClass`/`normalizeStyle`. И ещё раз правило AGENTS §6 про
`undefined`-атрибуты: `:aria-label="cond ? 'x' : undefined"` у пользователя стирает имя по умолчанию у бегунка.

Тесты: спека во всех режимах VDOM/Vapor (70), логика (10), API (7: rtl из `ConfigProvider`, `valueText` с индексом,
`aria-labelledby`, «Value n of 3», `contain`, захват бегунка, отмена жеста, не-левые кнопки, слот), kit scoped-тест
(38 элементов), legacy-тест удалён. Размер: 13.3 КБ (было 8.5: теперь с формой, agent, keymap и `useControllable` —
в ряду остальных form-компонентов), Vapor 12.0 КБ. Перф VDOM против legacy (1000 слайдеров):
update 58 против 152 мс (×2.6), mount 146 против 229 мс (медиана 111 против 208); ×100 — update 2.5 против
6.6 мс, mount 10.4 против 19.1 мс.

### 8.11. Фаза 3, forms: number-field (2026-12-09)

`useNumberField` + `useNumberFieldStepper({ field, direction })`, оболочки `NumberFieldRoot`, `NumberFieldInput`,
`NumberFieldIncrement`, `NumberFieldDecrement`; контекст — весь результат `useNumberField`; папка в
`VAPOR_COMPONENTS`. Модель — `number | null` через `useControllable`. Ввод меняет значение по ходу без clamp/snap
(«15000» при шаге 500 не схлопывается на первой цифре); Enter, `change` и blur фиксируют — clamp, snap, формат.
Текст в поле — свой `shallowRef`: пока набранное читается как значение («1.50» = 1.5), его не переписывают.
Клавиатура — `useKeymap` (стрелки, Shift+стрелки и PageUp/PageDown — `largeStep` шагов, Home/End, Enter).
Удержание кнопки — без слушателей на `window`: `pointerup/cancel/leave` на самой кнопке (`pointerdown` с
`preventDefault`, фокус уходит в поле); клик после нажатия не шагает второй раз. Форма — `useFormControl` (скрытый
input внутри корня с чистым числом), `required` — на самом поле (валидируется пустое), сброс формы
восстанавливает и текст. Agent: `number-field` (`setValue`, clamp и snap как у пользователя).

**Breaking:** нет события `valueChange` — `update:modelValue` (перешёл и `LevelsHandleValue`); `name`/`required` —
на корне, не на `NumberFieldInput`; `aria-valuetext` при `formatOptions`; кнопки получили `aria-controls`;
`PageUp`/`PageDown` — `largeStep` (по умолчанию 10, как было); контекст и утилиты из `utils.ts` (`usePressedHold`
удалён — его заменил `useNumberFieldStepper`) переименованы/переехали в `composables/`.

Тесты: спека во всех режимах VDOM/Vapor (63 на рендерер: шаги и фокус, границы, ввод и фиксация, `null`, v-model,
формат и `beforeinput`, disabled/readonly, форма и сброс, `required`, SSR, agent, axe, Tab и клавиатура), логика (11,
включая удержание на фейковых таймерах), API (8: колесо, инверсия и отключение, нажатие и `data-pressed`,
per-button `disabled` и имя, `focusOnChange`, набранный текст, слот и expose), kit scoped-тест (42 элемента),
legacy-тесты удалены. Размер: 12.7 КБ (было 13.3 — `usePressedHold` с `createEventHook` и слушателями `window`
ушёл), Vapor 11.4 КБ; `canvas/levels` вырос на ~1 КБ (тянет keymap/форму/agent). Перф VDOM против legacy:
×1000 — update 86 против 203 мс (×2.4), mount 152 против 349 мс; ×100 — update 3.5 против 7.8 мс.

### 8.12. Фаза 3, forms: pin-input (2026-12-09)

`usePinInput` + `usePinInputCell({ pin, index })`, оболочки `PinInputRoot`, `PinInputInput`; контекст — весь
результат `usePinInput`; папка в `VAPOR_COMPONENTS`. Модель — `string[]` через `useControllable` с поэлементным
сравнением, наружу всегда ровно `length` ячеек. Ячейки регистрируют элемент по `index` через ref-колбэк part'а
(`Map`, без DOM-сортировки; слот освобождается, только если ещё принадлежит этой ячейке). Ввод: один символ —
в ячейку и дальше; два символа рядом со старым — каретка стояла до или после него, берётся новый; больше —
автозаполнение кода (iOS/Android кладут весь код в одну ячейку), раскладывается как вставка. Отвергнутый символ
(`type: 'number'`) стирается из DOM. Клавиатура — `useKeymap` (`left`/`right` по `dir`, `first`/`last`,
`backspace`, `delete`); навигация и Backspace пропускают отключённые ячейки. Форма — скрытый input с кодом,
`required` — на ячейках (валидно, когда заполнены все), `id` — у первой ячейки. `complete` — при заполнении
последней пустой и при правке полного кода, но не при сбросе формы. Agent: `pin-input` (`setValue` строкой).

**Breaking:** имя ячейки «Character n of m» / «Digit n of m» (было «pin input n of m»); `id` теперь у первой
ячейки, а не у скрытого input; `required` — на ячейках; маска — `type="password"` с настоящим символом (раньше
`•` в значении); фокус в ячейке выделяет символ (раньше каретка после него); контекст переименован
(`injectPinInputContext`), `usePinInputContext` удалён.

Тесты: спека во всех режимах VDOM/Vapor (77 на рендерер: ввод и переход, замена, Backspace, вставка, цифры, маска,
OTP, автозаполнение, placeholder, disabled, форма и сброс, `required`, SSR, agent, axe, Tab, стрелки с пропуском,
RTL, Delete), логика (9), API (6: `<label for>`, слот и expose, сброс без `complete`, каретка до символа, отказ,
Backspace мимо отключённой), kit scoped-тест (45 элементов), legacy-тест удалён. Размер: 10.8 КБ (было 8.7: форма,
agent, keymap, `useControllable`), Vapor 9.5 КБ. Перф VDOM: ×1 — update 0.026 против 0.040 мс, mount 0.16 против
0.26 мс; ×1000 нового — update 54 мс, mount 185 мс; legacy на ×100 дважды ронял вкладку бенча (соединение с
браузером закрывалось), сравнить на больших N не удалось.

### 8.13. Фаза 3, forms: editable (2026-12-09)

`useEditable` (одна функция — всё состояние в корне), оболочки `EditableRoot`, `EditableArea`, `EditablePreview`,
`EditableInput`, `EditableEditTrigger`, `EditableSubmitTrigger`, `EditableCancelTrigger`; контекст — весь результат;
папка в `VAPOR_COMPONENTS`. Две модели через `useControllable`: значение и `editing` (`v-model:editing`). Черновик —
свой `shallowRef`, во время правки внешнее значение его не трогает. Фокус в поле — `watch([editing, inputEl])`
с `flush: 'post'` (и при монтировании в режиме правки). Уход фокуса из корня — `focusout` на root-part'е с проверкой
`activeElement` задачей позже (скрытие сфокусированного preview/trigger даёт `relatedTarget: null`); нажатие
снаружи — `pointerdown` на `document` в capture, слушатель подключён только во время правки (getter-цель). Клавиши —
`useKeymap`: в поле Enter/Escape (Enter при IME-композиции игнорируется), на preview Enter/F2. Скрытие — `hidden`
+ `display:none` (перебивает `display`-классы), с `autoResize` — общая ячейка grid и `visibility`. Agent:
`editable`, элемент — input (имя от `<label for>`), `setValue` сохраняет текст сразу.

**Breaking:** `startWithEditMode` → `defaultEditing` (+ `v-model:editing`); `update:state` удалён — `update:editing`
и новое событие `cancel`; `submit` по-прежнему с текстом, но тип — без DOM-`onSubmit`/`onCancel` в атрибутах
корня; триггеры без `aria-label` (имя — текст: Edit / Save / Cancel; было `submit`-label поверх «Save»), текст
кнопки сохранения по умолчанию — «Save»; у input нет `aria-label="editable input"` — имя даёт `<label for>`
(`id` корня) или `aria-label`; preview получил `role="button"` (когда активируется) и не фокусируется при
`activationMode: 'none'`; контекст — `injectEditableContext`.

Тесты: спека во всех режимах VDOM/Vapor (68 на рендерер: фокус → правка, уход и Tab сохраняют, Escape, режим
`enter`, триггеры, двойной клик, `selectOnFocus`, placeholder, `autoResize`, `defaultEditing`, readonly, форма и
сброс, SSR, agent, axe, Enter/F2 на preview), логика (8), API (5: `v-model:editing`, слот и expose, `submit` без
изменений и `cancel`, `dir` и `id`, IME), kit scoped-тест (52 элемента), legacy-тесты удалены. Размер: 10.6 КБ
(было 11.7: один composable вместо семи оболочек с контекстом), Vapor 9.4 КБ. Перф VDOM против legacy: ×1000 —
update 65 против 147 мс (×2.3), mount 107 против 200 мс; ×100 — update 2.6 против 5.7 мс, mount 8.6 против 15.8 мс.

### 8.14. Фаза 3, forms: tags-input (2026-12-09)

`useTagsInput` (корень: теги, ввод, очистка, форма) и `useTagsInputItem({ tags, value, index? })` (тег, текст,
кнопка удаления; `tags` — `TagsInputMembership`, `Pick` результата корня); оболочки `TagsInputRoot`,
`TagsInputInput`, `TagsInputItem`, `TagsInputItemText`, `TagsInputItemDelete`, `TagsInputClear`; контекст корня —
весь результат, контекст тега — результат `useTagsInputItem`; папка в `VAPOR_COMPONENTS`. Модель —
`useControllable` с поэлементным `equals`, `null` снаружи — пустой список, записываемый ref пишется обратно.
Выделение — индекс (`shallowRef<number | null>`), а не элемент: коллекция и `getItems()` больше не нужны,
при уменьшении списка выделение сдвигается внутрь. Клавиши — `useKeymap` на input (Enter, Backspace, Delete,
стрелки по направлению письма, Home/End, Escape); Tab и разделитель — отдельно; Enter при IME игнорируется,
`preventDefault` синхронно (иначе отправка формы). Форма — `hiddenInputs`: по скрытому input на тег
(`FormData.getAll`), объекты — JSON; при `required` и пустом списке — один пустой text-input с `required`
(скрытый `type="hidden"` не валидируется). Тем же исправлен общий `useFormControl`: при `required` input —
`type="text"` (editable, number-field и др. теперь действительно блокируют отправку; тест в spec editable),
`HIDDEN_STYLE` экспортирован. Agent: `tags-input`, элемент — input, состояние — тексты тегов, действия `add`,
`remove` (по тексту), `clear`.

**Breaking:** события `addTag`/`removeTag` прежние, `invalid` получил второй аргумент — причину (`'duplicate' |
'max'`), тип корня без DOM-`onInvalid`; `Clear` теперь сообщает `removeTag` для каждого тега одним изменением
модели (было — по одному изменению на тег) и возвращает фокус в input; `TagsInputItem` — новый проп `index`
(нужен при `duplicate`), слот отдаёт `text`/`selected` вместо `displayValue`/`isSelected`; `TagsInputInput` —
без пропов `placeholder`/`autoFocus`/`maxLength` (обычные атрибуты `placeholder`, `autofocus`, `maxlength`);
кнопка удаления по умолчанию названа «Remove <текст>»; `aria-invalid` на input; Escape снимает выделение;
контекст — `injectTagsInputContext` / `injectTagsInputItemContext`; `TagValue` экспортируется из composable.

Тесты: спека во всех режимах VDOM/Vapor (71 на рендерер: рендер и имена, Enter и разделитель, дубликаты и
`max`, удаление и Clear, paste, Tab, blur, `data-focused`, disabled, форма и сброс, `required`, SSR, agent, axe,
клавиатура выделения, RTL), логика (9), API (7: Enter на пустом поле, IME, blur в popup, regex-разделитель,
клавиши не в начале текста, слот/expose/события, `id`), kit scoped-тест (58 элементов), legacy-тесты удалены.
Размер: 12.1 КБ (было 14.2), Vapor 10.8 КБ. Перф VDOM против legacy: ×100 — update 6.7 против 20.1 мс (×3),
mount 41.6 против 57.9 мс; ×1000 — новый проходит (≈40 с на прогон), legacy падает по таймауту.

### 8.15. Фаза 3, forms: stepper (2026-12-09)

`useStepper` (текущий шаг, счёт шагов, доступность, навигация, живой регион) и `useStepperItem({ stepper, step,
disabled?, completed? })` (части `item`, `trigger`, `indicator`, `title`, `description`, `separator`; `stepper` —
`StepperMembership`, `Pick` результата корня); оболочки `StepperRoot`, `StepperItem`, `StepperTrigger`,
`StepperIndicator`, `StepperTitle`, `StepperDescription`, `StepperSeparator`; контекст корня — весь результат,
контекст шага — результат `useStepperItem`; папка в `VAPOR_COMPONENTS`. Модель — `useControllable`. Шаги
регистрируются в `shallowReactive(Set)` (номер и `disabled`), доступность считается по ним, а не по
`data-disabled` в DOM; коллекция не нужна. Триггеры — общий `useRovingFocus` (`preferred` — текущий шаг,
`loop: false`, недостижимые пропускаются): одна точка табуляции вместо `tabindex=0` у каждого. Имя триггера —
`aria-labelledby="<сам триггер> <title>"` (номер + название: axe `label-content-name-mismatch`), ссылки на
title/description ставятся, только когда эти части привязаны.

SSR: шаги регистрируются при setup, то есть после рендера корня на клиенте, но до следующей разметки на сервере.
Поэтому `total` считается с монтирования (`0` на сервере и в первом клиентском рендере), а живой регион пуст до
первой смены шага: при загрузке ничего не объявляется, сервер и клиент совпадают. Флаг монтирования — `onMounted`
при наличии `getCurrentScope()`: в Vapor-компоненте `getCurrentInstance()` возвращает `null` (Vue 3.6), из-за
чего первая версия включала счёт сразу и ловила hydration mismatch только в Vapor.

**Breaking:** `hasNext`/`hasPrev` в слоте и expose — булевы (были функции); навигация возвращает `boolean`;
`aria-label="progress"` на корне убран (имя даёт `aria-label` потребителя); живой регион молчит до первой смены
шага; у `StepperSeparator` нет пропа `orientation` (атрибут `data-orientation` перекрывает часть) и `role`
(остался `aria-hidden`); триггер переходит по `click` (был `mousedown`), Enter/Space — нативные у кнопки;
недостижимые триггеры не в tab-порядке; слот `StepperItem` отдаёт ещё `reachable`; контекст —
`injectStepperContext` / `injectStepperItemContext`, типы `StepperRootContext`/`StepperDirection` удалены.

Тесты: спека во всех режимах VDOM/Vapor (50 на рендерер: состояния, имена и описания, linear и свободный режим,
next/back, отключённый шаг, disabled, SSR, agent, axe в четырёх состояниях, роуминг, вертикаль, RTL), логика (8),
API (4: expose, слот, `announceLabel`, ориентация разделителя атрибутом), kit scoped-тест (65 элементов),
legacy-тесты удалены. Размер: 12.7 КБ (было 13.8), Vapor 11.3 КБ. Перф VDOM против legacy: ×100 — update 13.9
против 41.3 мс (×3), mount 38.6 против 67.9 мс; ×1000 — update 515 против 2082 мс (×4), mount 443 против 837 мс
(у обоих ×1000 упирается в лимит теста 60 с, цифры собраны).

### 8.16. Фаза 3, forms: label (2026-12-09)

`useLabel({ for? })` с одной частью `root` (`for` и `mousedown`: второй клик двойного не выделяет текст),
оболочка `Label` (`as` по умолчанию `label`, `as="template"`); папка в `VAPOR_COMPONENTS`. Контекста нет — частей
одна. Agent-дескриптора нет: подпись не контрол, агент видит контрол по имени, которое она даёт. Для этого в kit
группа agent стала `agent: Spec | null` (явное «не контрол», а не забытая группа).

**Breaking:** нет. `Label` и `LabelProps` прежние, добавлен `useLabel`.

Тесты: спека во всех режимах VDOM/Vapor (24/22: `for` и имя контрола, клик фокусирует, обёртка переключает
чекбокс, без `for` фокус не двигается, двойной клик, SSR, axe), логика (1), API (2: `as`, template ref и `for` на
несуществующий id), kit scoped-тест (66 элементов), legacy-тесты удалены. Размер: 3.5 КБ (было 2.4: части и
`TemplateMerge` вместо одного `Primitive` — общий код с остальными компонентами), Vapor 1.9 КБ. Перф VDOM против
legacy: ×1000 — update 7.8 против 11.9 мс, mount 20.6 против 62.3 мс.

### 8.17. Фаза 3, disclosure: accordion (2026-12-09)

`useAccordion` (какие пункты открыты, `single`/`multiple`, `collapsible`, роуминг) и `useAccordionItem({ accordion,
value, disabled?, unmountOnHide? })` — это `useCollapsible` с управляемым `open` (открыт ли пункт в аккордеоне):
изменения идут через `onChange` в `accordion.setItemOpen`, закрытие единственного открытого без `collapsible`
отменяется `details.cancel()` в `onBeforeChange`. Отсюда бесплатно: presence с exit-анимациями, замер размера,
`hidden="until-found"` + `beforematch`, agent-дескриптор `collapsible` на каждый пункт (агент открывает секцию по
имени триггера). Части пункта — `item`, `header`, `trigger`, `content`: части collapsible плюс `data-orientation`,
`id` триггера, `role="region"` + `aria-labelledby` у контента, `aria-disabled` у триггера, пока он не может закрыть
свою секцию (WAI-ARIA accordion). Триггеры — общий `useRovingFocus` только для стрелок/Home/End (`loop` по умолчанию),
tabindex не трогаем: в аккордеоне все заголовки в tab-порядке. В `useCollapsible` добавлена опция `varName`
(`--<name>-content-height/width`), аккордеон пишет `--accordion-content-*`. Корень generic по `type`: `v-model` —
`string | undefined` при `single`, `string[]` при `multiple`, объединение без `type`. Оболочки `AccordionRoot`,
`AccordionItem`, `AccordionHeader`, `AccordionTrigger`, `AccordionContent` (контент без `as="template"`, как у
collapsible); контекст — весь результат; папка в `VAPOR_COMPONENTS`.

**Breaking:** `dir` по умолчанию из `ConfigProvider` (было `'ltr'`); триггер открытого пункта без `collapsible` —
`aria-disabled="true"`; события `contentFound` и `update:modelValue` прежние, тип `update:modelValue` зависит от
`type`; dev-предупреждение о несовпадении `type` и формы значения убрано (явный `type` побеждает молча); слот корня
отдаёт ещё `toggle` и `props`; контекст — `injectAccordionContext` / `injectAccordionItemContext`, типы
`AccordionRootEmits`/`AccordionContentEmits` удалены, добавлены `AccordionModel`, `AccordionValue`.

Тесты: спека во всех режимах VDOM/Vapor (закрыто по умолчанию и заголовки, single/collapsible/multiple, тип из
списка, CSS-переменные размера, find-in-page, отключённый пункт, disabled, SSR, agent через collapsible, axe в пяти
состояниях, Tab по всем триггерам, стрелки с переносом, Home/End, Enter/Space, пропуск отключённого, `loop: false`,
горизонталь в RTL), логика (5), API (4: expose и слот, уровень заголовка через `as`, `contentFound`, `forceMount`),
kit scoped-тест (71 элемент), legacy-тесты удалены; демо получило `AccordionHeader`. Размер: 14.0 КБ (как было),
Vapor 12.6 КБ; collapsible +0.3 КБ за `varName`. Перф VDOM: ×1 — update 0.14 против 0.24 мс, mount 0.34 против
0.62 мс; на ×100 legacy роняет вкладку бенча, новый — update 31.8 мс, mount 35.5 мс; ×1000 — update 751 мс
(сверхлинейно: каждая открывшаяся секция синхронно меряет себя в `useCollapsible`, layout на каждый пункт — кандидат
на пакетный замер в перф-фазе), mount 458 мс.

### 8.18. Фаза 3, overlays: alert-dialog (2026-12-09)

`useAlertDialog(options)` — это `useDialog` с `modal: true` и `kind: 'alert-dialog'` (в `useDialog` добавлена опция
`kind` для компонентов поверх него) плюс части `cancel` и `action`: обе — `close` диалога с
`data-alert-dialog-cancel`/`-action`, `cancel` ещё запоминает свой элемент (`cancelElement`). `useAlertDialogContent`
— `useDialogContent` с `role="alertdialog"`: `pointerDownOutside`/`focusOutside` приходят уже отменёнными (закрывают
только ответ или Escape), на `openAutoFocus` фокус идёт на свой cancel с `preventScroll`, если обработчик
пользователя не отменил событие. Свой cancel берётся из результата `useAlertDialog`, а не поиском по DOM и не через
`queueMicrotask`: ref привязывается раньше, чем срабатывает автофокус, так что два открытых алерта фокусируют каждый
свою кнопку. Корень даёт и контекст диалога, поэтому Trigger/Portal/Overlay/Title/Description — те же компоненты
dialog под своими именами. Оболочки `AlertDialogRoot`, `AlertDialogContent`, `AlertDialogCancel`, `AlertDialogAction`
(кнопки с `as="template"`); папка в `VAPOR_COMPONENTS`.

Найдено по пути (исправлено): **`mergeOntoElement` терял обработчик пользователя** при `as="template"`, если на
элементе и `v-bind="props"`, и свой `@click`: Vue передаёт их одним массивом `[part, own]`, а merge звал массив как
функцию (`first is not a function`). Теперь массив разворачивается, копия обработчика части отбрасывается (её
вызывает цепочка), свои идут первыми — тест в `mergeParts.test.ts`. `DialogTriggerProps` принимает `disabled` (демо
alert-dialog не проходило проверку типов).

**Breaking:** корень без `modal` и с `update:open: [boolean]` (было `boolean | undefined`), слот `open` — `boolean`;
`useAlertDialogContentContext` и `AlertDialogContentContext` → `injectAlertDialogContext` / `AlertDialogContext`
(весь результат), тип `AlertDialogRootEmits` удалён; Cancel/Action — свои кнопки, а не `DialogClose` (без `ref` на
компонент DialogClose); агент видит `alert-dialog`, а не `dialog`; добавлены `useAlertDialog`,
`useAlertDialogContent`.

Тесты: спека во всех режимах VDOM/Vapor (портал, имя и описание, фокус на Cancel, Cancel без действия и возврат
фокуса, Action со своим обработчиком, клик снаружи не закрывает, Escape закрывает, trap Tab между ответами,
defaultOpen, атрибуты своего элемента, SSR, agent, axe по body, Enter/Escape), логика (3), API (4: `preventScroll`,
отменённый `openAutoFocus`, два алерта, слот и ref контента), kit scoped-тест (74 элемента), legacy-тест удалён;
демо без изменений. Размер: 16.0 → 17.1 КБ (+1 КБ: `TemplateMerge` у Cancel/Action и composables), Vapor 15.6 КБ.
Перф VDOM (закрытые алерты): mount ×100 6.1 против 10.5 мс, ×1000 101 против 125 мс (медиана 73 против 111);
update ×1000 5.5 против 7.2 мс.

### 8.19. Фаза 3, overlays: drawer (2026-12-09)

`useDrawer(options)` — это `useDialog<DrawerChangeReason>` (`kind: 'drawer'`) плюс прежний движок жестов, который
переехал без изменений логики в `drawer/engine/` (`useDrawerEngine` — бывший `controls.ts`, а также gesture, snapping,
useSnapPoints, usePositionFixed, useScaleBackground, стили). Движок больше не владеет open-состоянием: читает
`dialog.open` и закрывает через `close(reason)` → `dialog.setOpen(false, { reason: 'swipe' | 'handle' })`, так что
«reason armed на следующий flip» (`armReason`/`pendingReason` с таймером) не нужен. Снап-точка — `useControllable`
(`v-model:active-snap-point`), `snapPoints` теперь реактивны (раньше читались один раз в setup). Settle-слушатель
(`animationEnd`) и подключение стилей переехали из оболочки в `useDrawer`. Вложенность — опция `parent: UseDrawerReturn`
вместо отдельной логики в `DrawerRootNested`. Части: `useDrawerContent` (= `useDialogContent` + атрибуты
`data-drawer-*` и pointer-обработчики через `mergeParts`; фокус при открытии остаётся на месте, клик снаружи закрывает
только модальный и dismissible, Escape — только dismissible), `useDrawerOverlay`, `useDrawerHandle` (части `handle` и
`hitArea`, машина tap/long-press/double-tap). `useDialog` стал generic по причинам изменений (`Reason`), чтобы
компоненты поверх него добавляли свои. Оболочки `DrawerRoot`, `DrawerRootNested` (общие props/emits в
`components/rootOptions.ts`), `DrawerContent`, `DrawerOverlay`, `DrawerHandle`; Trigger/Close/Portal/Title/Description
— компоненты dialog под своими именами (корень даёт и контекст диалога). Папка в `VAPOR_COMPONENTS`.

**Breaking:** причины в `update:open` — общие `ChangeDetails` (`reason`, `source`, `event`) с `'press' | 'escape' |
'outside' | 'close' | 'swipe' | 'handle'` вместо `'trigger-press' | 'escape-key' | 'outside-press' | 'close-press' |
'handle-press' | 'swipe'`; смена привязанного `open` снаружи больше не эмитит `update:open` (как у всех компонентов),
эффекты закрытия (`close`, сброс снап-точки) срабатывают по-прежнему; проп `nested` убран (это `DrawerRootNested`);
`DrawerContent` теперь эмитит `escapeKeyDown` и `pointerDownOutside`; `fadeFromIndex` — просто `number`; контекст —
`injectDrawerContext` (весь результат), `DrawerRootContext`/`injectDrawerRootContext` и типы
`DrawerOpenChangeReason`/`DrawerOpenChangeDetails` удалены; Trigger и Close — сами компоненты dialog.

Тесты: спека во всех режимах VDOM/Vapor (закрыт, портал с именем/описанием и `data-drawer-*`, Close, Escape с
возвратом фокуса, свайп за порог, тап по ручке, не-dismissible, не-модальный без оверлея, defaultOpen, атрибуты своего
элемента, SSR, agent, axe в трёх состояниях, Enter/Escape), логика (5: части, причины, снап-точка controlled/
uncontrolled, цикл по тапу с double-tap, вложенный), прежние тесты как `drawer.api.test.ts` (жесты, захват указателя,
скролл-контейнеры, фаза жизненного цикла, снап-точки — с новыми причинами) и юнит-тесты `drawer.gesture`/`drawer.snapping`,
kit scoped-тест (76 элементов); демо без изменений. Размер: 30.8 → 33.1 КБ (слой composables), Vapor 32.3 КБ; dialog
и alert-dialog −0.6 КБ, `core/parts` +0.4 КБ — `mergeParts` уехал в общий чанк.
Перф VDOM (закрытые drawer'ы): mount ×100 13.5 против 22.8 мс, ×1000 334 против 455 мс; update ×1000 5.7 против
14.8 мс (старый корень пересоздавал `DialogRoot` и держал свой `watch` на каждый drawer).

### 8.20. Фаза 3, overlays: popper (2026-12-09)

Строительный блок якорных оверлеев, без роли и агента. `usePopper()` хранит якорь (`anchor`, `setAnchor`);
`usePopperAnchor({ popper, reference? })` делает якорем привязанный элемент или виртуальную ссылку (последний
привязанный побеждает, при размонтировании свой якорь снимается); `usePopperContent({ popper, side, align, …, onPlaced })`
— floating-ui (`useFloating` + offset/flip/shift/size/arrow/transformOrigin/hide, `autoUpdate` только пока оба
элемента в странице) с частями `wrapper` (позиция, `--popper-*`) и `content` (`data-side`/`data-align`, анимация ждёт
первой позиции), плюс `update` для ручной перепозиции; `usePopperArrow({ content, width, height, rounded })` — части
`wrapper`, `arrow`, `svg` и `path`. Все опции — `MaybeRefOrGetter`. Добавлены `SIDE_OPTIONS`/`ALIGN_OPTIONS`.
Оболочки `PopperRoot`, `PopperAnchor`, `PopperContent`, `PopperArrow` (все с `as="template"` и слотом `props`);
папка в `VAPOR_COMPONENTS`.

**Контракт компонентов сохранён** — на popper стоят tooltip, hover-card, popover, menu/dropdown/context-menu/menubar,
select, combobox, date-picker (их 409 тестов прошли без изменений). Для этого: `PopperContent` отдаёт `$el` = элемент
контента, а не обёртку (`defineExpose({ $el })`; на этом держится `useForwardExpose` всех потребителей), атрибуты
идут на контент (`inheritAttrs: false` + `mergeProps(attrs, content)` в рендере — `attrs` не реактивен); у
`PopperAnchor` в `as="template"` атрибуты родителя сливаются на элемент пользователя (меню передают через якорь свои
`class`/`data-state`; `TemplateMerge` их иначе отбрасывает), в остальных режимах проходят сами — без
`inheritAttrs: false`, чтобы vue-tsc не сужал допустимые атрибуты. Ограничение, как и было: `<style scoped>` родителя
не достаёт до контента (scope id на обёртке), kit scoped-тест его исключает.

**Breaking (только для прямого использования контекстов):** `usePopperRootContext`/`usePopperContentContext` →
`injectPopperContext`/`injectPopperContentContext` (результаты composables; снаружи их никто не использовал).

Тесты: спека во всех режимах VDOM/Vapor (снизу по центру с отступом на стрелку и `placed`, сторона/выравнивание/отступ,
flip у края экрана, `--popper-anchor-width` и transform origin, стрелка, атрибуты на контенте, свой элемент, SSR,
axe), логика (4), прежний тест как `popper.api.test.ts` (виртуальные ссылки, стрелка: svg, размеры, rounded, свой path,
`as="template"`), kit scoped-тест (78 элементов). Размер: popper 5.5 → 7.5 КБ — сам чанк 4.3 КБ, остальное — общий
`core/parts`, который потребители-legacy раньше не тянули (у них +3.6 КБ: `Primitive` и `core/parts` вместе, пока они
не мигрируют). Перф VDOM (размещённые popper'ы, update = смена стороны у всех): mount ×100 17.2 против 20.1 мс,
×1000 334 против 365 мс; update ×100 10.0 против 15.6 мс, ×1000 137 против 179 мс (и без хвоста legacy до 941 мс).

### 8.21. Фаза 3, overlays: popover (2026-12-09)

Popover — это dialog с popper. `usePopover(options)` = `useDialog({ modal: false по умолчанию, kind: 'popover' })` +
`usePopper()`. Триггер получает свой id; контент назван им (`labelledBy`) и размещается относительно триггера, пока не
привязан `usePopoverAnchor` (счётчик якорей: пока он больше нуля, триггер не ставит себя якорем, поэтому порядок якоря
и триггера в шаблоне не важен). `usePopoverContent` = `useDialogContent` (фокус, Escape, клик/фокус снаружи, у modal —
скрытие страницы, блок прокрутки и ловушка Tab) + `usePopperContent` с частями `wrapper` и `content` и переменными
`--popover-*`. Пока контент на экране, у краёв страницы стоят focus guards. Оболочки: `PopoverRoot`,
`PopoverTrigger`, `PopoverAnchor`, `PopoverPortal` (по `rendered`, как у dialog), `PopoverContent`, `PopoverClose`;
`PopoverArrow` — это `PopperArrow`. Все с `as="template"` и слотом `props`. Папка в `VAPOR_COMPONENTS`, агент — `popover`.
Props, emits и `$el` контента прежние: демо и старый тест (`popover.api.test.ts`, плюс `popover.collisions.test.ts`)
прошли без изменений.

**Попутно исправлено и добавлено:**
- `useAutoFocus` (core/behaviors/focus) был построен на `watchPostEffect`. Перевод фокуса синхронно запускает обработчики
  чужих компонентов (соседний немодальный оверлей закрывается по focus-outside), эффект отслеживал прочитанное ими и
  перезапускался — с ложным unmount-auto-focus. В итоге закрывшийся popover возвращал фокус на свой триггер и этим
  закрывал открывшийся рядом немодальный dialog. Теперь это `watch` по контейнеру; регрессионный тест в
  `popover.api.test.ts`. Касается всех диалогов и legacy `FocusScope`.
- `usePopperContent` передаёт floating-ui элемент только после post-flush: Vapor ставит ref до вставки элемента (у
  телепортированного он ещё во фрагменте), и `autoUpdate` падал на `getComputedStyle`.
- `useDialogContent({ labelledBy })` — имя по чужому элементу, пока нет заголовка (без dev-предупреждения о заголовке).
- toolkit: `acquireFocusGuard(namespace?)` — focus guards вне жизненного цикла компонента, с общим счётчиком
  `useFocusGuard`; на нём popover ставит guards по состоянию, а не по монтированию.
- Слот `props` у `PopperContent`/`PopoverContent` типизирован как `PartBindings` (`:ref="props.ref"` проходит vue-tsc).

**Отличия от прежнего:** `aria-controls` у триггера — только пока контент в странице (как у dialog: ссылка должна
разрешаться); `PopoverPortal` рендерит Teleport только пока popover на экране; `usePopoverContext` →
`injectPopoverContext` (результат `usePopover`). Ограничение scoped-стилей у контента — как у popper.

Тесты: спека во всех режимах VDOM/Vapor (открытие под триггером с именем от него и фокусом внутри, переменные и
стрелка, Close/Escape с возвратом фокуса, клик снаружи без возврата, повторный клик по триггеру, focus guards, modal,
якорь, defaultOpen, свой элемент, SSR, агент, axe в трёх состояниях), логика (5), kit scoped-тест (81).
Размер: popover 24.6 → 22.7 КБ (Vapor 21.9 КБ); dialog и alert-dialog +0.6 КБ — общие `useDialog`/`useDialogContent`
и `useFocusScope`/`useDismissable` теперь отдельные чанки, которые делят с popover (кода в dialog прибавилось на
десятки байт). Перф VDOM (закрытые popover'ы, update = текст всех триггеров): mount ×100 5.1 против 20.5 мс, ×1000
103 против 231 мс (медиана 64 против 204); update ×100 0.52 против 0.49 мс, ×1000 7.1 против 5.2 мс — триггер
теперь сливает части dialog и popover в одном computed, это +2 мкс на popover при обновлении.

### 8.22. Фаза 3, overlays: hover-card (2026-12-09)

Три composable:
- `useHoverCard(options)` — состояние через `useControllable` с причинами `hover`, `focus`, `leave`, `blur`, `escape`,
  `outside`, `scroll`; задержки `openDelay`/`closeDelay` (геттеры); `show`/`hide` по таймерам; `hide` не закрывает,
  пока в карточке выделен текст или нажат указатель; `rendered` для портала (presence, как у dialog); popper;
  агент `hover-card` (элемент — триггер, `owns` — карточка).
- `useHoverCardTrigger({ hoverCard, reference })` — якорь popper (`usePopperAnchor`), `data-state`, метки grace-area,
  pointerenter/leave без touch, focus/blur.
- `useHoverCardContent({ hoverCard, ...опции popper })` — `usePopperContent` + `useDismissable` (focus-outside
  не закрывает) + `useGraceArea`; ссылки карточки вне Tab-порядка; выделение текста удерживается в карточке;
  прокрутка того, что держит триггер, закрывает её; переменные `--hover-card-*`.

Оболочки `HoverCardRoot`, `HoverCardTrigger` (`<a>`, ссылочные атрибуты типизированы — ушла давняя ошибка типов
демо), `HoverCardPortal` (Teleport только пока карточка на экране), `HoverCardContent`; `HoverCardArrow` = `PopperArrow`.
Папка в `VAPOR_COMPONENTS`. Props, emits и `$el` прежние, демо без изменений.

**Исправлено:** при `closeDelay: 0` до карточки нельзя было довести указатель — отложенная проверка ухода с триггера
срабатывала, когда grace area уже отпустила указатель (он на карточке). Теперь она пропускает и указатель над карточкой.

**Отличие:** старый тест «controlled v-model» ждёт отката на один tick дольше — неподтверждённое владельцем изменение
откатывается на следующей микрозадаче (`useControllable`, как у всех мигрированных компонентов).

**Kit:** опция спеки `hover: true` — перед каждым монтированием (и гидратацией) указатель уводится в угол страницы:
Chrome наводит указатель, оставшийся от прошлого теста, на то, что новая раскладка под ним поставила.

Тесты: спека во всех режимах VDOM/Vapor (наведение открывает под триггером в портале, переменные и стрелка, переход
указателя на карточку, уход закрывает, задержка открытия, фокус/blur и Tab-порядок, Escape, defaultOpen, свой элемент,
SSR, агент, axe), логика (4, на фейковых таймерах), прежний тест как `hover-card.api.test.ts`, kit scoped-тест (82).
Размер: hover-card 21.0 → 21.6 КБ (агент, причины изменений, presence для портала), Vapor 20.8 КБ. Перф VDOM
(закрытые карточки, update = текст всех триггеров): mount ×100 5.5 против 20.3 мс, ×1000 64 против 245 мс; update
×100 0.45 против 0.53 мс, ×1000 8.0 против 10.2 мс (Teleport больше не рендерится у закрытых карточек).

### 8.23. Фаза 3, overlays: tooltip (2026-12-09)

Четыре composable:
- `useTooltipProvider(options)` — общие настройки группы (геттеры) и ритм наведения: первый tooltip ждёт
  `delayDuration`, следующие открываются сразу, пока один открыт или только что закрылся (`skipDelayDuration`);
  `isPointerInTransit` для grace area. Tooltip без провайдера получает свой.
- `useTooltip(options)` — состояние через `useControllable` с причинами `hover`, `focus`, `leave`, `blur`, `press`,
  `escape`, `outside`, `scroll`, `replaced`; свои настройки поверх провайдерских; `show` (задержка или сразу), `leave`;
  `state` (`closed`/`delayed-open`/`instant-open`); один `watch(open)` уведомляет провайдер и рассылает
  `TOOLTIP_OPEN_EVENT` (с id), другие открытые закрываются с причиной `replaced` — и при controlled-изменениях;
  `rendered` для портала; popper; агент `tooltip` (элемент — триггер, `owns` — содержимое).
- `useTooltipTrigger({ tooltip, reference })` — якорь popper, `aria-describedby` пока открыт, `data-state` и
  `data-tooltip-state` (для слияния с другим behavior, §3.4), метки grace-area; наведение без touch, фокус (с
  `ignoreNonKeyboardFocus`), нажатие закрывает, фокус после нажатия не открывает.
- `useTooltipContent({ tooltip, ariaLabel, ...опции popper })` — `usePopperContent` (сверху по умолчанию, значения
  по умолчанию из `content` провайдера) + `useDismissable` (focus-outside не закрывает) + `useGraceArea` (без
  содержимого при `disableHoverableContent` — уход с триггера закрывает); прокрутка того, что держит триггер,
  закрывает; part `label` — скрытый `role="tooltip"` с `labelText` (`ariaLabel`, иначе текст содержимого).

Оболочки `TooltipProvider`, `TooltipRoot`, `TooltipTrigger` (`<button>`), `TooltipPortal` (Teleport только пока
tooltip на экране), `TooltipContent`; `TooltipArrow` = `PopperArrow`; `TooltipContentHoverable`/`TooltipContentImpl` —
алиасы `TooltipContent` (выбор варианта теперь внутри). Папка в `VAPOR_COMPONENTS`. Props, emits и `$el` прежние,
демо без изменений. Контексты переименованы в `inject*`/`provide*`, как у остальных мигрированных.

**Исправлено:** слушатель `pointerup` после нажатия на триггер вешался с `once` и оставался на документе, если
компонент размонтировали посреди нажатия: теперь снимается явно и при dispose (kit-проверка утечек его и поймала).

**Отличие:** старый тест «controlled v-model» ждёт отката на один tick дольше (как у hover-card). В Vapor текст метки
берётся без комментариев-якорей фрагментов.

Тесты: спека во всех режимах VDOM/Vapor (наведение открывает над триггером в портале и описывает его, переменные и
стрелка, переход на содержимое, `disableHoverableContent`, уход закрывает, задержка и `delayed-open`, Tab/blur,
нажатие, Escape, defaultOpen, свой элемент, SSR, агент, axe), логика (4, на фейковых таймерах; «один за раз» — в
api-тесте, ему нужен `document`), прежний тест как `tooltip.api.test.ts`, kit scoped-тест (83).
Размер: tooltip 26.6 → 23.0 КБ (старый вырос вместе с popper, §8.20; без своей копии варианта hoverable и
`VisuallyHidden`), Vapor 22.3 КБ. Перф VDOM (закрытые tooltip в провайдере, update = текст всех триггеров): mount ×100
6.8 против 18.8 мс, ×1000 108 против 228 мс (медиана 68 против 188); update ×100 0.43 против 0.59 мс, ×1000 5.4
против 8.8 мс.

### 8.24. Фаза 3, menus: menu (2026-12-26)

Базовый блок всех меню (`dropdown-menu`, `context-menu`, `menubar`), девять composables:
- `useMenu(options)` — состояние через `useControllable` с причинами `trigger`, `select`, `escape`, `outside`,
  `hover`, `keyboard`, `parent`; вложенность через `parent: UseMenuReturn` (подменю наследует `dir`, `modal` и `root`,
  синхронно закрывается вместе с родителем и регистрирует свои открытые контейнеры в `treeElements` родителя, чтобы
  модальный `hideOthers` не скрывал телепортированные подменю от скринридеров); `rendered` по `presence` для портала;
  общий флаг `useIsUsingKeyboard()`; агент `menu` (`setOpen` и `select` по индексу или тексту пункта).
- `useMenuContent({ menu, loop, disableOutsideScroll, keymap, ...опции popper })` — `usePopperContent` (снизу-вначале
  у корня, сбоку с учётом `dir` у подменю) + `useRovingFocus` (`vertical`, `dir`, `loop`, `keymap`) + `useFocusScope`
  + `useDismissable` + `acquireFocusGuard` + `useBodyScrollLock` + `hideOthers(menu.treeElements)`; фокус при открытии
  с клавиатуры уходит на первый доступный пункт, от указателя остаётся на контейнере до нажатия клавиш (`FIRST_KEYS`/
  `LAST_KEYS`); удержание `Tab` внутри; typeahead с пропуском текстовых полей и защитой `Space` во время набора;
  отслеживание направления указателя (`pointerDir`) и треугольника `graceIntent` к открытому подменю; закрытие подменю
  по `SUB_CLOSE_KEYS` с возвратом фокуса на его триггер; изоляция всплытия клавиш через портал по
  `[data-primitives-menu-content]`; переменные `--primitives-menu-content-*`.
- `useMenuItem({ content, disabled, textValue, onSelect, activate })` — пункт коллекции roving focus, подсветка
  наведением мыши (вне grace-треугольника) и возврат фокуса на контейнер при уходе, drag-select по `pointerup`,
  сброс выделения текста в Firefox, отменяемое DOM-событие `ITEM_SELECT` (`menu.itemSelect`), закрывающее `menu.root`.
- `useMenuCheckboxItem`, `useMenuRadioGroup<T>`/`useMenuRadioItem<T>` (с `by` и связкой `useMenuGroup`),
  `useMenuItemIndicator` (`usePresence`), `useMenuGroup` (`group` + `label` через `aria-labelledby`),
  `useMenuSeparator`, `useMenuSubTrigger` (якорь подменю, таймер наведения с отменой при закрытии родителя, 5-точечный
  полигон grace-области на 300 мс, `SUB_OPEN_KEYS`/`SUB_CLOSE_KEYS`).

Оболочки: `MenuRoot`, `MenuSub`, `MenuPortal` (Teleport пока `rendered`), `MenuContent`, `MenuSubContent`, `MenuItem`
(алиас `MenuItemImpl`), `MenuCheckboxItem`, `MenuRadioGroup`, `MenuRadioItem`, `MenuItemIndicator`, `MenuGroup`,
`MenuLabel`, `MenuSeparator`, `MenuSubTrigger`; `MenuAnchor` = `PopperAnchor`, `MenuArrow` = `PopperArrow`. Все
визуальные оболочки поддерживают `as="template"` со слотом `props`. Папка в `VAPOR_COMPONENTS`.

**Попутно исправлено в `core/behaviors` и `test/kit`:**
- `useFocusTrap`: `MutationObserver` больше не перехватывает фокус при `focusScope.paused` (открытие/закрытие
  вложенного подменю не крадёт фокус обратно в родительское меню), а `lastFocusedElement` обновляется и на `focusin`
  при паузе.
- `useAutoFocus`: при размонтировании приглушённого (`paused`) слоя событие `AUTOFOCUS_ON_UNMOUNT` рассылается, но
  фокус на старый элемент не откатывается поверх нового активного слоя (переключение меню в `Menubar`).
- `useDismissable`: общий `useEscapeKey` запускается в detached `effectScope(true)`, чтобы закрытие первого слоя при
  живом втором не снимало глобальный слушатель `Escape`.
- `test/kit/a11y.ts`: фоновые деревья, временно помеченные `[data-aria-hidden]` через `hideOthers` при открытом
  модальном слое, исключаются из `axe.run` (эвристика `isModalOpen` в `axe-core` знает только `role="dialog"`, но не
  модальные `role="menu"` и `role="listbox"`).

Тесты: спека во всех режимах VDOM/Vapor (портал с группами/метками/разделителями/стрелкой и CSS-переменными, выбор
пункта и `disabled`, `CheckboxItem` с `preventDefault`, `RadioGroup`, вложенное подменю и закрытие всего дерева,
последовательный `Escape`, модальная изоляция и `modal: false`, `disableOutsideScroll: false`, `defaultOpen`, свой
элемент в `as="template"`, отсутствие утечек, SSR, агент, axe в 4 состояниях, клавиатура APG + typeahead с пробелом +
подменю в LTR/RTL + удержание `Tab`), логика (5), объединённый `menu.api.test.ts` (26), kit scoped-тест (93).
Размер: `menus/menu` 34.2 → 31.8 КБ (−2.4 КБ), Vapor 31.2 КБ. Перф (закрытые меню): VDOM mount ×100 6.0 мс, ×1000
114 мс (p75 66 мс), update ×1000 4.4 мс; Vapor mount ×100 2.3 мс, ×1000 36.8 мс, update ×1000 0.41 мс.

### 8.25. Фаза 3, menus: dropdown-menu (2026-12-26)

Тонкая надстройка над `useMenu` / `useMenuContent` с собственным триггером-кнопкой, три composable:
- `useDropdownMenu(options)` — делегирует в `useMenu({ ...options, kind: 'dropdown-menu', opener: triggerElement })`,
  хранит `triggerId` и `triggerElement`, привязывает агентский дескриптор `dropdown-menu` к триггеру (`owns` — контент).
- `useDropdownMenuTrigger({ menu, disabled, reference })` — якорь popper (`usePopperAnchor`) со стабильной функцией
  `setTriggerRef` во втором аргументе `definePart` (иначе при повторном рендере `mergeParts` пересоздаёт замыкание ref и
  сбрасывает `triggerElement` до возврата фокуса); `type="button"` и `disabled` только на нативном `<button>` (в том
  числе при `as="template"`), `aria-haspopup="menu"`, `aria-expanded`, `aria-controls` только пока меню в DOM; открытие/
  закрытие по левому `pointerdown` (без `ctrlKey`), открытие по `Enter`/`Space`/`ArrowDown`, по `ArrowUp` — с фокусом на
  последнем доступном пункте.
- `useDropdownMenuContent({ menu, ...опции useMenuContent })` — работает и для корневого меню, и для `SubContent`:
  прокидывает `aria-labelledby` от `triggerId` корня, подавляет повторное открытие при `pointerDownOutside` по самому
  триггеру, возвращает фокус на `triggerElement` при модальном закрытии и отменяет возврат при клике/фокусе снаружи
  немодального меню; зеркалит CSS-переменные `--primitives-dropdown-menu-content-*` и `--primitives-dropdown-menu-trigger-*`.

Оболочки: `DropdownMenuRoot`, `DropdownMenuTrigger`, `DropdownMenuContent`, `DropdownMenuSubContent`; остальные 12 частей
(`Portal`, `Sub`, `SubTrigger`, `Group`, `Label`, `Item`, `CheckboxItem`, `RadioGroup`, `RadioItem`, `ItemIndicator`,
`Separator`, `Arrow`) реэкспортируются напрямую из `menus/menu` без лишних SFC-обёрток. Папка в `VAPOR_COMPONENTS`,
триггер добавлен в `ScopedShells.vue`.

**Попутно исправлено в `core/behaviors/focus`:**
- `useFocusTrap`: обработчики `focusin`, `focusout` и `MutationObserver` теперь проверяют `toValue(trapped)` в начале
  вызова. Когда `open` становится `false`, post-flush очистка `watchPostEffect` ещё не успевает снять слушатели
  `document`, и синхронный `triggerElement.focus()` в `onCloseAutoFocus` перехватывался уходящей ловушкой обратно в
  размонтируемое меню (фокус падал на `document.body`).

Тесты: спека во всех режимах VDOM/Vapor (50/50 в VDOM и 50/50 в Vapor: портал, CSS-переменные и стрелка, выбор пунктов,
`CheckboxItem`, `RadioGroup`, вложенное подменю, `Escape` с возвратом фокуса, клик снаружи и повторный клик по триггеру,
`modal: false`, `defaultOpen`, `disabled` триггер, `as="template"` на кастомном элементе без лишнего `type="button"`,
отсутствие утечек, SSR, агент, axe в 4 состояниях, клавиатура APG + `ArrowUp` на последний пункт + подменю LTR/RTL),
логика (3), объединённый `dropdown-menu.api.test.ts` с проверками коллизий (16), kit scoped-тест (94).
Размер: `menus/dropdown-menu` 39.8 → 35.8 КБ (−4.0 КБ), Vapor 35.3 КБ. Перф (закрытые меню, update = текст триггеров):
VDOM mount ×100 5.8 мс, ×1000 109 мс (p75 61 мс), update ×1000 4.9 мс; Vapor mount ×100 2.9 мс, ×1000 30.4 мс, update
×1000 0.37 мс.

### 8.26. Фаза 3, menus: context-menu (2026-12-26)

Контекстное меню от точки курсора или долгого касания поверх `useMenu` / `useMenuContent`, три composable:
- `useContextMenu(options)` — всегда стартует закрытым (контекстное меню не имеет начальной точки до правого клика),
  держит мономорфный виртуальный якорь `point` + `virtualRef` (`getBoundingClientRect`), `openAt(x, y)` привязывает
  popper к точке и открывает меню (при повторном вызове по открытому меню обновляет координаты на месте), `pressOpenDelay`
  (по умолчанию 700 мс), агент `context-menu` (при `setOpen(true)` от агента центрирует виртуальный якорь по
  `triggerElement`).
- `useContextMenuTrigger({ menu, disabled })` — зона вызова со статическим стилем `WebkitTouchCallout: 'none'` и
  `pointerEvents: 'auto'` (чтобы правый клик в другой точке триггера переставлял открытое модальное меню даже при
  `body { pointer-events: none }`); синхронный `contextmenu` проверяет `event.defaultPrevented` (вложенные триггеры не
  перебивают внутренний) и вызывает `event.preventDefault()`; долгое нажатие для `touch`/`pen` с отменой при сдвиге
  ≥ 10 px, `pointerup`, `pointercancel` или переключении `disabled` и очисткой таймера при dispose.
- `useContextMenuContent({ menu, ...опции useMenuContent })` — у корня фиксирует позиционирование у курсора (`side`
  с учётом `dir`: `right` в LTR, `left` в RTL; `align: 'start'`, `sideOffset: 2`), у `SubContent` оставляет настраиваемые
  пропы popper; правый клик внутри триггера не гасит меню через `interactOutside` до прихода нового `contextmenu`;
  сохраняет внешний фокус при закрытии кликом снаружи; зеркалит `--primitives-context-menu-content-*` и
  `--primitives-context-menu-trigger-*`.

Оболочки: `ContextMenuRoot` (без `open`/`defaultOpen`, но с `update:open`), `ContextMenuTrigger` (`<span>` с
`mergeProps(attrs, trigger)`, чтобы пользовательский `:style` сливался с базовым `WebkitTouchCallout`),
`ContextMenuContent` (`Omit` заблокированных курсорных пропов позиционирования), `ContextMenuSubContent`; остальные 11
частей (`Portal`, `Sub`, `SubTrigger`, `Group`, `Label`, `Item`, `CheckboxItem`, `RadioGroup`, `RadioItem`,
`ItemIndicator`, `Separator`, `Arrow`) реэкспортируются из `menus/menu`. Папка в `VAPOR_COMPONENTS`, триггер добавлен в
`ScopedShells.vue`.

Тесты: спека во всех режимах VDOM/Vapor (50/50 в VDOM и 50/50 в Vapor: открытие по `contextmenu` в точке клика с
подавлением нативного меню и перестановка в новую точку, long-press `touch` и отмена при сдвиге > 10 px, вложенные
триггеры, `disabled`, слияние пользовательского `:style`, выбор пунктов/`CheckboxItem`/`RadioGroup`/подменю, `Escape`,
клик снаружи, `modal: false`, `as="template"`, отсутствие утечек, SSR, агент, axe в 3 состояниях, клавиатура APG +
подменю LTR/RTL), логика (3, с фейковыми таймерами), `context-menu.api.test.ts` (15), kit scoped-тест (95).
Размер: `menus/context-menu` 36.7 → 36.1 КБ (−0.6 КБ), Vapor 35.6 КБ. Перф (закрытые меню, update = текст триггеров):
VDOM mount ×100 5.6 мс, ×1000 114 мс (p75 66 мс), update ×1000 9.5 мс; Vapor mount ×100 2.9 мс, ×1000 45.4 мс (p75
35.7 мс), update ×1000 0.38 мс.

### 8.27. Фаза 3, menus: menubar (2026-12-26)

Горизонтальная панель выпадающих меню поверх `useMenu` / `useMenuContent` + `useRovingFocus` + `useTypeahead`, четыре
composable:
- `useMenubar(options)` — активное меню `value` (`string | undefined`) через `useControllable` с причинами `trigger`,
  `hover`, `keyboard`, `select`, `escape`, `outside` (включая синхронный сброс при внешнем присвоении `model.value =
  undefined`); горизонтальный `useRovingFocus` с одним tab stop (запоминает последний активный/сфокусированный триггер
  `lastTabStop`); typeahead по триггерам через `useTypeahead` на обычном `onKeydown` корня (без `.capture` и коллизий
  `e._vts` в `@vue/runtime-dom`); `openAdjacent(from, ±1)` для переключения между соседними доступными меню с учётом
  `loop`, плюс защита `closeMenu(menuValue)` от гонок при переключении; агент `menubar` (`value`, `open`, `items`,
  действия `setValue` и `close`).
- `useMenubarMenu({ menubar, value, id })` — связывает одно немодальное `useMenu({ modal: false })` с `menubar.value`,
  хранит `triggerId`, `contentId`, `triggerElement` и `entrySide` (`first`/`last`).
- `useMenubarTrigger({ menu, disabled, textValue, nativeButton })` — пункт горизонтальной панели (`role="menuitem"`,
  `aria-haspopup="menu"`, `tabindex` от `roving`, `data-highlighted`, `data-value`, условный `aria-controls`), якорь
  popper со стабильным `setTriggerRef`; левый `pointerdown` (без `ctrlKey`) переключает меню, движение мыши
  (`pointermove` с проверкой координат) переключает уже открытую панель на соседнее меню, `Enter`/`Space`/`ArrowDown`
  открывают на первом пункте, `ArrowUp` — на последнем.
- `useMenubarContent({ menu, ...опции useMenuContent })` — работает и для корневого меню, и для вложенных `SubContent`
  (находит корневой `UseMenubarMenuReturn` по цепочке `menu.parent` даже в чистом composable-режиме без `inject`):
  переключает соседние меню панели по `ArrowLeft`/`ArrowRight` (с учётом `dir` в т.ч. внутри `SubContent`, не перебивая
  открытие подменю на `[data-primitives-menubar-subtrigger]`); подавляет ложный `outside`-dismiss при нажатии/фокусе на
  доступные триггеры самой панели; возвращает фокус на триггер только при полном закрытии панели без взаимодействия
  снаружи; зеркалит `--primitives-menubar-content-*` и `--primitives-menubar-trigger-*`.

Оболочки: `MenubarRoot` (со слотом `{ props, modelValue }`), `MenubarMenu` (со слотом `{ open }`), `MenubarTrigger`,
`MenubarContent`, `MenubarSubContent`; остальные 12 частей (`Portal`, `Sub`, `SubTrigger`, `Group`, `Label`, `Item`,
`CheckboxItem`, `RadioGroup`, `RadioItem`, `ItemIndicator`, `Separator`, `Arrow`) реэкспортируются напрямую из
`menus/menu` (`useMenuSubTrigger` сам ставит `data-primitives-menubar-subtrigger` внутри `menubar` и не глотает
`SUB_CLOSE_KEYS` при закрытом подменю). Папка в `VAPOR_COMPONENTS`, `MenubarRoot` и `MenubarTrigger` в `ScopedShells.vue`.

**Попутно исправлено в `menus/menu` и `core/behaviors`:**
- `useMenuContent`: в немодальном меню (`modal: false`) `onFocusOutside` и `onPointerDownOutside` теперь пропускают
  цели внутри `menu.treeElements` — иначе при открытии телепортированного подменю с клавиатуры фокус на пункте подменю
  воспринимался родительским немодальным меню как уход фокуса наружу и закрывал его.
- `useRovingFocus`: резервный `tabStop` при отсутствии `focused` и `preferred` берёт первый доступный пункт в порядке
  регистрации (`firstEnabled()` за $O(1)$), а не через `enabled()[0]` с сортировкой `compareDocumentPosition` — сортировка
  подписывала `tabStop` на `element` всех $N$ пунктов и давала квадратичную деградацию ($O(N^2 \log N)$ чтений DOM) при
  монтировании/размонтировании больших групп (100+ триггеров в одной панели). Навигация клавишами (`move`) и `entries()`
  по-прежнему сортируют по порядку в документе.

Тесты: спека во всех режимах VDOM/Vapor (56/56 в VDOM и 56/56 в Vapor: один roving tab stop, портал и CSS-переменные,
переключение меню наведением мыши, повторный клик по триггеру и клик снаружи без кражи фокуса, `CheckboxItem`/
`RadioGroup`/подменю, `disabled` на панели и триггере, `defaultValue`, `as="template"`, отсутствие утечек, SSR, агент,
axe в 5 состояниях, клавиатура APG на триггерах + typeahead + `ArrowUp` на последний пункт + переключение открытых меню
и подменю в LTR и RTL), логика (3), объединённый `menubar.api.test.ts` (22), kit scoped-тест (97).
Размер: `menus/menubar` 43.4 → 39.2 КБ (−4.2 КБ), Vapor 38.7 КБ. Перф (1 панель с `n` закрытыми меню, update = текст
всех триггеров): VDOM mount ×100 7.1 мс (p75 6.1 мс), ×1000 259 мс (p75 216 мс), update ×1000 8.0 мс; Vapor mount ×100
3.2 мс (p75 2.8 мс), ×1000 48.1 мс (p75 46.0 мс), update ×1000 0.43 мс.

### 8.28. Фаза 3, menus: toolbar (2026-12-26)

Панель инструментов с единым roving tab stop поверх `useRovingFocus`, `useToggleGroup` и `useToggle`, шесть composables:
- `useToolbar(options)` — `orientation` (`horizontal`/`vertical`), `dir` (из `ConfigProvider`), `loop`, `disabled`,
  `currentTabStopId` через `useControllable` (`focus`/`keyboard`, включая синхронный сброс при внешнем `null`/
  `undefined`), `useRovingFocus<string>`; вход фокуса на контейнер (`toolbar.entryFocus`, `onEntryFocus`,
  `preventScrollOnEntryFocus`) перебрасывает фокус на активный доступный элемент; синхронный `onItemShiftTab()` снимает
  `tabindex` с контейнера прямо во время `keydown` (`Shift+Tab`), чтобы нативный обратный `Tab` в браузере не застревал
  на обёртке, и сбрасывает флаг по `blur` и `focusout` за пределы панели; агент `toolbar` (автоматический `press` по
  доступным кнопкам панели).
- `useToolbarButton({ toolbar, id, disabled, nativeButton })` — кнопка панели в `toolbar.roving` с проверками
  `event.target === event.currentTarget` (вложенные поля ввода не перехватываются) и `Shift+Tab`, `type="button"` и
  `disabled` только на `<button>`.
- `useToolbarLink({ toolbar, id, disabled })` — ссылка в `toolbar.roving` с активацией `click()` по `Space`.
- `useToolbarSeparator({ toolbar, orientation, decorative })` — разделитель с автоматической инверсией ориентации панели
  (`horizontal` → `vertical`) и `decorative` (`role="none"` без `aria-orientation`).
- `useToolbarToggleGroup<V>` и `useToolbarToggleItem` — адаптируют `useToggleGroup` (`rovingFocus: false`, наследование
  `orientation`, `dir` и `disabled` от панели) и напрямую сливают части `useToggle` + `useToolbarButton` через
  `mergeParts` со стабильным `setItemRef` (работает в Vapor и `ScopedShells` без VDOM-клонирования VNode).

Оболочки: `ToolbarRoot`, `ToolbarButton`, `ToolbarLink`, `ToolbarSeparator`, `ToolbarToggleGroup`, `ToolbarToggleItem`.
Все шесть поддерживают `as="template"` со слотом `props`, добавлены в `ScopedShells.vue`; папка в `VAPOR_COMPONENTS`,
обновлено `demo.vue`.

**Попутно исправлено в `forms/toggle-group`:**
- `ToggleGroupRoot` (и `ToolbarToggleGroup`): при объявлении generic-параметра `M extends boolean = false` компилятор SFC
  не выводит runtime-тип `Boolean` для `multiple?: M`, из-за чего атрибут без значения (`<ToggleGroupRoot multiple>`)
  приходил пустой строкой `""` и `toValue(options.multiple) === true` давал `false`. Теперь оболочки нормализуют `""` в
  `true`.

Тесты: спека во всех режимах VDOM/Vapor (44/44 в VDOM и 44/44 в Vapor: один tab stop по кнопкам/переключателям/ссылкам,
автоинверсия и `decorative` у разделителя, `vertical`, клики по `multiple` и single `ToolbarToggleGroup` + `ToolbarLink`,
`disabled` панель, `as="template"`, отсутствие утечек, SSR, агент, axe в 4 состояниях, клавиатура APG с реальными `Tab`
и `Shift+Tab`, пропуском `disabled`, `Space` на ссылке, `vertical` и RTL), логика (3), объединённый `toolbar.api.test.ts`
(10), kit scoped-тест (103).
Размер: `menus/toolbar` 20.6 → 18.5 КБ (−2.1 КБ), Vapor 17.8 КБ. Перф (1 панель с `n` кнопками и разделителями, update =
текст всех кнопок): VDOM mount ×100 3.6 мс (p75 3.2 мс), ×1000 193 мс (p75 169 мс), update ×1000 3.9 мс; Vapor mount ×100
1.6 мс (p75 1.5 мс), ×1000 25.0 мс (p75 24.4 мс), update ×1000 0.39 мс.

### 8.29. Фаза 3, menus: navigation-menu (2026-12-26)

Навигационное меню сайта (`<nav aria-label="Main">`) и вложенные подменю с общим анимируемым `Viewport`, плавающим
`Indicator`, таймерами наведения/`skipDelayDuration` и кроссфейдом панелей (`data-motion`), семь composables:
- `useNavigationMenu(options)` — обслуживает и корневое меню, и вложенное подменю (`parent`): `value` через
  `useControllable` (`defaultValue: ''`, причины `trigger`, `hover`, `keyboard`, `select`, `escape`, `outside`),
  `orientation`, `dir`, `useRovingFocus` (`loop: false`), реестр триггеров в порядке документа (`triggerOrder()`) для
  вычисления направления анимации `previousValue`, таймеры `delayDuration` / `skipDelayDuration` с гарантированной
  очисткой в `onScopeDispose`, `disableClickTrigger` / `disableHoverTrigger` / `disablePointerLeaveClose` /
  `unmountOnHide`, части `root`, `listWrapper` и `list`, агент `navigation-menu` (`value`, `open`, `items`, действия
  `setValue`, `close` и автоматический `press`).
- `useNavigationMenuItem({ menu, value, id })` — связывает `triggerId`/`contentId`, управляет фокусировкой первой или
  последней ссылки открытой панели (`focusContent('start' | 'end')`) и по `Enter`/`Space` на открытом пункте закрывает
  меню с возвратом фокуса на триггер.
- `useNavigationMenuTrigger({ item, disabled, textValue, nativeButton })` — кнопка в `menu.roving` с дебаунсом наведения,
  кликом, `Escape`, входом в открытую панель по `ArrowDown`/`ArrowRight` (в зависимости от ориентации и `dir`) и прямому
  `Tab` — без фиктивных `aria-hidden="true" tabindex="0"` прокси-элементов и `aria-owns`, нарушавших правила axe, и с
  `aria-controls` только пока контент смонтирован.
- `useNavigationMenuLink({ menu, active, inContent, onSelect })` — участвует в roving-списке верхней панели вне контента,
  выставляет `aria-current="page"` и `data-active`, генерирует отменяемое `CustomEvent('navigationMenu.linkSelect',
  { detail: { originalEvent } })` и отправляет `navigationMenu.rootContentDismiss` на `event.target`.
- `useNavigationMenuContent({ item, forceMount, disableOutsidePointerEvents, ...callbacks })` — `usePresence` +
  `useDismissable`, кроссфейд-защёлка в `NavigationMenuViewport` с корректным `data-motion` (`from-start`/`from-end` у
  входящей и `to-start`/`to-end` у уходящей панели), `:hidden="!isPresent"`, `pointer-events: none`, `aria-hidden` и
  `inert` на уходящих панелях, навигация стрелками и `Tab`/`Shift+Tab` по `[data-primitives-collection-item]` с
  пропуском `INPUT`/`TEXTAREA` и защитой от перехвата событий вложенных подменю, возврат фокуса на триггер по `Escape`,
  `Shift+Tab` и выбору ссылки.
- `useNavigationMenuViewport({ menu, forceMount, align })` и `useNavigationMenuIndicator({ menu, forceMount })` —
  `usePresence`, нативный `ResizeObserver` с `onCleanup` (ноль глобальных слушателей в закрытом состоянии и ноль
  lifecycle-предупреждений в Vapor), горизонтальный и вертикальный `align` (`start`/`center`/`end`) с зажимом по всем 4
  краям экрана, CSS-переменные `--primitives-navigation-menu-viewport-{width,height,left,top}` и
  `--primitives-navigation-menu-indicator-{size,position}` (`aria-hidden="true"`).

Оболочки: `NavigationMenuRoot`, `NavigationMenuSub`, `NavigationMenuList`, `NavigationMenuItem`,
`NavigationMenuTrigger`, `NavigationMenuLink`, `NavigationMenuContent` (+ алиас `NavigationMenuContentImpl`),
`NavigationMenuViewport`, `NavigationMenuIndicator`. Все девять поддерживают `as` и `as="template"` со слотом `props`;
папка в `VAPOR_COMPONENTS`, 7 элементов добавлены в `ScopedShells.vue`.

Тесты: спека во всех режимах VDOM/Vapor (47/47 в VDOM и 47/47 в Vapor: landmark `<nav aria-label="Main">`, `aria-current`,
открытие в `Viewport` и inline без `Viewport`, CSS-переменные `Viewport` и `Indicator`, кроссфейд с `data-motion`,
закрытие по выбору ссылки и клику снаружи, `defaultValue`, `as="template"`, отсутствие утечек, SSR, агент, axe в 5
состояниях, клавиатура APG с `Tab`/`Shift+Tab`/`Escape`, полями `<input>` внутри панели и RTL), логика (3, с фейковыми
таймерами), `navigation-menu.api.test.ts` (12: hover/skip-delay, `disableClickTrigger`/`disableHoverTrigger`/
`disablePointerLeaveClose`, вложенный `NavigationMenuSub`, `align` по 2 осям, отмена `@select`), kit scoped-тест (110),
`demos.smoke.test.ts` (18).
Размер: `menus/navigation-menu` 27.8 → 21.1 КБ (−6.7 КБ, −24%), Vapor 20.5 КБ. Перф (1 меню с `n` пунктами и закрытыми
панелями, update = текст всех триггеров): VDOM mount ×100 8.4 мс (p75 7.5 мс), ×1000 264 мс (p75 238 мс), update ×1000
8.0 мс; Vapor mount ×100 4.6 мс (p75 4.1 мс), ×1000 57.7 мс (p75 58.8 мс), update ×1000 0.45 мс.

### 8.30. Фаза 3, menus: command (2026-12-26)

Поисковая палитра команд и выборщик с нечёткой ранжирующей фильтрацией (`defaultCommandFilter`: подстрока и `keywords`
→ `1`, подпоследовательность → `0.5`) поверх `useListSelection`, `useCollection`, `useKeymap` и `HIDDEN_STYLE`/
`toFormValue`, десять composables:
- `useCommand<V = string>(options)` — `value`/`values` через `useListSelection<V>` (single и `multiple`, сравнение `by` с
  глубоким равенством по умолчанию, `selectionBehavior` по умолчанию `'replace'` в single и `'toggle'` в `multiple`,
  Shift-диапазоны), `searchTerm` через `useControllable` (`input`, `clear`, `select`, `reset`), `dir` (`ConfigProvider`),
  облегчённый `role="group"` на корне вместо подавляющего browse-режим `role="application"`, вежливый `liveRegion`
  (`N results available.`), кэшированный порядок пунктов `useCollection` без `querySelectorAll` на нажатия клавиш +
  реестр регистрации за $O(1)$ для мгновенной начальной подсветки без сортировки DOM на монтировании, `ArrowUp`/
  `ArrowDown`/`Home`/`End`/`PageUp`/`PageDown` с переопределяемым `keymap` и защитой `Enter` во время IME-композиции,
  участие в нативной `<form>` (`name`, `form`, `required`, сброс значения и запроса по `form.reset()`), агент `command`
  (`value`, `searchTerm`, `filteredCount`, `items`, действия `setValue`, `setSearch`, `clear` и `press` по вложенным
  кнопкам).
- `useCommandInput({ command, modelValue, disabled, autoFocus, onInput })` — поле `role="combobox"` с реактивным `value`
  (включая SSR), `aria-activedescendant`, `aria-controls` и динамическим `aria-expanded`.
- `useCommandList({ command })` — контейнер `role="listbox"` (переключается в `role="region"` + `aria-busy="true"` при
  пустой выдаче с `CommandEmpty` или загрузке `CommandLoading`, чтобы не нарушать `aria-required-children` в axe), один
  `ResizeObserver` + `MutationObserver({ childList: true })` на контейнере для `--primitives-command-list-height` (без
  подписки на `N` дочерних узлов), самостоятельная навигация с клавиатуры при отсутствии `CommandInput`.
- `useCommandItem<V>` и `useCommandItemIndicator` — `role="option"` с чётким разделением `aria-selected` (зафиксированный
  `modelValue`) и `data-highlighted` (активный пункт), локальный $O(1)$-расчёт `score`/`visible` (`hidden`) и атомарный
  счётчик `matchedCount` без веерного пересчёта соседей, отменяемое событие `CustomEvent('command.itemSelect', { detail:
  { value, originalEvent } })` при клике и `Enter`, индикатор `aria-hidden="true"`.
- `useCommandGroup` + `useCommandGroupLabel` — `role="group"` с автоматическим скрытием пустых категорий за $O(1)` по
  `matchedCount` и поддержкой как строкового пропа `heading`, так и отдельной части `CommandGroupLabel`.
- `useCommandEmpty`, `useCommandLoading` (`active` для реактивного composable-режима), `useCommandSeparator`,
  `useCommandCancel` (`resetValue`, тег-зависимый `<button>`).

Оболочки (11): `CommandRoot`, `CommandInput`, `CommandList`, `CommandItem`, `CommandItemIndicator`, `CommandGroup`,
`CommandGroupLabel`, `CommandEmpty`, `CommandLoading`, `CommandSeparator`, `CommandCancel`. Все 11 поддерживают `as` и
`as="template"` со слотом `props`, добавлены в `ScopedShells.vue`; папка в `VAPOR_COMPONENTS`, обновлено `demo.vue`.
Категория **`menus` полностью закрыта**.

Тесты: спека во всех режимах VDOM/Vapor (44/44 в VDOM и 44/44 в Vapor: `combobox` + `listbox` + `group` + `status`,
разделение `aria-selected` и `data-highlighted`, `CommandItemIndicator`, фильтрация по `textValue` и `keywords`, скрытие
пустых групп и разделителя, `CommandEmpty`, `CommandCancel`, `multiple` + отправка `<form>` + `required` +
`form.reset()`, `disabled` пункт, отмена `@select`, `CommandLoading`, `as="template"`, отсутствие утечек, SSR без
mismatch во всех 3 режимах, агент, axe в 5 состояниях, клавиатура APG с `PageUp`/`PageDown`/`Home`/`End`/`loop` и RTL),
логика (3; всего 32 файла / 203 теста), `command.api.test.ts` (4: IME `isComposing`, строковый `heading` у `CommandGroup`,
`resetSearchOnSelect`, standalone `CommandList` без `CommandInput`, объектные значения с `by`), kit scoped-тест (121),
`demos.smoke.test.ts` (18).
Размер: `menus/command` 14.5 → 19.3 КБ (+4.8 КБ: добавлены `useListSelection` с `multiple` и `by`, `useCollection`,
`useKeymap`, интеграция с `<form>`/`required`/`reset`, `CommandGroupLabel`, `TemplateMerge` для `as="template"` и агент),
Vapor 18.8 КБ. Перф (1 палитра с `n` пунктами, update = смена текста и `textValue` всех `n` пунктов): VDOM mount ×100
3.9 мс (p75 3.4 мс), ×1000 118 мс (p75 104 мс), update ×1000 14.1 мс; Vapor mount ×100 2.4 мс (p75 2.2 мс), ×1000
47.5 мс (p75 47.2 мс), update ×1000 1.64 мс.

### 8.31. Фаза 3, selection: select (2026-12-26)

Выпадающий список выбора (одиночный и множественный) с двумя режимами позиционирования (`'item-aligned'` и `'popper'`)
поверх `useControllable`, `useListSelection`, `usePopper`, `useFocusScope`, `useDismissable`, `useRovingFocus`,
`usePresence` и нового общего L1-хелпера `useIsUsingKeyboard` (`core/behaviors/useIsUsingKeyboard.ts`, общий с `menu`),
тринадцать composables:
- `useSelect<V = string>(options)` — `open` (`useControllable`: `trigger`, `select`, `keyboard`, `escape`, `outside`),
  выбор `value`/`values` через `useListSelection<V>` (single и `multiple`, сравнение объектов `by` с глубоким равенством
  по умолчанию, `selectionBehavior`), SSR-безопасный реестр `knownOptions` из декларативных `items` (плоских или
  группированных) + `displayValue` + кэша смонтированных `SelectItemText` с **нулём портального DOM и без скрытого
  `DocumentFragment` в закрытом состоянии** (§6 #1985), скрытый `inert` нативный `<select>` (`name`, `form`, `required`,
  `multiple`, `autocomplete`, автозаполнение `input`, всплывающее событие `change`, сброс по `form.reset()` и корректная
  HTML5-валидация `required` без `<option value="">` в режиме `multiple`), агент `select` (`value`, `open`, `items`,
  действия `setOpen`, `setValue`).
- `useSelectTrigger`, `useSelectValue`, `useSelectIcon` — кнопка `role="combobox"` (`aria-controls` только пока контент
  смонтирован, `data-placeholder`, защита от touch-открытия на `pointerdown` со снятием неявного pointer capture,
  циклический `findTypeaheadMatch` по закрытому триггеру без открытия списка и `ArrowUp`/`ArrowDown`/`Enter`/`Space`),
  слот `{ selectedLabels, selectedLabel, modelValue }` у `SelectValue`.
- `useSelectContent`, `useSelectViewport`, `useSelectScrollButton` — `role="listbox"` на `SelectContent` и
  `role="presentation"` на `SelectViewport`, полный MacOS-алгоритм `'item-aligned'` (вертикальное совмещение текста
  выбранного пункта с `SelectValue`, 10px зажим по всем 4 краям экрана, `minHeight`/`maxHeight`, `dir="rtl"`,
  expand-on-scroll, нативный `ResizeObserver` + `resize` окна, перенос `z-index` на обёртку, доводка позиции при
  появлении `SelectScrollUpButton`) и режим `'popper'` (CSS-переменные `--primitives-select-content-*` и
  `--primitives-select-trigger-*`, `SelectArrow` только при `position="popper"`), автофокус выбранного пункта после
  позиционирования, модальная изоляция (`hideOthers`, `acquireFocusGuard`, `useBodyScrollLock`, блокировка `Tab` и
  `contextmenu`), инжекция `<style id="primitives-select-viewport">` со счётчиком ссылок и CSP `nonce`, плавный
  `requestAnimationFrame`-скролл у кнопок прокрутки.
- `useSelectItem<V>`, `useSelectItemText`, `useSelectItemIndicator`, `useSelectGroup`, `useSelectLabel`,
  `useSelectSeparator` — `role="option"` с проверкой непустого `value !== ""`, `aria-labelledby` на `SelectItemText`,
  `data-highlighted`, порог смещения 10px перед drag-release выбором по `pointerup`, отменяемое событие
  `CustomEvent('select.itemSelect', { detail: { value, originalEvent } })`.

Оболочки (16): `SelectRoot`, `SelectTrigger`, `SelectValue`, `SelectIcon`, `SelectPortal`, `SelectContent` (+ алиас
`SelectContentImpl`), `SelectViewport`, `SelectItem`, `SelectItemText`, `SelectItemIndicator`, `SelectGroup`,
`SelectLabel`, `SelectSeparator`, `SelectScrollUpButton`, `SelectScrollDownButton`, `SelectArrow`. Все визуальные части
поддерживают `as` и `as="template"` со слотом `props`, 11 элементов добавлены в `ScopedShells.vue`; папка в
`VAPOR_COMPONENTS`, обновлено `demo.vue`.

Тесты: спека во всех режимах VDOM/Vapor (44/44 в VDOM и 44/44 в Vapor: нулевой портальный DOM в закрытом состоянии и
начальный лейбл `SelectValue` без открытия, `'item-aligned'` автофокус выбранного пункта + `<style>` вьюпорта, `'popper'`
с `SelectArrow` и CSS-переменными + `multiple` + нативная `<form>`/`required`/`form.reset()`, `disabled` пункт и отмена
`@select`, `as="template"`, отсутствие утечек, SSR без mismatch во всех 3 режимах, агент даже на закрытом селекте, axe в
5 состояниях с `document.body`, клавиатура APG с циклическим typeahead на закрытом триггеру, пропуском `disabled`,
блокировкой `Tab`, `Home`/`Enter` и RTL + `loop`), логика (3; всего 33 файла / 206 тестов), `select.api.test.ts` (4:
объектные значения с `by` + `displayValue`, ошибка на `value=""`, переворот `popper` у нижнего края вьюпорта, кнопки
прокрутки `SelectScrollUpButton`/`SelectScrollDownButton` и CSP `nonce`), kit scoped-тест (132), `demos.smoke.test.ts`
(18).
Размер: `selection/select` 34.4 → 37.5 КБ (+3.1 КБ: добавлены полный алгоритм `'item-aligned'`, `useListSelection` с
`multiple` и `by`, циклический typeahead, нативный `<select>` с autofill/reset, `hideOthers` + focus guards + scroll
lock, `TemplateMerge` и агент), Vapor 37.1 КБ. Перф (`n` независимых закрытых `SelectRoot` на странице, update = смена
выбранного значения и `items` у всех `n` инстансов): VDOM mount ×100 11.1 мс (p75 14.3 мс), ×1000 143.8 мс (p75 117.8
мс), update ×1000 57.4 мс; Vapor mount ×100 5.1 мс (p75 4.5 мс), ×1000 68.3 мс (p75 69.3 мс), update ×1000 10.7 мс.

### 8.32. Фаза 3, selection: combobox (2026-12-26)

Автодополнение и поисковый комбобокс (одиночный и множественный выбор, режимы `'popper'` и `'inline'`, встроенная
виртуализация длинных списков) поверх `useControllable`, `useListSelection`, `usePopper`, `useFocusScope`,
`useDismissable`, `usePresence`, `useKeymap` и `useVirtualList` (`@robonen/vue`, дерево Фенвика + `ResizeObserver`),
четырнадцать composables:
- `useCombobox<V = string>(options)` — `open` и `searchTerm` (`useControllable`), выбор `value`/`values` через
  `useListSelection<V>` (single и `multiple`, сравнение объектов `by` с глубоким равенством по умолчанию,
  `selectionBehavior`, синхронизация внешней очистки controlled `v-model` в `undefined`), диакритико-нечувствительный
  матчер по умолчанию (`foldAccents` / Unicode NFD: `'cafe'` находит `'Café'`) + сменный `filterFunction` и
  `ignoreFilter`, $O(1)$ обход без фильтрации пока пользователь не вводил запрос, свежий `filterState`
  (`{ count, items, groups }`), корневые `openOnFocus`, `openOnClick`, `resetSearchTermOnBlur`,
  `resetSearchTermOnSelect`, `resetModelValueOnClear`, `highlightOnHover`, `loop`, событие `highlight`
  (`{ value, ref } | undefined`), SSR-безопасный `displayText` из `displayValue` (включая массивы в `multiple`),
  декларативных `items` и кэша опций с **нулём портального DOM в закрытом состоянии**, polite `role="status"`
  живой регион `"N results available."`, интеграция с `<form>` (по отдельному `<input type="hidden">` на каждое
  выбранное значение, валидирующий скрытый инпут для `required` с переводом фокуса в `ComboboxInput`, сброс по
  `form.reset()`), адаптер виртуальной навигации и агент `combobox` (`value`, `open`, `searchTerm`, `items`, действия
  `setOpen`, `setValue`, `setSearch`, `clear`).
- `useComboboxAnchor`, `useComboboxInput`, `useComboboxTrigger`, `useComboboxCancel` — поле `role="combobox"`
  (`aria-autocomplete="list"`, `aria-activedescendant`, `aria-controls` только пока попап смонтирован, реактивный
  `value` для отображения выбранной метки в режиме без фильтрации, `useKeymap` с сохранением `Home`/`End` для курсора
  текста в закрытом состоянии и `ArrowDown`/`ArrowUp`/`PageUp`/`PageDown`/`Home`/`End`/`Enter`/`Escape` в открытом,
  IME-защита `compositionstart`/`compositionend` + `isComposing`), кнопка `ComboboxTrigger` (`tabindex="-1"`, возврат
  фокуса в `ComboboxInput`) и `ComboboxCancel` (`resetModelValueOnClear`, фокус в `ComboboxInput` и переподсветка
  первого пункта).
- `useComboboxContent`, `useComboboxViewport`, `useComboboxVirtualizer<V>` — попап `role="listbox"` (переключающийся в
  `role="region"` с `aria-label="Suggestions"` при 0 совпадений, чтобы пустое состояние проходило `aria-required-children`
  в axe), позиционирование `'popper'` (CSS-переменные `--primitives-combobox-content-*` и
  `--primitives-combobox-trigger-*`) или `'inline'`, неперехватывающий `useFocusScope`, `useDismissable` (исключая
  anchor/input/trigger, событие `interactOutside`), `acquireFocusGuard`, `bodyLock`/`disableOutsideScroll`,
  `disableOutsidePointerEvents` + `hideOthers`, `forceMount`, `hideWhenEmpty` + `data-empty`; вьюпорт со счётчиком
  ссылок на `<style id="primitives-combobox-viewport-style">`, CSP `nonce` (`ConfigProvider` fallback) и защитой от
  инертного `el.ownerDocument.head === null` на клонируемых `<template>`-фрагментах Vapor; виртуализатор
  `ComboboxVirtualizer` с динамическим измерением высот, фильтрацией в памяти, `aria-setsize`/`aria-posinset` и
  доскроллом при клавиатурной навигации. Попутно в `useSelectContent` исправлено уважение `@open-auto-focus.prevent`
  после асинхронного `onPlaced` в режиме `'popper'`.
- `useComboboxItem<V>`, `useComboboxItemIndicator`, `useComboboxGroup`, `useComboboxLabel`, `useComboboxEmpty`,
  `useComboboxSeparator` — `role="option"` с ошибкой на пустом `value === ""`, размонтированием (`v-if`) отфильтрованных
  узлов после первичного измерения текста, отменяемым `CustomEvent('combobox.itemSelect', { detail: { value,
  originalEvent } })`, раздельным `labelId` у `ComboboxGroup` (`aria-labelledby` выставляется только при смонтированном
  `ComboboxLabel`) и `ComboboxEmpty` с пропом `always`.

Оболочки (17, включая внутренний `ComboboxVirtualizerRow`): `ComboboxRoot`, `ComboboxAnchor`, `ComboboxInput`,
`ComboboxTrigger`, `ComboboxCancel`, `ComboboxPortal`, `ComboboxContent` (+ алиас `ComboboxContentImpl`),
`ComboboxViewport`, `ComboboxVirtualizer`, `ComboboxItem`, `ComboboxItemIndicator`, `ComboboxGroup`, `ComboboxLabel`,
`ComboboxEmpty`, `ComboboxSeparator`, `ComboboxArrow`. Все визуальные части поддерживают `as` и `as="template"` со
слотом `props`, 13 элементов добавлены в `ScopedShells.vue`; папка в `VAPOR_COMPONENTS`, обновлено `demo.vue`.
Категория **`selection` полностью закрыта**.

Тесты: спека во всех режимах VDOM/Vapor (44/44 в VDOM и 44/44 в Vapor: нулевой портальный DOM в закрытом состоянии и
начальный `displayValue` в инпуте, открытие через триггер с фокусом на инпуте, диакритико-нечувствительная фильтрация с
размонтированием несовпавших пунктов + скрытием пустых групп + `ComboboxEmpty` + `ComboboxCancel`, `multiple` с
`ComboboxArrow` и CSS-переменными + повторяющиеся записи `FormData` + `required` + `form.reset()`, `disabled` пункт и
отмена `@select`, `as="template"`, отсутствие утечек, SSR без mismatch во всех 3 режимах, агент включая закрытый
комбобокс и `setSearch`/`clear`, axe в 5 состояниях включая пустой фильтр, клавиатура APG с сохранением `Home`/`End` в
закрытом инпуте, пропуском `disabled`, `Enter` и RTL + `loop=false`), логика (3; всего 34 файла / 209 тестов),
`combobox.api.test.ts` (4: `ComboboxVirtualizer` на 1000 опциях с `aria-setsize`/`aria-posinset` и `End` + `Enter`,
объектные значения с `by` + `resetModelValueOnClear` + IME `isComposing` + внешняя очистка `v-model` в `undefined`,
`openOnFocus`/`openOnClick`/`highlightOnHover: false`/`hideWhenEmpty`/`@highlight`/CSP `nonce`, ошибка на `value=""`),
kit scoped-тест (145 в VDOM и Vapor), `demos.smoke.test.ts` (18).
Размер: `selection/combobox` 32.8 → 38.9 КБ (+6.1 КБ: добавлены `ComboboxVirtualizer` на `useVirtualList` + `FenwickTree`,
`useListSelection` с `multiple` и `by`, `acquireFocusGuard` + `hideOthers` + `useBodyScrollLock`, `TemplateMerge` и
агент), Vapor 37.2 КБ. Перф (`n` независимых закрытых `ComboboxRoot` с `ComboboxAnchor`/`ComboboxInput`/`ComboboxTrigger`,
update = смена выбранного значения у всех `n` инстансов): VDOM mount ×100 13.5 мс (p75 16.6 мс), ×1000 241.5 мс (p75
167.7 мс), update ×1000 79.5 мс; Vapor mount ×100 7.0 мс (p75 6.3 мс), ×1000 95.8 мс (p75 90.1 мс), update ×1000 33.1 мс.

### 8.33. Фаза 3, navigation: pagination (2026-12-26)

Постраничная навигация (`<nav aria-label="pagination">`) с алгоритмом окон постоянной ширины поверх `useControllable`,
девять composables:
- `getRange` + `transform` (`composables/range.ts`) — 3-условный расчёт видимого окна страниц и разрывов `ellipsis` с
  постоянным числом слотов (`2 * siblingCount + 5` при `showEdges: true`, `2 * siblingCount + 3` при `showEdges: false`),
  без схлопывания одиночной страницы в многоточие и без горизонтального сдвига кнопок при переходе между страницами.
- `usePagination(options)` — `page` (`useControllable`: причины `page`, `first`, `prev`, `next`, `last`, `programmatic`,
  поддержка `onBeforeChange`/`cancel()`), опциональный `total` (`@default 0`, при пустой коллекции `pageCount = 1`,
  `page = 1`, все 4 краевые кнопки заблокированы), `pageSize` (`@default 10`, плюс алиас `itemsPerPage`), автоматический
  зажим `page` в `[1, pageCount]` при уменьшении `total`, `rangeStart`/`rangeEnd`, настраиваемый `label` у `<nav>`
  (`null` убирает `aria-label`), встроенные `parts` + `getItemProps(value)` для шаблонов на голом composable и агент
  `pagination` (`page`, `pageCount`, `total`, действия `setPage`, `first`, `prev`, `next`, `last`).
- `usePaginationList`, `usePaginationListItem`, `usePaginationControl` (`usePaginationFirst`, `usePaginationPrev`,
  `usePaginationNext`, `usePaginationLast`), `usePaginationEllipsis` — адаптация атрибутов под реальный хост-элемент
  (`type="button"` и `disabled` на `<button>`, `aria-disabled="true"` + `preventDefault()` на `<a>` и кастомных тегах без
  гидрационного рассинхрона), `aria-current="page"` и `data-selected="true"` на активной странице, индивидуальный
  `disabled` на кнопках страниц и шагов.

Оболочки (8): `PaginationRoot` (+ экспорт `PaginationRootEmits`), `PaginationList`, `PaginationListItem`,
`PaginationEllipsis`, `PaginationFirst`, `PaginationPrev`, `PaginationNext`, `PaginationLast`. Все 8 поддерживают `as` и
`as="template"` со слотом `props`, снабжены полным JSDoc, добавлены в `ScopedShells.vue`; папка в `VAPOR_COMPONENTS`,
обновлено `demo.vue`.

Тесты: спека во всех режимах VDOM/Vapor (41/41 в VDOM и 41/41 в Vapor: `<nav>` landmark и `aria-current="page"`, переходы
по страницам и `Next`/`Prev`/`Last`/`First`, постоянная ширина окна с `showEdges`, пустая коллекция `total: 0`,
`label: null` и глобальный `disabled`, `as="template"` на всех 8 оболочках, отсутствие утечек, SSR без mismatch во всех 3
режимах, агент, axe в 5 состояниях, активация `Enter` и `Space` с клавиатуры), логика (3, включая исчерпывающую 4D-матрицу
инвариантов `getRange`; всего 35 файлов / 212 тестов), `pagination.api.test.ts` (2: якоря `as="a"` с `aria-disabled="true"`
и индивидуальным `disabled`, динамическое сжатие `total` и `PaginationRoot as="div"`), kit scoped-тест (153 в VDOM и
Vapor), `demos.smoke.test.ts` (18).
Размер: `navigation/pagination` 4.1 → 10.3 КБ (+6.2 КБ: добавлены `useControllable`, `TemplateMerge` для `as="template"`
на всех 8 оболочках и агент; в общем бандле эти чанки переиспользуются), Vapor 8.2 КБ. Перф (`n` полных пагинаций по 13
подкомпонентов с `showEdges`, update = смена активной страницы у всех `n` инстансов): VDOM mount ×100 25.4 мс (p75 27.4
мс), ×1000 350.6 мс (p75 258.9 мс), update ×1000 151.8 мс; Vapor mount ×100 13.9 мс (p75 16.4 мс), ×1000 148.2 мс (p75
151.8 мс), update ×1000 152.9 мс (×100 5.4 мс).

### 8.34. Фаза 3, navigation: tree (2026-12-26)

Иерархическое дерево (`role="tree"` / `role="treeitem"`) с итеративным $O(V)$-выпрямлением видимых узлов, одной точкой
табуляции (WAI-ARIA roving `tabindex`), каскадным и всплывающим множественным выбором и встроенной виртуализацией поверх
`useControllable`, `useKeymap`, `useTypeahead` и `useVirtualList` (`@robonen/vue`, дерево Фенвика + `ResizeObserver`),
четыре модуля composables:
- `flattenVisible`, `flattenAll`, `collectDescendantKeys`, `keysBetween` (`composables/flatten.ts`) — итеративный
  pre-order обход на явном стеке (без риска переполнения стека на глубоких деревьях) с расчётом `level`, `setSize` и
  `posInSet` (`aria-level`/`aria-setsize`/`aria-posinset`) и ключей предков `parentKey`.
- `useTree<T>(options)` — две управляемые модели `useControllable` (`modelValue` и `expanded` с `onBeforeChange`/`cancel()`),
  $O(1)$ `selectedSet`/`expandedSet`, одиночный и `multiple` выбор с `selectionBehavior: 'toggle' | 'replace'`,
  `propagateSelect` (каскад вниз по потомкам), `bubbleSelect` (всплытие вверх к родителям) и `isIndeterminate`
  (`data-indeterminate`), диапазонный выбор `Shift+Arrow`/`Shift+Home`/`Shift+End`/`Shift+Click` с пропуском отключённых
  узлов, единый roving `tabindex="0"` (приоритет: текущий → первый выбранный → первый активный с пропуском `disabled`
  первого узла, `Shift+Tab` выход из дерева и резервный `tabindex="0"` на `TreeRoot`, когда активный узел выскроллен за
  пределы `TreeVirtualizer`), RTL-зависимые `ArrowLeft`/`ArrowRight` по `FlatItem` в памяти (не привязанные к DOM
  `aria-level` и умеющие прыгать к выскролленному предку), `ArrowUp`/`ArrowDown`/`Home`/`End`/`PageUp`/`PageDown` и
  `*` / `Shift+*` (раскрытие всех сворачиваемых соседей текущего уровня) через `useKeymap`, циклический `useTypeahead`
  (`getLabel` → `textContent` → DOM → `label` → `key`), ленивый `flush: 'post'` перевод фокуса (`pendingFocusKey`) после
  асинхронного скролла виртуализатора, `getItemProps` + кэшированный `itemRef` для шаблонов на голом composable и агент
  `tree` (`value`, `expanded`, `items`, действия `setValue`, `expand`, `collapse`, `toggleExpanded`).
- `useTreeItem<T>` и `useTreeVirtualizer<T>` (`composables/useTreeItem.ts`) — `role="treeitem"` с отменяемыми событиями
  `CustomEvent('tree.select')` и `CustomEvent('tree.toggle')`, колбэками `handleSelect`/`handleToggle` для кастомных
  шевронов и чекбоксов; виртуализатор с динамическим измерением высот строк и обёртками `role="presentation"` (0 нарушений
  `aria-required-children`/`aria-required-parent` в axe).

Оболочки (4, включая внутренний `TreeVirtualizerRow`): `TreeRoot`, `TreeItem` (`defineExpose({ element, isExpanded,
isSelected, isIndeterminate, handleToggle, handleSelect })`), `TreeVirtualizer`. Все публичные оболочки поддерживают `as`
и `as="template"` со слотом `props`, добавлены в `ScopedShells.vue`; папка в `VAPOR_COMPONENTS`, обновлено `demo.vue`.
Категория **`navigation` полностью закрыта**.

Тесты: спека во всех режимах VDOM/Vapor (38/38 в VDOM и 38/38 в Vapor: `role="tree"` + единый roving `tabindex="0"` +
`aria-level`/`aria-setsize`/`aria-posinset`, раскрытие и выбор кликом, `multiple` + `propagateSelect` + `bubbleSelect` +
`data-indeterminate`, блокировка `disabled` узлов и корня, `as="template"`, отсутствие утечек, SSR без mismatch во всех 3
режимах, агент `setValue`/`expand`/`collapse`, axe в 4 состояниях, клавиатура APG с `*`, `ArrowRight`/`ArrowLeft`,
пропуском `disabled`, `PageDown`/`PageUp`, typeahead, `Enter`, инверсией `ArrowLeft`/`ArrowRight` в RTL и диапазоном
`Shift+ArrowDown` в режиме `replace`), логика (3; всего 36 файлов / 215 тестов), `tree.api.test.ts` (2: `TreeVirtualizer`
на 500 раскрытых узлах с 0 нарушений axe, прыжком `End` к `#499` и возвратом `ArrowLeft` к выскролленному родителю;
отменяемые `@select`/`@toggle` и слотовые `handleSelect`/`handleToggle`), kit scoped-тест (156 в VDOM и Vapor),
`demos.smoke.test.ts` (18).
Размер: `navigation/tree` 10.4 → 16.2 КБ (+5.8 КБ: добавлены `TreeVirtualizer` на `useVirtualList` + `FenwickTree`,
`useKeymap`, `useTypeahead`, `useControllable`, `TemplateMerge` и агент), Vapor 14.0 КБ. Перф (1 дерево с `n` видимыми
узлами, update = смена выбранного ключа): VDOM mount ×100 4.43 мс (p75 4.20 мс), ×1000 301.2 мс (p75 285.7 мс), update
×1000 13.3 мс (×100 0.77 мс); Vapor mount ×100 2.83 мс (p75 2.70 мс), ×1000 145.3 мс (p75 146.0 мс), update ×1000
**0.61 мс** (×100 0.075 мс).

### 8.35. Фаза 3, display: aspect-ratio (2026-12-27)

Контейнер фиксированных пропорций `useAspectRatio({ ratio? })` с двумя частями — `wrapper` (`position: relative; width:
100%; padding-bottom: ${aspect}%`, `data-aspect-ratio-wrapper`) и `content` (статичный `INNER_STYLE = { position:
'absolute', inset: 0 }`, `data-aspect-ratio="true"`), валидацией `Number.isFinite(r) && r > 0` (некорректные значения
откатываются к `1`) и производным `aspect = (1 / ratio) * 100`. Оболочка `AspectRatio` (+ алиас `AspectRatioRoot`)
маршрутизирует fallthrough-атрибуты (`class`, `style`, `id`, ARIA, `on*`) на внутренний `content` (`inheritAttrs: false`
+ `mergeProps(content, attrs)`), пробрасывает `$el` и `element` на внутренний контент-узел (рядом с `wrapperElement`,
`ratio`, `aspect`), отдаёт в слот `{ props, ratio, aspect }` и поддерживает прямой рендер `<div>`, кастомный `as` и
`as="template"` (`TemplateMerge`). Agent-дескриптора нет (`agent: null` в спеке — это раскладочная рамка, а не контрол).
Папка в `VAPOR_COMPONENTS`.

Тесты: спека во всех режимах VDOM/Vapor (19/19 в VDOM и 19/19 в Vapor: `padding-bottom` на обёртке и маршрутизация
атрибутов на внутренний узел, реактивная смена `ratio` и слотовых `ratio`/`aspect`, слияние `as="template"`, отсутствие
утечек, SSR без mismatch во всех 3 режимах, axe в 2 пропорциях), логика (2; всего 37 файлов / 217 тестов),
`aspect-ratio.api.test.ts` (1: `$el`/`element`/`wrapperElement` при `as="section"`, axe и авто-слияние `as="template"` в
VDOM), kit scoped-тест (156 в VDOM и Vapor), `demos.smoke.test.ts` (18).
Размер: `display/aspect-ratio` 3.3 КБ, Vapor 2.4 КБ. Перф (`n` инстансов `AspectRatio`, update = переключение `16/9` ↔
`4/3` у всех `n` рамок): VDOM mount ×100 2.27 мс (p75 2.00 мс), ×1000 24.0 мс (p75 26.2 мс), update ×1000 10.2 мс (×100
0.91 мс); Vapor mount ×100 1.57 мс (p75 1.50 мс), ×1000 16.4 мс (p75 18.3 мс), update ×1000 5.14 мс (×100 0.49 мс).

### 8.36. Фаза 3, display: avatar (2026-12-27)

Пользовательский аватар `useAvatar` (`data-status`: `'idle' | 'loading' | 'loaded' | 'error'`) + `useAvatarImage`
(внеполосная предзагрузка через `new Image()` с пробросом `referrerPolicy` и `crossOrigin` на предзагрузчик и `<img>`,
проверкой `naturalWidth > 0`, защитой от устаревших in-flight загрузок при смене `src`, `role="img"`, постоянным
монтированием через `display: none` вместо `v-if` и синхронным распознаванием закэшированных браузером картинок в
`onMounted` + `flush: 'sync'` без вспышки фолбэка и без гидрационного mismatch на SSR) + `useAvatarFallback`
(самовосстанавливающийся таймер `delayMs`). Оболочки `AvatarRoot`, `AvatarImage` (`AvatarImageEmits`
`loadingStatusChange`, слот на не-void `as`), `AvatarFallback`; все 3 поддерживают `as` и `as="template"`, добавлены в
`ScopedShells.vue`, `agent: null`, папка в `VAPOR_COMPONENTS`.

Тесты: спека во всех режимах VDOM/Vapor (19/19 в VDOM и 19/19 в Vapor: загрузка валидной картинки с `role="img"` и
скрытием фолбэка, удержание `<img>` с `display: none` и показ фолбэка при пустом/сброшенном `src`, `as="template"`,
отсутствие утечек, SSR без mismatch даже при горячем кэше картинки, axe в 2 состояниях), логика (2),
`avatar.api.test.ts` (1: `@loading-status-change`, `referrerPolicy`/`crossOrigin`, `as="span"` со слотом `<svg>` и axe),
kit scoped-тест, `demos.smoke.test.ts` (18).
Размер: `display/avatar` 3.4 → 5.2 КБ (+1.8 КБ: `TemplateMerge` на всех 3 оболочках и composables), Vapor 4.4 КБ. Перф
(`n` аватаров с `AvatarImage` + `AvatarFallback`, update = переключение между валидным и пустым `src`): VDOM mount ×100
6.43 мс (p75 5.40 мс), ×1000 108.3 мс (p75 70.7 мс), update ×1000 54.3 мс (×100 3.62 мс); Vapor mount ×100 3.18 мс (p75
2.80 мс), ×1000 44.0 мс (p75 42.0 мс), update ×1000 26.8 мс (×100 1.89 мс).

### 8.37. Фаза 3, display: progress (2026-12-27)

Индикатор выполнения `useProgress` + `useProgressIndicator` поверх `useControllable` (`modelValue` и `max`,
`defaultValue`/`defaultMax`, `setValue`/`setMax`, `onBeforeChange`): валидация и зажим `resolveValue`/`resolveMax`
(`NaN`, `±Infinity`, отрицательные значения, перелёт `v >= max` → `'complete'`, `max <= 0` → `100` с dev-предупреждением,
без записи обратно в односторонний источник), раздельные `accessibleLabel` → `aria-label` (строка или форматтер
`(value, max) => string`) и `getValueLabel`/`getValueText` → `aria-valuetext`, производные `state`
(`'indeterminate' | 'loading' | 'complete'`), `progress`, `percentage`, `valueText`, read-only агент `progress`
(`value`, `max`, `state`, `percentage`). Оболочки `ProgressRoot` (`ProgressRootEmits`) и `ProgressIndicator` отдают в
слот `{ props, value, max, state, progress, percentage, valueText }`, поддерживают `as` и `as="template"`, добавлены в
`ScopedShells.vue`; папка в `VAPOR_COMPONENTS`.

Тесты: спека во всех режимах VDOM/Vapor (26/26 в VDOM и 26/26 в Vapor: `role="progressbar"` и `aria-*`/`data-*`,
переходы `loading` → `complete` → `indeterminate`, `as="template"`, отсутствие утечек, SSR без mismatch, агент
`progress`, axe в 3 состояниях), логика (3), `progress.api.test.ts` (1: функциональный `accessibleLabel`, `getValueText`,
реактивный `max`, перелёт `value > max` и axe), kit scoped-тест, `demos.smoke.test.ts` (18).
Размер: `display/progress` 3.6 → 5.9 КБ (+2.3 КБ: `useControllable`, `TemplateMerge` и агент), Vapor 4.9 КБ. Перф (`n`
прогресс-баров с индикатором, update = переключение `35%` ↔ `100%`): VDOM mount ×100 4.05 мс (p75 3.30 мс), ×1000 73.4 мс
(p75 46.1 мс), update ×1000 24.2 мс (×100 1.05 мс); Vapor mount ×100 2.07 мс (p75 1.80 мс), ×1000 23.4 мс (p75 24.6 мс),
update ×1000 10.0 мс (×100 0.74 мс).

### 8.38. Фаза 3, display: separator (2026-12-27)

Семантический или декоративный разделитель `useSeparator({ orientation?, decorative? })`: нормализация любых невалидных
рантайм-значений `orientation` к `'horizontal'`, `role="separator"` (или `role="none"` при `decorative`), выдача
`aria-orientation="vertical"` только на недекоративном вертикальном разделителе, экспорт общего типа `DataOrientation`
(`SeparatorOrientation`). Оболочка `Separator` (+ алиасы `BaseSeparator` и `SeparatorRoot`) поддерживает прямой `<div>`,
кастомный `as` (например `<hr>`) и `as="template"`, пробрасывает `$el`/`element`, отдаёт в слот
`{ props, orientation, decorative }`, добавлена в `ScopedShells.vue`, `agent: null`; папка в `VAPOR_COMPONENTS`.

Тесты: спека во всех режимах VDOM/Vapor (22/22 в VDOM и 22/22 в Vapor: горизонтальный `role="separator"` без
`aria-orientation`, переключение в `vertical` и `decorative` `role="none"`, `as="template"`, отсутствие утечек, SSR без
mismatch, axe в 3 состояниях), логика (1; всего 40 файлов / 223 теста), `separator.api.test.ts` (1: `$el`/`element` на
`as="hr"`, нормализация невалидного `orientation`, `BaseSeparator` и axe), kit scoped-тест (162 в VDOM и Vapor),
`demos.smoke.test.ts` (18).
Размер: `display/separator` 2.5 → 3.1 КБ (+0.6 КБ: `TemplateMerge` и composable), Vapor 2.2 КБ. Перф (`n` разделителей,
update = переключение `horizontal` ↔ `vertical`): VDOM mount ×100 1.61 мс (p75 1.30 мс), ×1000 16.4 мс (p75 20.0 мс),
update ×1000 5.19 мс (×100 0.47 мс); Vapor mount ×100 0.62 мс (p75 0.60 мс), ×1000 6.20 мс (p75 5.70 мс), update ×1000
2.20 мс (×100 0.24 мс).

### 8.39. Фаза 3, display: qr-code (2026-12-27)

Векторный генератор QR-кодов на `@robonen/encoding`, шесть composables + модуль чистой SVG-геометрии (`composables/utils.ts`:
`roundedRectPath`, `circlePath`, `fluidModulePath`, `cellsPath`, `cellList`, `markerFramePath`, `markerBallPath`,
`markerPlacements`):
- `useQrCode(options)` — реактивное кодирование `value` (`errorCorrection`: `'L' | 'M' | 'Q' | 'H'`, `minVersion`,
  `maxVersion`, `mask`, `boostEcc`), расчёт quiet-zone `margin` (число или `{ top, right, bottom, left }`) и модульного
  `viewBox`, `<svg role="img" :aria-label="label">` с `data-qr-size` / `data-qr-version` и синхронный реестр вырезаемых
  областей `reserve`/`release`/`isReserved` на монотонном `reservedEpoch` (`shallowRef`).
- `useQrCodeBackground`, `useQrCodeCells` (единый `<path>` с 4 паттернами `'square' | 'dot' | 'rounded' | 'fluid'`, `gap`,
  `radius`, `includeMarkers` + дескрипторы `cells` для кастомного слота `#cell`), `useQrCodeMarker` / `useQrCodeMarkers`
  (внешняя 7×7 рамка с `fill-rule="evenodd"` и внутреннее 3×3 ядро по 3 углам), `useQrCodeLogo` (`flush: 'sync'` вырезка
  модулей под центральным логотипом с `padding`, `<image>` или произвольным SVG-слотом и автоматическим `release` при
  размонтировании).

Оболочки (6): `QrCodeRoot`, `QrCodeBackground`, `QrCodeCells`, `QrCodeMarker`, `QrCodeMarkers`, `QrCodeLogo`. Все 6
рендерят нативные SVG-теги напрямую, поддерживают `as` и `as="template"` (`TemplateMerge`), добавлены в `ScopedShells.vue`,
`agent: null` (графический образ `role="img"` без действий); папка в `VAPOR_COMPONENTS`.

Тесты: спека во всех режимах VDOM/Vapor (19/19 в VDOM и 19/19 в Vapor: SVG `role="img"` с `viewBox`/фонами/маркерами/вырезкой
под логотип, реактивный пересчёт `d` при смене `pattern` и `value`, `as="template"`, отсутствие утечек, SSR без mismatch,
axe в 2 паттернах), логика (2; всего 41 файл / 225 тестов), `qr-code.api.test.ts` (1: кастомный слот `#cell` на каждый
тёмный модуль данных и `<image>` логотип + axe), kit scoped-тест (168 в VDOM и Vapor), `demos.smoke.test.ts` (18).
Размер (включая кодек `@robonen/encoding`): `display/qr-code` 8.2 КБ, Vapor 7.7 КБ. Перф (`n` полных QR-кодов с фоном,
модулями и 3 маркерами, update = перекодирование всех `n` матриц на новый URL): VDOM mount ×100 35.2 мс (p75 36.4 мс),
×1000 381.4 мс (p75 349.5 мс), update ×1000 256.5 мс (×100 20.5 мс); Vapor mount ×100 28.8 мс (p75 29.6 мс), ×1000 295.0 мс
(p75 301.7 мс), update ×1000 231.1 мс (×100 19.7 мс).

### 8.40. Фаза 3, display: scroll-area (2026-12-27)

Кастомный контейнер прокрутки со скрытием нативных полос ОС и доступными `role="scrollbar"` треками, пять composables +
геометрия прокрутки (`composables/utils.ts`: `getThumbRatio`, `getThumbSize` с минимумом 18 px, `getThumbOffsetFromScroll`,
`getScrollPositionFromPointer`, `isScrollingWithinScrollbarBounds`, `addUnlinkedScrollListener`, `toInt`):
- `useScrollArea(options)` — `type` (`'auto' | 'always' | 'scroll' | 'hover' | 'glimpse'`), `dir` (из `ConfigProvider`),
  `scrollHideDelay`, `viewportId` (с синхронным переопределением пользовательским `id` на `Viewport`), реактивный реестр
  осей и живых элементов `scrollbarX`/`scrollbarY`, переменные `--scroll-area-corner-width`/`-height` и императивные
  `scrollTop` / `scrollTopLeft` / `scrollTo`.
- `useScrollAreaViewport` — однокорневой фокусируемый регион (`tabindex="0"` по умолчанию) с инжекцией одного
  референс-счётного `<style id="primitives-scroll-area-viewport-style">` в `document.head` (с `useNonce` и `ConfigProvider`
  fallback, без 1000 дублирующихся `<style>`-узлов и без многокорневого фрагмента); условный `min-width: fit-content;
  display: table` на внутренней обёртке только при включённой горизонтальной оси, чтобы `text-overflow: ellipsis` работал
  в вертикальных областях.
- `useScrollAreaScrollbar` — схлопывает бывшую цепочку из 5 обёрточных SFC (`Hover`/`Auto`/`Scroll`/`Glimpse`/`Visible`/
  `Impl`) в один composable + `usePresence`: `ResizeObserver` трека/контента (отложенный в `flush: 'post'` для чистого
  SSR/Vapor-гидрата без фоновых 60fps `requestAnimationFrame`-циклов в простое), `--scroll-area-thumb-width`/`-height`,
  WAI-ARIA `role="scrollbar"` (`aria-controls`, `aria-valuemin`/`max`/`now`, `aria-disabled`, условный `tabindex`),
  клавиатура APG через `useKeymap` (включая отрицательный `scrollLeft ∈ [-maxScroll, 0]` и разворот `ArrowLeft`/`ArrowRight`
  в RTL), перетаскивание с `setPointerCapture` и временным `scrollBehavior = 'auto'`, непассивный `wheel` с
  `preventDefault()` внутри диапазона.
- `useScrollAreaThumb` (`usePresence`, динамический `data-state="visible" | "hidden"`, `translate3d`) и
  `useScrollAreaCorner` (`ResizeObserver` обеих полос, отключение в оверлейном режиме `type="scroll"`, разворот угла в RTL).

Оболочки (6): `ScrollAreaRoot`, `ScrollAreaViewport`, `ScrollAreaScrollbar`, `ScrollAreaScrollbarGlimpse`,
`ScrollAreaThumb`, `ScrollAreaCorner`. Все 6 однокорневые, экспонируют `$el`/`element` без VDOM-зависимого
`useForwardExpose`, поддерживают `as` и `as="template"` (`TemplateMerge`), добавлены в `ScopedShells.vue`, `agent: null`;
папка в `VAPOR_COMPONENTS`.

Тесты: спека во всех режимах VDOM/Vapor (34/34 в VDOM и 34/34 в Vapor: `<style>` в `document.head`, `aria-controls` и
размеры бегунков/угла, `translate3d` и `scrollTopLeft`, вертикальный режим без `display: table` и RTL-перенос трека,
`as="template"`, отсутствие утечек, SSR без mismatch, axe в 4 состояниях, клавиатура APG по вертикали и горизонтали в LTR
и RTL с отрицательным `scrollLeft`), логика (2; всего 42 файла / 227 тестов), `scroll-area.api.test.ts` (1: стратегии
`hover`/`glimpse`/`scroll`, `scrollBehavior: 'auto'` при drag, непассивный `wheel`, кастомный `keymap`, переопределение
`tabindex` и CSP `nonce` из `ConfigProvider`), kit scoped-тест (174 в VDOM и Vapor), `demos.smoke.test.ts` (18).
Размер: `display/scroll-area` 16.4 → 15.5 КБ (−0.9 КБ), Vapor 13.4 КБ. Перф (`n` областей прокрутки с вьюпортом, треком и
бегунком, update = переключение `ltr` ↔ `rtl` и контента): VDOM mount ×100 8.45 мс (p75 7.25 мс), ×1000 150.6 мс (p75
104.3 мс), update ×1000 42.0 мс (×100 2.03 мс); Vapor mount ×100 7.26 мс (p75 6.60 мс), ×1000 **78.4 мс** (p75 75.6 мс),
update ×1000 **12.0 мс** (×100 0.62 мс).

### 8.41. Фаза 3, display: calendar (2026-12-27)

Календарная сетка одиночного и множественного выбора дат (`Date | Date[]`) без внешних зависимостей (поверх `Intl`,
`DateAdapter` из `ConfigProvider`, `useControllable`, `useKeymap`, `definePart` и `HIDDEN_STYLE`), двенадцать composables:
- `useCalendar(options)` — управляемые/неуправляемые `modelValue` (`single` и `multiple` с переключением членства, снятием
  выбора повторным кликом и `preventDeselect`, сохранением времени суток `keepTimeOnSelect` для композиции с `DatePicker`)
  и `placeholder` (`pagedNavigation`, `numberOfMonths`, `nextPage`/`prevPage`/`nextYear`/`prevYear`), честный `fixedWeeks`
  (4–6 реальных недель при `false`, 6×7 = 42 ячейки при `true`), автоопределение `weekStartsOn` из `Intl.Locale` (`en-US` → 0,
  `fr-FR`/`ru-RU` → 1), `disableDaysOutsideCurrentView`, пропуск `disabled`/`unavailable` дат при стрелочной навигации с
  синхронизацией `placeholder` и защищённым начальным roving-стопом `firstFocusableDate`, скрытый живой заголовок
  `role="heading" aria-level="2"` (`fullCalendarLabel`) для скринридеров, `getCellProps`/`getCellTriggerProps` для
  headless-шаблонов без дочерних компонентов, агент `calendar` (`value`, `placeholder`, `heading`, `multiple`, `invalid`,
  действия `setValue`, `clear`, `prevPage`, `nextPage`, `prevYear`, `nextYear`; отключается через `agent: false` внутри
  `useDatePicker`).
- `useCalendarHeader`, `useCalendarHeading` (`aria-hidden="true"`), `useCalendarPrev`, `useCalendarNext` (тег-зависимый
  `type="button"` / `disabled` и `aria-disabled`), `useCalendarGrid` (`role="grid"`), `useCalendarGridHead`
  (`role="rowgroup"`, `aria-hidden="true"`), `useCalendarGridBody` (`role="rowgroup"`), `useCalendarGridRow` (`role="row"`,
  устойчивый к CSS flex/grid), `useCalendarHeadCell` (`scope="col"`, локализованный `aria-label`), `useCalendarCell`
  (`role="gridcell"`, `aria-selected`) и `useCalendarCellTrigger` (`role="button"`, `aria-pressed`, `aria-current="date"`,
  `outsideVisibleView`, `Home`/`End` по текущей неделе и `PageUp`/`PageDown` + `Shift` по месяцам и годам с учётом RTL).

Оболочки (12): `CalendarRoot`, `CalendarHeader`, `CalendarHeading`, `CalendarPrev`, `CalendarNext`, `CalendarGrid`,
`CalendarGridHead`, `CalendarGridBody`, `CalendarGridRow`, `CalendarHeadCell`, `CalendarCell`, `CalendarCellTrigger`.
Все 12 однокорневые, экспонируют `$el`/`element`, поддерживают `as` и `as="template"` (`TemplateMerge`), добавлены в
`ScopedShells.vue`; папка в `VAPOR_COMPONENTS`.

Тесты: спека во всех режимах VDOM/Vapor (41/41 в VDOM и 41/41 в Vapor: сетка, локализованный заголовок и SR-heading,
перелистывание месяцев, выбор и повторное снятие выбора + `preventDeselect`, `multiple`, `fixedWeeks=false`,
`numberOfMonths=2`, `minValue`/`maxValue`/`isDateDisabled`/`isDateUnavailable`, `disableDaysOutsideCurrentView`,
`as="template"`, отсутствие утечек, SSR без mismatch, агент, axe в 5 состояниях, клавиатура APG со стрелками через
заблокированные дни, `Home`/`End`, `PageUp`/`PageDown`, `Shift+PageUp`/`Shift+PageDown`, `Enter`/`Space` и RTL), логика
(2; всего 43 файла / 229 тестов), `calendar.api.test.ts` (1: `initialFocus`, `pagedNavigation`, `readonly`, кастомный
`keymap`, тег `<a>` на `Prev`/`Next`, `weekStartsOn` из `ConfigProvider` и кастомный `DateAdapter`), kit scoped-тест
(186 в VDOM и Vapor), `demos.smoke.test.ts` (18).
Размер: `display/calendar` 20.2 КБ VDOM, Vapor 18.4 КБ. Перф (1 календарь с `n` ячейками дней, update = переключение
выбранной даты): VDOM mount ×100 4.94 мс (p75 4.20 мс), ×1000 75.2 мс (p75 50.0 мс), update ×1000 34.3 мс (×100 1.80 мс);
Vapor mount ×100 **2.96 мс** (p75 2.60 мс), ×1000 **31.6 мс** (p75 31.8 мс), update ×1000 **10.9 мс** (×100 0.97 мс).

### 8.42. Фаза 3, display: date-picker (2026-12-27)

Выбор даты и даты-времени, объединяющий `usePopper`, `useCalendar({ agent: false, hostElement })`, сегментированное
spinbutton-поле или текстовый `<input>`, нативную отправку и constraint-валидацию `<form>`, девять composables + чистые
утилиты `dateField.ts` и `parseLocalized.ts`:
- `useDatePicker(options)` — управляемые/неуправляемые `open` и `modelValue` (`Date | undefined`, синхронизация внешнего
  сброса в `undefined`), поддержка времени суток (`granularity: 'day' | 'hour' | 'minute' | 'second'`, `hourCycle: 12 | 24`,
  пошаговое приращение `step: DateStep`, `hideTimeZone`, сохранение времени при выборе дня в календаре), снятие выбора
  повторным кликом + `preventDeselect`, единый `closeOnSelect` (по умолчанию `true`) для календаря и поля (без преждевременного
  закрытия на неполном 1–2-значном вводе года), скрытый `<input type="hidden">` (`name`, `form`, `valueFormat`, всплывающие
  `input`/`change` и восстановление по `form.reset()`) + фокусируемый скрытый нативный контрол валидации
  (`type="date" | "datetime-local"`, `id`, `required`, `min`, `max`, перенос фокуса на первый сегмент/поле), агент
  `date-picker` (`value`, `open`, `granularity`, `readonly`, `invalid`, действия `setOpen`, `setValue`, `clear`).
- `useDatePickerField` + `useDatePickerSegment` — контейнер `role="group"` с локалезависимым порядком сегментов
  `role="spinbutton"` (`day`, `month`, `year`, `hour`, `minute`, `second`, `dayPeriod`) и разделителей `'literal'`
  (`aria-hidden="true"`): `ArrowUp`/`ArrowDown` с учётом `step`, цифровой type-ahead с автопереходом к следующему сегменту и
  сохранением годов `0001..0099` (`setFullYear`), `Backspace`/`Delete`, `a`/`p` для `AM`/`PM`, RTL-зависимая навигация
  `ArrowLeft`/`ArrowRight` и `getSegmentProps` для headless-шаблонов.
- `useDatePickerPlainField` — простой `<input>` (`editable`, `format`, `placeholderText`, `parseLocalizedDate` +
  `adapter.parse` по `Enter`/`blur`).
- `useDatePickerTrigger` (наследование `disabled`, тег-зависимый `type="button"` / `disabled`, условный `aria-controls`),
  `useDatePickerAnchor`, `useDatePickerContent` (`usePresence`, `useFocusScope`, `useDismissable`, `useHideOthers`,
  `useBodyScrollLock`, `acquireFocusGuard`, `--date-picker-*` CSS-переменные, приоритетный автофокус на выбранный день →
  сегодня → первый доступный день), `useDatePickerClose`, `useDatePickerCalendar`.

Оболочки: `DatePickerRoot`, `DatePickerTrigger`, `DatePickerAnchor`, `DatePickerPortal`, `DatePickerContent` (+ ленивый
внутренний `DatePickerContentImpl` с авто-порталом `portal?: boolean | Omit<DatePickerPortalProps, 'forceMount'>` и нулевой
нагрузкой в закрытом состоянии), `DatePickerClose`, `DatePickerCalendar`, `DatePickerField` (+ алиас `DatePickerInput`),
`DatePickerFieldRoot`, `DatePickerFieldSegment`, реэкспорт `DatePickerArrow` (`PopperArrow`) и 11 календарных частей
`DatePicker*`. Все визуальные части однокорневые, поддерживают `as` и `as="template"` (`TemplateMerge`), 10 элементов
добавлены в `ScopedShells.vue`, `demo.vue` переписано без VDOM `h()`; папка в `VAPOR_COMPONENTS`.
Категория **`display` полностью закрыта**.

Тесты: спека во всех режимах VDOM/Vapor (59/59 в VDOM и 59/59 в Vapor: `role="group"` + `spinbutton` сегменты, авто-портал
`role="dialog"`, выбор дня и синхронизация сегментов + `closeOnSelect` + возврат фокуса, повторное снятие выбора и
`preventDeselect`, закрытие по `Done`/`Escape`/клику снаружи/повторному клику по триггеру, `granularity="minute"` + 12ч
`AM`/`PM` + сохранение времени, `<form>` submit + `required`/`min`/`max` constraint-валидация + `form.reset()`, `disabled`,
`DatePickerAnchor` + `modal`, `as="template"`, отсутствие утечек, SSR без mismatch, агент, axe в 5 состояниях, клавиатура
сегментов и RTL), логика (4; всего 44 файла / 233 теста), `date-picker.api.test.ts` (1: `editable` `DatePickerField` с `ru`
локалью, `valueFormat`, inline `:portal="false"`, явный `DatePickerPortal` и collision-flip у нижнего края экрана), kit
scoped-тест (196 в VDOM и Vapor), `demos.smoke.test.ts` (18).
Размер: `display/date-picker` 45.7 → 48.8 КБ (+3.1 КБ: добавлены `TemplateMerge` на всех оболочках, ленивый авто-портал
`DatePickerContent`, пошаговый `step`, `<form>` `reset`/`change` и агент `date-picker`), Vapor 47.7 КБ. Перф (`n` закрытых
пикеров с полем, триггером и ленивым контентом, update = смена `modelValue` у всех `n`): VDOM mount ×100 13.7 мс (p75 17.0 мс),
×1000 223.5 мс (p75 167.3 мс), update ×1000 43.9 мс (×100 2.16 мс); Vapor mount ×100 **7.92 мс** (p75 7.15 мс), ×1000
**102.2 мс** (p75 96.5 мс), update ×1000 **25.0 мс** (×100 1.21 мс).

### 8.43. Фаза 3, feedback: toast (2026-12-27)

Всплывающие уведомления на 9 composables + чистых утилитах `utils.ts` (`isDeltaInDirection`, `getAnnounceTextContent`,
`handleAndDispatchCustomEvent`):
- `useToastProvider(options)` — валидация непустого `label`, дефолты `duration`/`swipeDirection`/`swipeThreshold`/`disableSwipe`,
  Vapor-совместимая `useCollection<string>()` (`core/behaviors/useCollection`), счётчик активных уведомлений `toastCount`,
  `viewportElement` (+ алиас `viewportRef`), общие флаги `isClosePausedRef` и `isFocusedToastEscapeKeyDownRef`.
- `useToastViewport(options)` — landmark-регион `role="region"` (`tabindex="-1"`, дефолт `<div>` по W3C ARIA-in-HTML без
  `aria-allowed-role` нарушений `<ol role="region">`): интерполяция `{hotkey}` и функция `(hotkey) => string` в `label`,
  защита от пустого `hotkey: []` + поддержка модификаторов и реактивного `hotkey`, регистрация ветки
  `dismissableLayerStack.addBranch`/`removeBranch`, пауза/возобновление таймеров по `pointerenter`/`pointermove`/`pointerleave`,
  `focusin`/`focusout` и `window` `blur`/`focus`, обход `Tab`/`Shift+Tab` от новых уведомлений к старым с чистым выходом в
  документ на обеих границах без `aria-hidden` focus-proxy узлов.
- `useToast(options)` — управляемый/неуправляемый `open` через `useControllable` (`defaultOpen = true`, `onBeforeOpenChange`),
  `usePresence` + `forceMount`, условные `aria-labelledby`/`aria-describedby`, таймер авто-скрытия с сохранением прошедшего
  времени на паузе + rAF-обратный отсчёт `remaining` и реактивный перезапуск при смене `duration`, `Escape` через `useKeymap`
  с возвратом фокуса во `viewportElement`, pointer swipe-to-dismiss по 4 направлениям (`pointer capture`, `data-swipe`,
  `--primitives-toast-swipe-move-x/y` и `--primitives-toast-swipe-end-x/y`, отменяемые `swipeStart`/`swipeMove`/`swipeCancel`/
  `swipeEnd`), отложенный на два `requestAnimationFrame` (+ 1 с fallback) скрытый live-регион `announce` (`aria-live="off"` на
  видимом уведомлении против двойного чтения SR), `toViewport` и агент `toast` (`open`, `type`, действия `dismiss`, `setOpen`
  и дочерние кнопки).
- `useToastTitle`, `useToastDescription`, `useToastAction` (обязательный `altText`, исключение текста кнопки из SR-анонса с
  подстановкой `altText`, закрытие по клику), `useToastClose` (`type="button"`, исключение иконки закрытия из SR-анонса),
  `useToastAnnounce`, `useToastAnnounceExclude`.

Оболочки: `ToastProvider`, `ToastPortal`, `ToastViewport`, `ToastRoot`, `ToastTitle`, `ToastDescription`, `ToastAction`,
`ToastClose`, `ToastAnnounce`, `ToastAnnounceExclude`. Все визуальные части однокорневые, поддерживают `as` и `as="template"`
(`TemplateMerge`), 7 элементов добавлены в `ScopedShells.vue`; папка в `VAPOR_COMPONENTS`.
Категория **`feedback` полностью закрыта**.

Тесты: спека во всех режимах VDOM/Vapor (53/53 в VDOM и 53/53 в Vapor: `role="region"` с `{hotkey}`, `role="status"` с
`aria-labelledby`/`aria-describedby`, отложенный double-rAF `announce` с подстановкой `altText` и исключением `×`, закрытие по
`ToastClose`/`ToastAction`/`Escape` с возвратом фокуса во viewport, `defaultOpen: false` + `forceMount`, swipe-to-dismiss и
`disableSwipe`, `as="template"`, отсутствие утечек глобальных слушателей, SSR без mismatch, агент `toast`, axe в 4 состояниях,
`F8` + `Tab` от новых к старым с выходом из viewport), логика (4; всего 45 файлов / 237 тестов), `toast.api.test.ts` (6:
`toViewport` с сохранением fallthrough-класса, `ToastPortal` + `dismissableLayerStack.isInBranch`, `hotkey: []` и
`isFocusedToastEscapeKeyDownRef`, отмена свайпа ниже порога, сохранение оставшегося времени по `toast.viewportPause`/
`toast.viewportResume`, автономный `ToastAnnounce`), kit scoped-тест (203 в VDOM и Vapor), `demos.smoke.test.ts` (18).
Размер: `feedback/toast` **22.5 → 18.8 КБ** (**−16.4%** при добавлении `useControllable`, `useKeymap`, `TemplateMerge` и агента
`toast`), Vapor **18.4 КБ**. Перф (1 провайдер + viewport с `n` открытыми уведомлениями, update = переключение `type` и текста
описания у всех `n`): VDOM mount ×100 10.9 мс (p75 11.25 мс), ×1000 175.2 мс (p75 130.65 мс), update ×1000 65.2 мс (×100
2.67 мс); Vapor mount ×100 **6.69 мс** (p75 6.00 мс), ×1000 **95.4 мс** (p75 94.5 мс), update ×1000 **9.77 мс** (×100
**0.64 мс**, в **6.7× быстрее** VDOM).

### 8.44. Фаза 3, color: hue-slider, alpha-slider, color-area, color-field (2026-12-27)

Четыре цветовых примитива медиаредактора (автономно через `useControllable` и в едином кластере `ColorFieldContext` без
потери `hue` в ахроматических углах `s = 0` / `v = 0` и дробного `hue` при строковом `v-model` `#rrggbbaa`):
- `color-field` (`useColorState`, `createHsvaSetters`, `useHsvaSetters`, `useColorChannelModel`, `useColorField`,
  `useColorFieldInput`, `useColorFieldLabel`, `useColorFieldSwatch`, `useColorFieldHiddenInput`) — строковая модель цвета
  (`hex` / `rgb` / `hsl`) + реактивный `hsva` (`ColorChannel` `h`/`s`/`v`/`a`), условная группа `role="group"` с
  `aria-labelledby` при кластерной сборке без `<input>`, редактирование текста с commit по `Enter`/`blur` и откатом по
  `Escape`, образец `Swatch` (`--color-field-color`, исправлен невалидный `aria-hidden=""` на `aria-hidden="true"` при
  `decorative`), нативная форма через `useFormControl` + `ColorFieldHiddenInput` (`name`, `required`, `value`, `form.reset()`),
  агент `color-field` (`value`, `format`, `alpha`, `readonly`, `invalid`, действие `setValue`).
- `hue-slider` (`useHueSlider`, `useHueSliderThumb`) — слайдер оттенка `0..360°` (`horizontal`/`vertical`, RTL, `step`/
  `largeStep` без принудительного снапа к сетке от начального смещения, прямой pointer-capture drag на рельсе с переносом фокуса
  на бегунок, `useKeymap`, `--hue-slider-color`, `useFormControl`, автономный агент `hue-slider` с `setValue` / `increment` /
  `decrement` и отключением собственного дескриптора внутри `ColorField`).
- `alpha-slider` (`useAlphaSlider`, `useAlphaSliderThumb`) — слайдер прозрачности `0..1` (`0%..100%`, округление дрейфа IEEE-754,
  `horizontal`/`vertical`, RTL, pointer-capture drag + `useKeymap`, `--alpha-slider-color`, `useFormControl`, автономный агент
  `alpha-slider`).
- `color-area` (`useColorArea`, `useColorAreaThumb`) — двумерное поле насыщенности/яркости (`s`, `v` в `0..1`, двухосевой
  pointer-capture drag и клавиатура `Arrow*` / `Shift+Arrow*` / `Home` / `End` / `PageUp` / `PageDown`, RTL-корректные
  координаты `left` бегунка и стрелок `ArrowLeft`/`ArrowRight`, `--color-area-hue`, двухосевой `aria-valuetext`,
  `useFormControl`, автономный агент `color-area` с `setValue({ s, v })`).

Оболочки: `ColorFieldRoot`, `ColorFieldInput`, `ColorFieldLabel`, `ColorFieldSwatch`, `ColorFieldHiddenInput`,
`HueSliderRoot`, `HueSliderThumb`, `AlphaSliderRoot`, `AlphaSliderThumb`, `ColorAreaRoot`, `ColorAreaThumb`. Все части
однокорневые, поддерживают `as` и `as="template"` (`TemplateMerge`), экспортируют `defineExpose({ element })` (без `$el`, чтобы
не подписывать рендер-эффект Vue на `ShallowRef` элемента при fallthrough-атрибутах), 10 элементов добавлены в
`ScopedShells.vue`; все 4 папки добавлены в `VAPOR_COMPONENTS`.
Категория **`color` полностью закрыта**.

Тесты: спеки во всех режимах VDOM/Vapor — `hue-slider.spec.ts` (43/43 VDOM и 43/43 Vapor), `alpha-slider.spec.ts` (43/43 VDOM и
43/43 Vapor), `color-area.spec.ts` (38/38 VDOM и 38/38 Vapor), `color-field.spec.ts` (41/41 VDOM и 41/41 Vapor); логика (4 файла /
5 тестов; всего 49 файлов / 242 теста); API-тесты (`hue-slider.api.test.ts` 1/1, `alpha-slider.api.test.ts` 1/1,
`color-area.api.test.ts` 1/1, `color-field.api.test.ts` 1/1 — сквозная синхронизация кластера `ColorField` + `ColorArea` +
`HueSlider` + `AlphaSlider` с сохранением оттенка через `s = 0` и `v = 0`); kit scoped-тест (213 элементов в VDOM и Vapor);
`demos.smoke.test.ts` (18/18).
Размеры:
- `color/hue-slider`: 13.68 → 13.79 КБ VDOM, **12.96 КБ** Vapor;
- `color/alpha-slider`: 13.69 → 13.81 КБ VDOM, **12.97 КБ** Vapor;
- `color/color-area`: 13.73 → 13.88 КБ VDOM, **13.05 КБ** Vapor;
- `color/color-field`: **14.80 → 12.49 КБ** (**−15.6%**) VDOM, **11.75 КБ** Vapor.
Перф:
- `hue-slider`: VDOM mount ×100 5.67 мс (p75 4.80 мс), ×1000 93.6 мс (p75 61.6 мс), update ×1000 34.5 мс (×100 1.69 мс);
  Vapor mount ×100 **3.52 мс** (p75 3.10 мс), ×1000 **37.8 мс** (p75 38.6 мс), update ×1000 **18.2 мс** (×100 **1.12 мс**,
  в **1.9× быстрее** VDOM).
- `alpha-slider`: VDOM mount ×100 5.62 мс (p75 4.60 мс), ×1000 92.5 мс (p75 64.2 мс), update ×1000 35.3 мс (×100 1.68 мс);
  Vapor mount ×100 **3.29 мс** (p75 2.90 мс), ×1000 **39.2 мс** (p75 38.1 мс), update ×1000 **14.1 мс** (×100 **0.79 мс**,
  в **2.5× быстрее** VDOM).
- `color-area`: VDOM mount ×100 11.7 мс (p75 4.88 мс), ×1000 68.3 мс (p75 57.8 мс), update ×1000 45.3 мс (p75 37.7 мс, ×100
  1.61 мс); Vapor mount ×100 **3.42 мс** (p75 3.00 мс), ×1000 **41.2 мс** (p75 38.1 мс), update ×1000 **20.0 мс** (×100
  **0.84 мс**, в **2.3× быстрее** VDOM).
- `color-field`: VDOM mount ×100 9.47 мс (p75 12.5 мс), ×1000 109.6 мс (p75 107.3 мс), update ×1000 67.1 мс (×100 2.83 мс);
  Vapor mount ×100 **5.39 мс** (p75 4.90 мс), ×1000 **64.8 мс** (p75 64.2 мс), update ×1000 **38.8 мс** (×100 **1.36 мс**,
  в **1.7×–2.1× быстрее** VDOM).

### 8.45. Canvas: histogram, compare-slider, angle-dial, levels, zoom-pan, canvas-stage, crop, transform-box, gradient-editor, curve-editor, time-ruler, waveform, timeline, keyframe-track, flow (2026-12-27)

Мигрирована финальная категория Фазы 3 (`canvas`, 15 примитивов медиа-редакторов, сцены и графового холста) на слои L2
(`composables/`) + тонкие однокорневые оболочки L3 (`components/*.vue`), с дескрипторами Agent Bridge и полной поддержкой
Vapor + Vapor-SSR:

- **Пакет 1 — инспекторы и регуляторы изображения:**
  - `histogram` (`useHistogram`, `useHistogramBars`; `HistogramRoot`, `HistogramBars`) — нормализация корзин в `linear` / `log`,
    монохромный и композитный `rgb` (развёртка в 3 первичных канала), отчёт `"no data"` для нулевых выборок, агент `histogram`.
  - `compare-slider` (`useCompareSlider`, `useCompareSliderBefore`, `useCompareSliderAfter`, `useCompareSliderDivider`,
    `useCompareSliderHandle`; `CompareSliderRoot`, `CompareSliderBefore`, `CompareSliderAfter`, `CompareSliderDivider`,
    `CompareSliderHandle`) — `clip-path` с учётом `horizontal`/`vertical` и RTL, pointer-drag и `useKeymap`, агент
    `compare-slider` (`setValue`, `stepUp`, `stepDown`).
  - `angle-dial` (`useAngleDial`, `useAngleDialThumb`; `AngleDialRoot`, `AngleDialThumb`) — круговой регулятор угла с полярной
    математикой `atan2`, `wrap` / `clamp`, привязкой по шагу и `Shift`, агент `angle-dial`.
  - `levels` (`useLevels`, `useLevelsTrack`, `useLevelsThumb`, `useLevelsHandleValue`; `LevelsRoot`, `LevelsTrack`, `LevelsThumb`,
    `LevelsHandleValue`) — трёхточечный регулятор уровней (`black`, `gamma`, `white`) с инвариантом `black < white`, логарифмической
    проекцией `gamma` и композицией с `HistogramRoot`, агент `levels`.
- **Пакет 2 — сцена, трансформация и кадрирование:**
  - `zoom-pan` (`useViewportRoot`, `useViewportSurface`, `useViewportContent`, `useZoomPan`, `useInteractionState`,
    `useZoomPanViewportApi`; `ViewportRoot`, `ViewportSurface`, `ViewportContent`) — единый матричный слой `translate + scale`
    с RAF-батчингом, ограничением `axis` и `translateExtent`, `onBeforeChange` с отменой, агент `zoom-pan`.
  - `canvas-stage` (`useCanvasStage`, `useCanvasStagePane`, `useCanvasStageContent`, `useCanvasStageZoomIndicator`;
    `CanvasStageRoot`, `CanvasStagePane`, `CanvasStageContent`, `CanvasStageZoomIndicator`) — сцена поверх `zoom-pan` с
    авто-измерением контента, центрированием и пресетами масштаба, агент `canvas-stage`.
  - `crop` (`useCrop`, `useCropOverlay`, `useCropArea`, `useCropGrid`, `useCropHandle`; `CropRoot`, `CropOverlay`, `CropArea`,
    `CropGrid`, `CropHandle`) — нормализованная рамка кадрирования `[0..1]` с фиксацией `aspectRatio`, перемещением области и 8
    ручками ресайза, агент `crop`.
  - `transform-box` (`useTransformBox`, `useTransformBoxHandle`, `useTransformBoxRotateHandle`, `useTransformBoxStatus`;
    `TransformBoxRoot`, `TransformBoxHandle`, `TransformBoxRotateHandle`, `TransformBoxStatus`) — 2D-рамка `{ x, y, width, height, rotation }`
    в локальной повёрнутой системе координат с 8 ручками масштабирования, ручкой вращения и живым статусом, агент `transform-box`.
- **Пакет 3 — кривые, градиенты и аудио/тайм-шкала:**
  - `gradient-editor` (`useGradientEditor`, `useGradientEditorTrack`, `useGradientEditorStops`, `useGradientEditorStop`,
    `useGradientEditorAngle`, `useGradientEditorColorEditor`; 6 оболочек) — редактор цветовых стопов с сортировкой, добавлением по
    клику на трек, удалением `Delete`/`Backspace`, композицией `AngleDial` и `ColorField` (`agent: false` у вложенных частей),
    агент `gradient-editor`.
  - `curve-editor` (`useCurveEditor`, `useCurveEditorGrid`, `useCurveEditorCurve`, `useCurveEditorPoint`, `useCurveEditorHandle`;
    5 оболочек) — сплайновый/безье редактор передаточной кривой (`monotone`, `catmull-rom`, `linear`, `bezier`) с касательными
    ручками `in`/`out`, агент `curve-editor`.
  - `time-ruler` (`useTimeRuler`, `useTimeRulerTick`, `useTimeRulerLabel`, `useTimeRulerCursor`,
    `useTimeRulerScreenReaderSummary`; 5 оболочек) — адаптивная временная линейка (`seconds`, `timecode`, `frames`, `beats`) на
    `internal/scale` со скраббингом, агент `time-ruler`.
  - `waveform` (`useWaveform`, `useWaveformBars`, `useWaveformPath`, `useWaveformCursor`, `useWaveformRegion`,
    `useWaveformRegionHandle`, `useWaveformSelectionPreview`, `useWaveformEmpty`; 8 оболочек) — даунсэмплинг пиков в столбики и
    SVG-контур, выделение и подрезка регионов, скраббинг курсора, агент `waveform`.
- **Пакет 4 — нелинейный монтаж и ключевые кадры:**
  - `timeline` (`useTimeline` + 9 дочерних composables; 10 оболочек `TimelineRoot`, `TimelineRuler`, `TimelineTracks`,
    `TimelineTrack`, `TimelineTrackHeader`, `TimelineClip`, `TimelineClipHandle`, `TimelinePlayhead`, `TimelineMarker`,
    `TimelineSelection`) — многодорожечный таймлайн с `useControllable` для 7 моделей, `TimelineClipContext` (без обхода DOM),
    единой roving tab-stop навигацией по клипам, сохранением фокуса при переносе клипа между дорожками (`ArrowUp`/`ArrowDown`),
    привязкой к кадрам/маркерам/краям клипов (`internal/snapping`), композицией `useTimeRuler(..., { agent: false })` + `mergeParts`
    и агентом `timeline` (`setCurrentTime`, `selectClip`, `splitClip`, `clearSelection`, `removeSelected`).
  - `keyframe-track` (`useKeyframeTrack`, `useKeyframeTrackKeyframe`, `useKeyframeTrackSegment`, `useKeyframeTrackEasingEditor`;
    4 оболочки) — дорожка ключевых кадров с интерполяцией `linear`/`step`/`bezier`, опциональным наследованием шкалы от
    `TimelineContext`, встроенным безье-редактором через `useCurveEditor(..., { agent: false })` + `mergeParts` и агентом
    `keyframe-track`.
- **Пакет 5 — графовый холст `flow` с сохранением load-bearing перф-инвариантов (§7.1):**
  - `flow` (`useFlowRoot`, `useFlow`, `useViewportApi`, `useNodesInView`, `usePanZoom`, `useNodeDrag`, `useConnection`,
    `useMarquee`, `useKeyboard`, `useInteractionState` + 13 part-composables в `useFlowParts.ts`; 15 оболочек `FlowRoot`,
    `FlowPane`, `FlowViewport`, `FlowNodeRenderer`, `FlowNodeItem`, `FlowEdgeRenderer`, `FlowEdgeItem`, `FlowConnectionLine`,
    `FlowHandle`, `FlowBackground`, `FlowPanel`, `FlowControls`, `FlowMiniMap`, `FlowNodeResizer`, `FlowNodeToolbar`).
  - Сохранены все три инварианта производительности: (1) единый трансформируемый слой `FlowViewport` (`transform-origin: 0 0`) для
    узлов и общего `<svg data-flow-edges>`, (2) `will-change: transform` строго во время активного жеста (`useInteractionState` на
    viewport и `dragging` на узле — ноль размытия текстур в покое), (3) постоянно привязанные `window`-слушатели в `useConnection`
    (мгновенные fast-flick соединения без гонок подписки) и RAF-батчинг с синхронным `flush` на `pointerup` в `usePanZoom`,
    `useNodeDrag`, `useConnection` и `FlowNodeResizer`.
  - Устранены все VDOM-only конструкции для Vapor: `getCurrentInstance()` заменён явным `viewportControlled`, render-функция
    `FlowNodeToolbar` (`h(Teleport)`, `mergeProps`) переведена на декларативный `<script setup>` SFC с `<Teleport>`, `VisuallyHidden`
    заменён встроенным `status`-партом, директивы `v-memo` убраны (в VDOM идентичность неизменённых `InternalNode` сохраняется в
    `shallowRef(Map)`, в Vapor обновления точечные), а пересечения экспортов `zoom-pan` ↔ `flow` разведены в общем Vapor-бареле без
    `[NAMESPACE_CONFLICT]` и `TS2308`. Добавлен агент `flow` (`zoomIn`, `zoomOut`, `zoomTo`, `fitView`, `selectNode`, `selectEdge`,
    `clearSelection`, `removeSelected`).

Все 15 папок `canvas/*` добавлены в `VAPOR_COMPONENTS` (итого 63 записи в `vapor.config.ts`); все однокорневые оболочки добавлены в
`ScopedShells.vue` (**292 `.scoped` элемента**, зелёные в VDOM и Vapor). Категория **`canvas` и вся Фаза 3 полностью закрыты**.

Тесты:
- Спеки VDOM (`vitest.config.ts`): **23/23 файлов, 541/541 тестов** (`compare-slider` 44/44, `keyframe-track` 41/41 + 1/1 API,
  `angle-dial` 38/38, `crop` 35/35, `gradient-editor` 35/35 + 1/1 API, `levels` 35/35 + 1/1 API, `waveform` 35/35, `canvas-stage`
  32/32 + 1/1 API, `histogram` 32/32, `time-ruler` 32/32, `timeline` 32/32 + 1/1 API, `transform-box` 32/32, `zoom-pan` 32/32,
  `curve-editor` 29/29, `flow` 29/29 + 4/4 API, `scoped.spec.ts` 292/292, `demos.smoke.test.ts` 18/18).
- Спеки Vapor (`vitest.vapor.config.ts`): **16/16 файлов, 514/514 тестов** (все 15 `canvas/*.spec.ts` + `scoped.spec.ts` 292/292).
- Логика (`vitest.logic.config.ts` по всему пакету): **64/64 файла, 282/282 теста**.
- Проверки пакета: `eslint .` — 0 ошибок и 0 предупреждений; `vue-tsc --noEmit` — 0 ошибок; `tsdown` dual-build — 753 файла, 0
  предупреждений; `size-budget.ts` — **144/144** входа в бюджете.

Размеры (gzip с общими чанками, VDOM было → стало / Vapor):
- `canvas/histogram`: 5.00 → 6.15 КБ VDOM, **5.24 КБ** Vapor;
- `canvas/compare-slider`: 10.31 → 14.26 КБ VDOM, **13.46 КБ** Vapor;
- `canvas/crop`: 11.50 → 12.52 КБ VDOM, 32.40 КБ Vapor;
- `canvas/angle-dial`: 12.37 → 14.83 КБ VDOM, **14.01 КБ** Vapor;
- `canvas/zoom-pan`: 14.17 → 17.14 КБ VDOM, **16.24 КБ** Vapor;
- `canvas/time-ruler`: 17.55 → 19.51 КБ VDOM, **18.66 КБ** Vapor;
- `canvas/transform-box`: **20.46 → 20.42 КБ** VDOM, **19.54 КБ** Vapor;
- `canvas/canvas-stage`: 19.56 → 23.06 КБ VDOM, **22.50 КБ** Vapor;
- `canvas/curve-editor`: **27.87 → 25.58 КБ (−8.2%)** VDOM, **24.67 КБ** Vapor;
- `canvas/waveform`: 24.10 → 26.36 КБ VDOM, **25.50 КБ** Vapor;
- `canvas/levels`: **33.29 → 28.57 КБ (−14.2%)** VDOM, **27.84 КБ** Vapor;
- `canvas/gradient-editor`: 30.93 → 31.42 КБ VDOM, **30.97 КБ** Vapor;
- `canvas/flow`: 29.78 → 35.59 КБ VDOM, 35.73 КБ Vapor;
- `canvas/timeline`: 34.48 → 39.34 КБ VDOM, **38.73 КБ** Vapor;
- `canvas/keyframe-track`: 40.49 → 41.83 КБ VDOM, 59.37 КБ Vapor.

Перф (VDOM vs Vapor, `vitest bench`):
- `histogram`: VDOM mount ×100 4.98 мс, ×1000 83.6 мс (p75 60.2 мс), update ×1000 26.1 мс; Vapor mount ×100 **3.37 мс**, ×1000
  **37.0 мс** (p75 37.8 мс, **2.3× быстрее**), update ×1000 **17.9 мс** (**1.5× быстрее**).
- `compare-slider`: VDOM mount ×100 10.8 мс, ×1000 180.6 мс (p75 129.4 мс), update ×1000 51.9 мс; Vapor mount ×100 **6.55 мс**,
  ×1000 **80.4 мс** (p75 78.0 мс, **2.2× быстрее**), update ×1000 **16.7 мс** (**3.1× быстрее**).
- `angle-dial`: VDOM mount ×100 5.70 мс, ×1000 95.9 мс (p75 65.7 мс), update ×1000 20.7 мс; Vapor mount ×100 **3.24 мс**, ×1000
  **43.1 мс** (p75 37.6 мс, **2.2× быстрее**), update ×1000 **7.97 мс** (**2.6× быстрее**).
- `levels`: VDOM mount ×100 13.7 мс, ×1000 188.0 мс (p75 124.3 мс), update ×1000 54.6 мс; Vapor mount ×100 **6.02 мс**, ×1000
  **68.2 мс** (p75 68.4 мс, **2.8× быстрее**), update ×1000 **23.0 мс** (**2.4× быстрее**).
- `zoom-pan`: VDOM update 0.51 мс (2 016 hz); Vapor update **0.18 мс** (**6 525 hz**, **2.8× быстрее**).
- `canvas-stage`: VDOM update 0.46 мс (2 245 hz); Vapor update **0.18 мс** (**6 498 hz**, **2.6×–2.9× быстрее**).
- `crop`: VDOM mount 5.75 мс, update 0.58 мс (1 748 hz); Vapor mount **3.58 мс** (**1.6× быстрее**), update **0.34 мс**
  (**3 057 hz**, **1.7× быстрее**).
- `transform-box`: VDOM mount 5.61 мс, update 0.54 мс (1 887 hz); Vapor mount **4.28 мс**, update **0.18 мс** (**6 203 hz**,
  **3.0×–3.3× быстрее**).
- `gradient-editor`: VDOM mount 3.19 мс, update 0.71 мс (1 432 hz); Vapor mount **2.02 мс** (**1.6× быстрее**), update
  **0.30 мс** (**3 619 hz**, **2.5× быстрее**).
- `curve-editor`: VDOM update 0.96 мс (1 044 hz); Vapor update **0.71 мс** (**1 419 hz**, **1.4× быстрее**).
- `time-ruler`: VDOM update 0.78 мс (1 374 hz); Vapor update **0.092 мс** (**9 551 hz**, **7.0× быстрее**).
- `waveform`: VDOM update ×100 1.73 мс (604 hz), ×1 0.020 мс (42 246 hz); Vapor update ×100 **0.97 мс** (**1 086 hz**, **1.8×
  быстрее**), ×1 **0.011 мс** (**85 876 hz**, **2.0× быстрее**).
- `timeline`: VDOM update 0.17 мс (6 601 hz); Vapor update **0.097 мс** (**9 326 hz**, **1.4×–1.8× быстрее**).
- `keyframe-track`: VDOM update 0.55 мс (1 871 hz); Vapor update **0.28 мс** (**3 780 hz**, **2.0× быстрее**).
- `flow`: VDOM update 0.50 мс (2 048 hz); Vapor update **0.087 мс** (**9 806 hz**, **4.8×–5.7× быстрее**).

## 9. Типовой набор тестов на каждый компонент

Каждый компонент описывается **спекой** `<name>/__test__/<name>.spec.ts`: части, APG-паттерн,
состояния, клавиатурная карта, действия агента, сценарии перфа. Общий kit
(`vue/primitives/test/kit/`) генерирует из спеки шесть групп тестов. Компонент считается готовым,
только когда все шесть зелёные во всех режимах.

Режимы рендера: **composable + нативные элементы**, **VDOM-компоненты**, **Vapor-компоненты**.
Один сценарий, kit подставляет рендер.

| Группа | Где | Что проверяет |
|---|---|---|
| **1. Логика** | Node, без DOM | Composable напрямую: переходы состояний, controlled/uncontrolled, `onBeforeChange` + `cancel()`, `disabled`/`readonly`, `by`, `keymap`-override, крайние значения (пусто, `null`, min/max). Отдельно `parts` для каждого состояния (snapshot атрибутов) |
| **2. Рендер** | Browser, 3 режима | Одинаковый DOM и поведение во всех режимах; `as`, `as="template"` (scoped-форма во всех режимах; авто-слияние в VDOM-режиме, включая SSR-гидрацию и смену корня через `v-if`; dev-warning в Vapor), `mergeParts`, пользовательские обработчики и `preventDefault`, порядок атрибутов, `v-if` на частях |
| **3. SSR** | Node + browser | `renderToString` без DOM-глобалов (snapshot), гидрация без warning'ов, совпадение id и начальных атрибутов, hidden inputs, `defaultOpen`-контент. VDOM и Vapor entry |
| **4. Agent bridge** | Browser, 3 режима | Форма в `snapshot`, каждое действие через `act`, `source: 'agent'` в details, `data-agent-hidden/secret/confirm`, отказ в `allow`, `disabled` блокирует, `query` для длинных списков; без bridge ноль подписок. `agent: null` в спеке — только для части, которая не контрол (label): агент видит то, что она называет |
| **5. Доступность** | Browser | axe в каждом состоянии (закрыто, открыто, disabled, invalid); матрица клавиатуры из спеки по APG; управление фокусом (вход, trap, возврат); все idref (`aria-labelledby/-controls/…`) указывают на существующие элементы; RTL |
| **6. Перф** | Browser bench | mount/update/unmount на 1/100/1000; пересборка parts только при изменении зависимостей (ноль новых объектов на пустом update); утечки (подписки и listeners после unmount = 0); size-budget subpath'а в обоих entry. Гейт: не хуже baseline |

Плюс существующий `demos.smoke.test.ts` для демо из доков.

### 9.1. Kit: статус (2026-12-01)

Реализован в `vue/primitives/test/kit/`, образец — `test/kit/__test__/sample/` (свитч, собранный как
будущие L2: `useControllable` + parts + `useAgentDescriptor`, оболочки, фикстуры composable/компонент/template).
Образец зелёный: **VDOM 43/43, Vapor 43/43, логика 5/5**, бенчмарк в обоих рендерерах.

- Три конфига и процесса: `vitest.config.ts` (VDOM, все `*.test.ts` + `*.spec.ts`),
  `vitest.vapor.config.ts` (только `*.spec.ts`; `vue` → Vue 3.6, SFC в Vapor, те же overrides,
  что у сборки, через общий `vapor.config.ts`), `vitest.logic.config.ts` (Node). Скрипты:
  `pnpm test` (все три), `test:vdom`, `test:vapor`, `test:logic`, `bench`, `bench:vapor`, `size`, `size:update`.
  Корневой Vitest подключает VDOM и logic; Vapor запускается только своим скриптом.
- `runComponentSpec(spec)` генерирует группы 2–5 для каждого способа использования:
  - рендер + проверка утечек: баланс listener'ов на `window`/`document`/`body` после unmount = 0,
    после прогревочного mount, чтобы не считать делегирование Vapor;
  - SSR + гидрация без mismatch и интерактивность после гидрации;
  - агент: snapshot, `act` по шагам, ноль регистраций без агента;
  - axe в каждом состоянии и клавиатура через реальные события CDP (`userEvent`).
- SSR (`globalSetup`): все `__test__/**/__fixtures__/*.vue` собираются tsdown-бандлом с `ssr: true`
  в `node_modules/.cache/primitives-ssr/<renderer>` и рендерятся в Node без DOM; HTML уходит в тесты через `inject('ssr')`.
  Для Vapor рядом с бандлом лежит симлинк `node_modules/vue` → Vue 3.6, поэтому Node сам резолвит нужную версию.
  Проверено: вывод несёт `__vapor: true` и Vapor-маркеры гидрации.
- Группа 1: `runComposable` запускает composable в настоящем экземпляре компонента через пустой
  рендерер (`createRenderer` без хоста). `useId`, `inject` и эффекты работают, DOM нет.
- Группа 6: `benchComponent` на фикстуре с `n` экземпляров, монтирование без ожидания кадра.
  Использует фикстуру `bench` Vitest 5 и печатает таблицу в `--reporter=verbose`.
  `scripts/size-budget.ts` считает gzip каждого входа `dist/` вместе с его чанками (без `vapor-ssr`),
  сравнивает с `size-budget.json` (допуск +3%), а `--update` принимает новые размеры. Базовая линия — 81 вход.
- Gotchas, найденные по пути:
  - `bench` больше не экспортируется из `vitest` (Vitest 5): 17 старых `*.bench.ts` в `src/` были сломаны
    с апгрейда. **Переведены на фикстуру** (AST-трансформация: `describe` → `it(…, async ({ bench }) => …)`,
    вызовы `bench` собраны в `bench.compare(…)`, одиночные в `bench(…).run()`). Попутно исправлена
    группа ZoomPan, которая вызывала `setProps` на дочернем компоненте и не работала никогда.
    `.bench-baseline.txt` пересобран: 17 файлов, 167 групп, 393 замера. Бенчмарки компонентов из
    `VAPOR_COMPONENTS` и kit запускаются и в Vapor (`VAPOR_BENCH`), остальные только в VDOM;
  - в браузерном режиме модули-хелперы не могут импортировать `bench`, поэтому `test/kit/index.ts`
    его не реэкспортирует, бенчмарки импортируют `./bench` напрямую;
  - `vite` не прямая зависимость primitives: Vite-сервер берётся через `createViteServer` из `vitest/node`;
  - ожидание кадра в бенчмарке упирает замеры в 16.6 мс, поэтому для бенчмарков есть `mountFixtureNow`.

Инфраструктура (исходный план):

- Vitest projects: `node` (логика, SSR-рендер), `browser` (chromium: рендер, гидрация, agent, a11y), `bench`.
  Сделано тремя конфигами, см. §9.1.
- axe уже используется точечно (`forms/label`, `forms/editable`, `overlays/drawer`, `navigation/pagination`),
  kit делает его обязательным.
- Baseline перфа: `.bench-baseline.txt` (17 bench-файлов, формат verbose-таблиц Vitest 5) расширяется на каждый компонент.
- Size-budget: `size-budget.json` с gzip-размером каждого subpath за вычетом пустого приложения, проверка в CI.
  Ориентир: заметно меньше UI SDK (у них Vue button 9.8 KB, dialog 31.9 KB).
- Generic-части kit (SSR render + hydrate helper, bench helper) нужны и toolkit (`useCookie`, storage
  composables с SSR-веткой). Пока kit живёт в primitives; если понадобится в toolkit, выносим в общий пакет (§10).

---

## 10. Решения, риски и открытые вопросы

### Решено (2026-12-01)

| # | Вопрос | Решение |
|---|---|---|
| 4 | Нумерация версии | **`1.0.0`**, выпускается после фазы 6 |
| 5 | CJS | **ESM-only** для обоих entry. Убираем `require`-ветки из `exports` и CJS-выход tsdown в фазе 1 |
| 8 | Совместимость старого API | **Не нужна**: никакого compat-слоя и codemod. Только короткий список breaking changes в релизе |
| 2 | Авто-слияние `as="template"` | Spike: гейты не пройдены (перф в обоих режимах, DX и SSR в Vapor), §4.3.1. **Решение: остаётся только в VDOM entry** (отдельный `TemplateMerge`, детерминированный, атрибуты ребёнка побеждают). В Vapor entry только scoped-slot `props` + dev-warning. Портируемая форма и форма в доках — scoped (§3.5) |
| 3 | SSR | **Обязателен в обоих entry** (§4.4). Vapor SSR проверяется в фазе 0; если Vue 3.6 его не даёт, это блокер и повод для отдельного решения |
| 10 | Тесты | **Типовой набор на каждый компонент**: логика, рендер, SSR, agent bridge, доступность, перф (§9) |
| 11 | Переиспользование | **Максимум из соседних библиотек**, недостающее сначала выносится в них (§3.0) |

### Открыто

| # | Вопрос | Варианты / предложение |
|---|---|---|
| 1 | Vue 3.6 ещё RC, у Vapor нет публичного API для части нужд | Vapor entry experimental до 3.6 stable; внутренности только в одном модуле с проверкой версии; держать минимум (желательно 0) |
| 12 | Где живёт тестовый kit | Пока в `vue/primitives/test/kit/`. Если SSR- и bench-хелперы понадобятся toolkit или writekit, выносим в общий пакет (новый `configs/vitest` или аналог) |
| 6 | Минимальная версия Vue для VDOM | `^3.5` (нужны `useId`, `useTemplateRef`, reactive props destructure) |
| 7 | Temporal-адаптер для дат | Отложить: нативный `Date` по умолчанию, интерфейс `DateAdapter` проектируем сразу |
| 9 | Протокол агента — чужой стандарт (UI SDK, beta) | Изолировать в `agent/`, схему инструментов держать в одном файле, contract-тест ловит расхождения |
