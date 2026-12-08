import { base, compose, imports, stylistic, tests, typescript, vapor, vue } from '@robonen/eslint';
import { VAPOR_LINT } from './vapor.config.ts';

export default compose(base, typescript, vue, imports, stylistic, {
  name: 'primitives/overrides',
  files: ['**/*.vue'],
  rules: {
    '@stylistic/no-multiple-empty-lines': 'off',
  },
}, vapor(VAPOR_LINT), tests);
