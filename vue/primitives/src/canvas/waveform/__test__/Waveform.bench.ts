import { benchComponent } from '../../../../test/kit/bench';
import Many from './__fixtures__/Many.vue';

benchComponent('waveform', {
  fixture: Many,
  scales: [1, 100],
  update: el => el.querySelector<HTMLButtonElement>('[data-flip]')!.click(),
});
