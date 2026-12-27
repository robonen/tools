import type {
  AllowedComponentProps,
  Component,
  Events,
  HTMLAttributes,
  IntrinsicElementAttributes,
  SetupContext,
  VNode,
  VNodeProps,
} from 'vue';
import { h } from 'vue';
import { renderSlotChild } from './Slot';

type FunctionalComponentContext = Omit<SetupContext, 'expose'>;

type Booleanish = boolean | 'true' | 'false';

type SafeOmit<T, K extends PropertyKey> = {
  [P in keyof T as P extends K ? never : P]: T[P];
};

type DataAttributes = Record<`data-${string}` | `data${Capitalize<string>}`, unknown>;

/**
 * Global DOM attributes any part accepts and forwards, through `$attrs`, to the
 * element it renders. They are deliberately kept out of the runtime props (the
 * `@vue-ignore` marker on the heritage clause below stops the SFC compiler from
 * lifting them out of `$attrs`), so this only teaches `strictTemplates` that
 * they are valid — the runtime behaviour is unchanged.
 */
/** DOM event listeners (`onClick`, `onKeydown`, …), as Vue types them on elements. */
type PrimitiveEventHandlers = {
  [K in keyof Events]?: (payload: Events[K]) => void;
};

export interface PrimitiveAttributes extends PrimitiveEventHandlers {
  id?: string;
  role?: string;
  title?: string;
  tabindex?: number | string;
  lang?: string;
  dir?: string;
  hidden?: Booleanish | 'until-found' | '';
  inert?: Booleanish;
  autofocus?: Booleanish;
  draggable?: Booleanish;
  spellcheck?: Booleanish;
  translate?: 'yes' | 'no';
  nonce?: string;
  part?: string;
  slot?: string;
  [key: `data-${string}` | `aria-${string}`]: unknown;
}

export type PrimitiveAs = keyof IntrinsicElementAttributes | Component;

export interface PrimitiveProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: PrimitiveAs;
}

type IsBroadAs<As> = [Component] extends [As]
  ? true
  : [keyof IntrinsicElementAttributes] extends [As]
      ? true
      : false;

type ExtractPrimitivePropsInner<As> = As extends 'template'
  ? SafeOmit<HTMLAttributes, 'as'> & Record<string, unknown>
  : As extends keyof IntrinsicElementAttributes
    ? SafeOmit<IntrinsicElementAttributes[As], 'as'> & DataAttributes
    : As extends new (...args: never[]) => { $props: infer P }
      ? SafeOmit<P, 'as'>
      : As extends (props: infer P, ...args: never[]) => unknown
        ? SafeOmit<P, 'as'>
        : Record<never, never>;

export type ExtractPrimitiveProps<As> = IsBroadAs<As> extends true
  ? SafeOmit<HTMLAttributes, 'as'> & Record<string, unknown>
  : ExtractPrimitivePropsInner<As>;

type ExtractPrimitiveSlotsInner<As> = As extends new (...args: never[]) => { $slots: infer S }
  ? S
  : As extends (...args: never[]) => { __ctx?: { slots?: infer S } }
    ? NonNullable<S>
    : { default?: () => unknown };

export type ExtractPrimitiveSlots<As> = IsBroadAs<As> extends true
  ? { default?: () => unknown }
  : ExtractPrimitiveSlotsInner<As>;

type ExtractPrimitiveEmitInner<As> = As extends new (...args: never[]) => { $emit: infer E }
  ? E
  : As extends (...args: never[]) => { __ctx?: { emit?: infer E } }
    ? NonNullable<E>
    : Record<never, never>;

export type ExtractPrimitiveEmit<As> = IsBroadAs<As> extends true
  ? Record<never, never>
  : ExtractPrimitiveEmitInner<As>;

type ExtractPrimitiveElementInner<As> = As extends 'template'
  ? HTMLElement
  : As extends keyof HTMLElementTagNameMap
    ? HTMLElementTagNameMap[As]
    : As extends keyof SVGElementTagNameMap
      ? SVGElementTagNameMap[As]
      : As extends keyof MathMLElementTagNameMap
        ? MathMLElementTagNameMap[As]
        : Element;

export type ExtractPrimitiveElement<As> = IsBroadAs<As> extends true
  ? Element
  : ExtractPrimitiveElementInner<As>;

export type PrimitiveElementProps<As extends PrimitiveAs = 'div'> = {
  as?: As;
} & ExtractPrimitiveProps<As> & VNodeProps & AllowedComponentProps;

export type PrimitiveInstance<As extends PrimitiveAs = 'div'> = ExtractPrimitiveElement<As> & {
  $props: PrimitiveElementProps<As>;
  $slots: ExtractPrimitiveSlots<As>;
  $emit: ExtractPrimitiveEmit<As>;
  $el: ExtractPrimitiveElement<As>;
};

export interface PrimitiveComponent {
  new <As extends PrimitiveAs = 'div'>(
    props: PrimitiveElementProps<As>,
  ): PrimitiveInstance<As>;
  <As extends PrimitiveAs = 'div'>(
    props: PrimitiveElementProps<As>,
    ctx: FunctionalComponentContext,
  ): VNode | null;
  inheritAttrs: false;
  props: {
    as: {
      type: [StringConstructor, ObjectConstructor, FunctionConstructor];
      default: 'div';
    };
  };
}

const PrimitiveImpl = function Primitive(
  props: { as?: PrimitiveAs },
  ctx: FunctionalComponentContext,
): VNode | null {
  const as = props.as;

  return as === 'template'
    ? renderSlotChild(ctx.slots, ctx.attrs)
    : h(as as string | Component, ctx.attrs, ctx.slots);
};

PrimitiveImpl.inheritAttrs = false as const;

PrimitiveImpl.props = {
  as: {
    type: [String, Object, Function] as [StringConstructor, ObjectConstructor, FunctionConstructor],
    default: 'div' as const,
  },
};

export const Primitive = PrimitiveImpl as unknown as PrimitiveComponent;
