import type { UseStepperReturn } from './useStepper';
import type { UseStepperItemReturn } from './useStepperItem';
import { useContextFactory } from '@robonen/vue';

/** What a stepper shares with its parts: the whole `useStepper` result. */
export type StepperContext = UseStepperReturn;
/** What a step shares with its trigger, indicator, title, description and separator. */
export type StepperItemContext = UseStepperItemReturn;

export const {
  inject: injectStepperContext,
  provide: provideStepperContext,
} = useContextFactory<StepperContext>('stepper');

export const {
  inject: injectStepperItemContext,
  provide: provideStepperItemContext,
} = useContextFactory<StepperItemContext>('stepper-item');
