/// <reference types="@vitest/browser-playwright" />
// Works around a race in Vitest's Playwright provider (5.1): commands such as
// `userEvent.keyboard` find the test iframe by name (`page.frame('vitest-iframe')`),
// and every test file gets a new iframe of that name. Playwright learns about
// the swap from CDP events that Node may not have processed yet when a file
// starts, under the load of the whole suite. The first command of the file then
// gets the previous file's iframe, already removed: "frame.evaluate: Frame was
// detached". The setup file waits here, before any test of the file runs,
// until Playwright sees this file's iframe as the only test iframe.
// The reference above adds Playwright's `page` to the command context.
import type { BrowserCommand } from 'vitest/node';

const FRAME_NAME = 'vitest-iframe';
const TIMEOUT = 5000;

export const syncTestFrame: BrowserCommand<[]> = async (context) => {
  // The iframe's URL carries the test file's path as `iframeId`.
  const id = `iframeId=${encodeURIComponent(context.testPath ?? '')}`;
  const deadline = Date.now() + TIMEOUT;

  while (Date.now() < deadline) {
    const frames = context.page.frames().filter(frame => frame.name() === FRAME_NAME && !frame.isDetached());

    if (frames.length === 1 && frames[0]!.url().includes(id))
      return;

    // Yields to Node's event loop, where Playwright handles the pending frame events.
    await new Promise(resolve => setTimeout(resolve, 5));
  }

  throw new Error(`Playwright did not see the test iframe of ${context.testPath} within ${TIMEOUT} ms.`);
};

declare module 'vitest/browser' {
  interface BrowserCommands {
    /** Waits until Playwright sees this test file's iframe (see `test/kit/frame-sync.ts`). */
    syncTestFrame: () => Promise<void>;
  }
}
