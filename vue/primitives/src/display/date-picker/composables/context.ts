import type { UseDatePickerReturn } from './useDatePicker';
import type { UseDatePickerFieldReturn } from './useDatePickerParts';
import { useContextFactory } from '@robonen/vue';

export type DatePickerRootContext = UseDatePickerReturn;
export type DatePickerFieldContext = UseDatePickerFieldReturn;

const RootCtx = useContextFactory<UseDatePickerReturn>('date-picker');
export const provideDatePickerContext = RootCtx.provide;
export const injectDatePickerContext = RootCtx.inject;
export const provideDatePickerRootContext = RootCtx.provide;
export const useDatePickerRootContext = RootCtx.inject;

const FieldCtx = useContextFactory<UseDatePickerFieldReturn>('date-picker-field');
export const provideDatePickerFieldContext = FieldCtx.provide;
export const injectDatePickerFieldContext = FieldCtx.inject;
export const useDatePickerFieldContext = FieldCtx.inject;

const PortalCtx = useContextFactory<boolean | null>('date-picker-portal');
export const provideDatePickerPortalContext = PortalCtx.provide;
export const injectDatePickerPortalContext = PortalCtx.inject;
