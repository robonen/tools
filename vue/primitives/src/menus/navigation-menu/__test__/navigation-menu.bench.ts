import { benchComponent } from '../../../../test/kit/bench';
import Many from './__fixtures__/Many.vue';

// A navigation menu with n items and a shared viewport: mount, and an update of every trigger label.
benchComponent('navigation-menu', {
  fixture: Many,
  update: el => el.querySelector<HTMLButtonElement>('[data-flip]')!.click(),
});
