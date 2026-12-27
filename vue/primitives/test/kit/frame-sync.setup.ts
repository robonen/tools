// Before any test of the file: Playwright must target this file's iframe (see frame-sync.ts).
import { commands } from 'vitest/browser';

await commands.syncTestFrame();
