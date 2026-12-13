export const STUB = Symbol('demo-stub');

/** Placeholder for a not-yet-implemented demo function: rejects, and is detectable via isStub. */
export function stub<F extends (...a: never[]) => unknown>(name: string): F {
  const fn = () => Promise.reject(new Error(`demo: ${name} not implemented`));
  (fn as unknown as Record<symbol, boolean>)[STUB] = true;
  return fn as unknown as F;
}

export function isStub(fn: unknown): boolean {
  return typeof fn === 'function' && (fn as unknown as Record<symbol, unknown>)[STUB] === true;
}
