import { benchComponent } from '../../bench';
import Many from './__fixtures__/Many.vue';

benchComponent('sample-switch', {
  fixture: Many,
  update: el => el.querySelector<HTMLButtonElement>('[data-flip]')!.click(),
});
