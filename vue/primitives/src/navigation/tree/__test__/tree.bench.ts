import { benchComponent } from '../../../../test/kit/bench';
import Many from './__fixtures__/Many.vue';

// 1 TreeRoot with n visible TreeItem nodes: mount and active-node selection flip.
benchComponent('tree', {
  fixture: Many,
  update: el => el.querySelector<HTMLButtonElement>('[data-flip]')!.click(),
});
