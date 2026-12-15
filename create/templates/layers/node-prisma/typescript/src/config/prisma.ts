import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import dotenv from "dotenv";
import logger from "../utils/logger.js";
import { getTenantContext } from "../utils/tenant.context.js";

dotenv.config();

// ─── Singleton ────────────────────────────────────────────────────────────────

const globalForPrisma = global as unknown as { prisma: PrismaClient };

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);

export const basePrisma =
  globalForPrisma.prisma || new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

// ─── Types ────────────────────────────────────────────────────────────────────

interface QueryArgs {
  where?: Record<string, unknown>;
  data?: Record<string, unknown> | Record<string, unknown>[];
  create?: Record<string, unknown>;
  update?: Record<string, unknown>;
  [key: string]: unknown;
}

// ─── Global (non-tenant-scoped) models ────────────────────────────────────────

/**
 * Models that are NOT scoped to a single tenant.
 * Queries on these models bypass tenant isolation entirely.
 */
const globalModels = [
  "Tenant",
  "TenantSettings",
  "Otp",
  "User",
  "PushSubscription",
];

// ─── Prisma Extension: Automatic Tenant Isolation ─────────────────────────────

export const prisma = basePrisma.$extends({
  query: {
    $allModels: {
      async $allOperations({
        model,
        operation,
        args,
        query,
      }: {
        model: string;
        operation: string;
        args: QueryArgs;
        query: (args: QueryArgs) => Promise<unknown>;
      }) {
        // Global models are never tenant-scoped
        if (globalModels.includes(model)) {
          return query(args);
        }

        const context = getTenantContext();

        // FAIL CLOSED: reject tenant-scoped queries with no context
        if (!context) {
          throw new Error(
            `[TenantViolation] Missing tenant context for model "${model}". Operation "${operation}" rejected.`,
          );
        }

        // UNSCOPED: explicitly authorised bypass (platform admin, cross-tenant lookups)
        if (context.type === "UNSCOPED") {
          return query(args);
        }

        // TENANT: enforce isolation
        if (context.type === "TENANT") {
          const { tenantId } = context;

          if (!tenantId || typeof tenantId !== "string" || !tenantId.trim()) {
            throw new Error(
              `[TenantViolation] Invalid tenantId for model "${model}". Access denied.`,
            );
          }

          args = args || {};

          // Inject tenantId into read / mutate-by-filter operations
          const whereOperations = [
            "findUnique",
            "findFirst",
            "findMany",
            "update",
            "updateMany",
            "delete",
            "deleteMany",
            "count",
            "aggregate",
            "groupBy",
          ];

          if (whereOperations.includes(operation)) {
            args.where = { ...args.where, tenantId };
          }

          // Inject into single create
          if (operation === "create") {
            args.data = {
              ...(args.data as Record<string, unknown>),
              tenantId,
            };
          }

          // Inject into bulk create
          if (operation === "createMany") {
            if (Array.isArray(args.data)) {
              args.data = (args.data as Record<string, unknown>[]).map((d) => ({
                ...d,
                tenantId,
              }));
            } else {
              args.data = {
                ...(args.data as Record<string, unknown>),
                tenantId,
              };
            }
          }

          // Inject into upsert
          if (operation === "upsert") {
            args.create = {
              ...(args.create as Record<string, unknown>),
              tenantId,
            };
            args.update = {
              ...(args.update as Record<string, unknown>),
              tenantId,
            };
            args.where = { ...args.where, tenantId };
          }

          return query(args);
        }

        throw new Error(
          `[TenantViolation] Unrecognized context type for model "${model}".`,
        );
      },
    },
  },
}) as unknown as PrismaClient; // Cast back so Prisma types work normally

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = basePrisma;
}

// ─── Connect ──────────────────────────────────────────────────────────────────

const connectDB = async () => {
  try {
    await prisma.$connect();
    logger.success("Prisma Database connected successfully");
  } catch (error: unknown) {
    const err = error as Error;
    logger.error(`Prisma Database connection failed: ${err.message}`, error);
    process.exit(1);
  }
};

export default connectDB;
