import { benchComponent } from '../../../../test/kit/bench';
import Many from './__fixtures__/Many.vue';

// Many closed dialogs on a page (the common case): mount, and an update of their triggers.
benchComponent('dialog', {
  fixture: Many,
  update: el => el.querySelector<HTMLButtonElement>('[data-flip]')!.click(),
});
