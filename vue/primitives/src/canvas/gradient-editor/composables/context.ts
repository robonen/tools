import type { UseGradientEditorReturn } from './useGradientEditor';
import { useContextFactory } from '@robonen/vue';

export type GradientEditorContext = UseGradientEditorReturn;

const ctx = useContextFactory<GradientEditorContext>('GradientEditorContext');

export const provideGradientEditorContext = ctx.provide;
export const injectGradientEditorContext = ctx.inject;
export const useGradientEditorContext = ctx.inject;
