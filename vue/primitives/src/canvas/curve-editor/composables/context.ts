import type { UseCurveEditorReturn } from './useCurveEditor';
import { useContextFactory } from '@robonen/vue';

export type CurveEditorContext = UseCurveEditorReturn;

const ctx = useContextFactory<CurveEditorContext>('CurveEditorContext');

export const provideCurveEditorContext = ctx.provide;
export const injectCurveEditorContext = ctx.inject;
export const useCurveEditorContext = ctx.inject;
