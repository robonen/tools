import type { InjectionKey } from 'vue';
import type { SwitchApi } from './useSwitch';
import { inject, provide } from 'vue';

const KEY: InjectionKey<SwitchApi> = Symbol('fixture-switch-context');

export const provideSwitch = (api: SwitchApi) => provide(KEY, api);
export const injectSwitch = () => inject(KEY)!;
