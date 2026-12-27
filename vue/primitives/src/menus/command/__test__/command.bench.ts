import { benchComponent } from '../../../../test/kit/bench';
import Many from './__fixtures__/Many.vue';

// A command palette with n searchable items: mount, and an update of every item label/textValue.
benchComponent('command', {
  fixture: Many,
  update: el => el.querySelector<HTMLButtonElement>('[data-flip]')!.click(),
});
