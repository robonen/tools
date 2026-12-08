import type { TestProject } from 'vitest/node';
import { renderFixtures } from './ssr';

export default (project: TestProject) => renderFixtures(project, 'vapor');
