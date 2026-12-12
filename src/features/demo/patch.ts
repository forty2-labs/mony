/** Apply a patch like PostgREST does: JSON drops undefined values, so those keys change nothing. */
export function applyPatch<T extends object>(row: T, patch: Partial<T>): void {
  for (const [k, v] of Object.entries(patch)) {
    if (v !== undefined) (row as Record<string, unknown>)[k] = v;
  }
}
