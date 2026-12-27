import { benchComponent } from '../../../../test/kit/bench';
import Many from './__fixtures__/Many.vue';

// n closed Select instances with declarative items: mount (zero portal/content nodes), and update selected value across all n.
benchComponent('select', {
  fixture: Many,
  update: el => el.querySelector<HTMLButtonElement>('[data-flip]')!.click(),
});
