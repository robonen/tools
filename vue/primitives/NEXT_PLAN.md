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
navigation → display → feedback → color → canvas.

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
| **4. Agent bridge** | Browser, 3 режима | Форма в `snapshot`, каждое действие через `act`, `source: 'agent'` в details, `data-agent-hidden/secret/confirm`, отказ в `allow`, `disabled` блокирует, `query` для длинных списков; без bridge ноль подписок |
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
