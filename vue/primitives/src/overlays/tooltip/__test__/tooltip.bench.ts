import { benchComponent } from '../../../../test/kit/bench';
import Many from './__fixtures__/Many.vue';

// Many closed tooltips on a page (a toolbar's buttons): mount, and an update of their triggers.
benchComponent('tooltip', {
  fixture: Many,
  update: el => el.querySelector<HTMLButtonElement>('[data-flip]')!.click(),
});
