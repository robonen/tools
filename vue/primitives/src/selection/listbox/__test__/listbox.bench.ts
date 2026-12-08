import { benchComponent } from '../../../../test/kit/bench';
import Many from './__fixtures__/Many.vue';

// One listbox with n options: mount, and moving the selection between the ends.
benchComponent('listbox', {
  fixture: Many,
  update: el => el.querySelector<HTMLButtonElement>('[data-flip]')!.click(),
});
