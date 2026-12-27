import { benchComponent } from '../../../../test/kit/bench';
import Many from './__fixtures__/Many.vue';

// Many closed hover cards on a page (an @mention per comment): mount, and an update of their triggers.
benchComponent('hover card', {
  fixture: Many,
  update: el => el.querySelector<HTMLButtonElement>('[data-flip]')!.click(),
});
