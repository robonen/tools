import { benchComponent } from '../../../../test/kit/bench';
import Many from './__fixtures__/Many.vue';

// A menubar with n closed menus: mount, and an update of every trigger label.
benchComponent('menubar', {
  fixture: Many,
  update: el => el.querySelector<HTMLButtonElement>('[data-flip]')!.click(),
});
