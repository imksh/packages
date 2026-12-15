import { AsyncLocalStorage } from "async_hooks";

// ─── Types ────────────────────────────────────────────────────────────────────

// ─── AsyncLocalStorage Store ───────────────────────────────────────────────────

export const tenantContext = new AsyncLocalStorage();

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Run `fn` with an active TENANT context scoped to `tenantId`.
 * All Prisma queries inside `fn` will automatically be filtered by this tenant.
 */
export function runWithTenant(tenantId, fn) {
  return tenantContext.run(
    {
      type: "TENANT",
      tenantId,
    },
    fn,
  );
}

/**
 * Run `fn` without tenant scoping (e.g. for platform admins or cross-tenant lookups).
 * Requires a `reason` for auditability.
 */
export function runUnscoped({ reason, userId }, fn) {
  return tenantContext.run(
    {
      type: "UNSCOPED",
      reason,
      userId,
    },
    fn,
  );
}

/**
 * Returns the current tenant context value, or `undefined` if not set.
 */
export const getTenantContext = () => {
  return tenantContext.getStore();
};
