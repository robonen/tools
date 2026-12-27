import type { UseColorAreaReturn } from './useColorArea';
import { useContextFactory } from '@robonen/vue';

export type ColorAreaContext = UseColorAreaReturn;

const Ctx = useContextFactory<UseColorAreaReturn>('color-area');

export const provideColorAreaContext = Ctx.provide;
export const injectColorAreaContext = Ctx.inject;
export const useColorAreaContext = Ctx.inject;
