import { isDemoMode } from './demoMode';
import { loadDemo } from './load';
import type { DemoApi } from './types';

type Fn<K extends keyof DemoApi, N extends keyof DemoApi[K]> = DemoApi[K][N] extends (
  ...args: infer A
) => infer R
  ? (...args: A) => R
  : never;

/**
 * The hand-off at the top of every real data function: outside demo mode it returns undefined and
 * the real code runs untouched; in demo mode it returns the demo implementation's promise.
 * The demo module is loaded lazily, so real users never download it.
 */
export function demoOr<K extends keyof DemoApi, N extends keyof DemoApi[K]>(
  feature: K,
  name: N,
  args: Parameters<Fn<K, N>>,
): ReturnType<Fn<K, N>> | undefined {
  if (!isDemoMode()) return undefined;
  return loadDemo().then((api) => (api[feature][name] as Fn<K, N>)(...args)) as ReturnType<
    Fn<K, N>
  >;
}
