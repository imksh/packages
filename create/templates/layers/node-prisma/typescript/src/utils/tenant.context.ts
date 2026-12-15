import { AsyncLocalStorage } from "async_hooks";

// ─── Types ────────────────────────────────────────────────────────────────────

export type TenantContextValue =
  | { type: "TENANT"; tenantId: string }
  | { type: "UNSCOPED"; reason: string; userId?: string };

// ─── AsyncLocalStorage Store ───────────────────────────────────────────────────

export const tenantContext = new AsyncLocalStorage<TenantContextValue>();

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Run `fn` with an active TENANT context scoped to `tenantId`.
 * All Prisma queries inside `fn` will automatically be filtered by this tenant.
 */
export function runWithTenant<T>(tenantId: string, fn: () => T): T {
  return tenantContext.run({ type: "TENANT", tenantId }, fn);
}

/**
 * Run `fn` without tenant scoping (e.g. for platform admins or cross-tenant lookups).
 * Requires a `reason` for auditability.
 */
export function runUnscoped<T>(
  { reason, userId }: { reason: string; userId?: string },
  fn: () => T,
): T {
  return tenantContext.run({ type: "UNSCOPED", reason, userId }, fn);
}

/**
 * Returns the current tenant context value, or `undefined` if not set.
 */
export const getTenantContext = (): TenantContextValue | undefined => {
  return tenantContext.getStore();
};
