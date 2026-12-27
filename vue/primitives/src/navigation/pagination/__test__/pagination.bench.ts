import { benchComponent } from '../../../../test/kit/bench';
import Many from './__fixtures__/Many.vue';

// n full Pagination landmarks (First/Prev/Last/Next + showEdges page window): mount and active-page flip across all n.
benchComponent('pagination', {
  fixture: Many,
  update: el => el.querySelector<HTMLButtonElement>('[data-flip]')!.click(),
});
