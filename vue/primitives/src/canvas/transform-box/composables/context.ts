import type { UseTransformBoxReturn } from './useTransformBox';
import { useContextFactory } from '@robonen/vue';

export type TransformBoxContext = UseTransformBoxReturn;

export const {
  inject: injectTransformBoxContext,
  provide: provideTransformBoxContext,
} = useContextFactory<TransformBoxContext>('transform-box');

export const useTransformBoxContext = injectTransformBoxContext;
