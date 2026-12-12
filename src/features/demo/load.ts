import type { DemoApi } from './types';

let cached: Promise<DemoApi> | undefined;

/** Loads the demo module on first use only, so real users never download it. */
export function loadDemo(): Promise<DemoApi> {
  cached ??= import('./index').then((m) => m.demoApi);
  return cached;
}
