import { benchComponent } from '../../../../test/kit/bench';
import Many from './__fixtures__/Many.vue';

benchComponent('canvas-stage', {
  fixture: Many,
  update: el => el.querySelector<HTMLButtonElement>('[data-flip]')!.click(),
});
