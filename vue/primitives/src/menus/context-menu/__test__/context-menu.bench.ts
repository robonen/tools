import { benchComponent } from '../../../../test/kit/bench';
import Many from './__fixtures__/Many.vue';

// Many closed context-menu regions (one per table row / canvas item): mount, and an update of their contents.
benchComponent('context-menu', {
  fixture: Many,
  update: el => el.querySelector<HTMLButtonElement>('[data-flip]')!.click(),
});
