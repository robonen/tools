import { benchComponent } from '../../../../test/kit/bench';
import Many from './__fixtures__/Many.vue';

// A toolbar with n buttons and periodic separators: mount, and an update of every button label.
benchComponent('toolbar', {
  fixture: Many,
  update: el => el.querySelector<HTMLButtonElement>('[data-flip]')!.click(),
});
