import { benchComponent } from '../../../../test/kit/bench';
import Many from './__fixtures__/Many.vue';

// Many closed drawers on a page (the common case): mount, and an update of their triggers.
benchComponent('drawer', {
  fixture: Many,
  update: el => el.querySelector<HTMLButtonElement>('[data-flip]')!.click(),
});
