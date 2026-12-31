import { base, compose, imports, stylistic, tests, typescript, vitest } from '@robonen/eslint';

export default compose(base, typescript, vitest, imports, stylistic, tests);
