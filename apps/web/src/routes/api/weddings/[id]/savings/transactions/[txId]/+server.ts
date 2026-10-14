import type { RequestHandler } from "./$types";
import { db } from "$lib/server/db";
import { savingsGoals, savingsTransactions } from "$lib/server/db/schema";
import { eq, and } from "drizzle-orm";
import {
  ok,
  notFound,
  forbidden,
  validationError,
} from "$lib/server/utils/response";
import { requireMember } from "$lib/server/utils/guards";
import { createAuditLog } from "$lib/server/utils/audit";
import { z } from "zod";

const updateTxSchema = z.object({
  transactionMonth: z.string().optional(),
  targetAmount: z.number().int().min(0).optional(),
  actualAmount: z.number().int().min(0).optional(),
  depositType: z
    .enum(["mandatory", "extra", "investment_gain", "investment_loss"])
    .optional(),
  instrument: z
    .enum(["bank", "gold", "mutual_fund", "deposit", "cash", "other"])
    .optional(),
  saver: z.string().optional(),
  notes: z.string().optional().nullable(),
});

// PATCH /api/weddings/:id/savings/transactions/:txId
export const PATCH: RequestHandler = async ({ params, request, locals, getClientAddress }) => {
  const guard = requireMember(locals);
  if (!guard.ok) return guard.error;
  if (guard.weddingId !== params.id) return forbidden();

  const [existing] = await db
    .select()
    .from(savingsTransactions)
    .where(
      and(
        eq(savingsTransactions.id, params.txId),
        eq(savingsTransactions.weddingId, params.id),
      ),
    )
    .limit(1);

  if (!existing) return notFound("Transaksi tabungan");

  const body = await request.json().catch(() => null);
  const parsed = updateTxSchema.safeParse(body);
  if (!parsed.success) {
    return validationError(
      parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    );
  }

  const data = parsed.data;

  await db.transaction(async (tx) => {
    await tx
      .update(savingsTransactions)
      .set({
        ...(data.transactionMonth
          ? { transactionMonth: new Date(data.transactionMonth) }
          : {}),
        ...(data.targetAmount !== undefined
          ? { targetAmount: data.targetAmount }
          : {}),
        ...(data.actualAmount !== undefined
          ? { actualAmount: data.actualAmount }
          : {}),
        ...(data.depositType ? { depositType: data.depositType } : {}),
        ...(data.instrument ? { instrument: data.instrument } : {}),
        ...(data.saver !== undefined
          ? { saver: data.saver ? data.saver.trim() : null }
          : {}),
        ...(data.notes !== undefined
          ? { notes: data.notes ? data.notes.trim() : null }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(savingsTransactions.id, params.txId));

    // Recalculate total savings
    const allTx = await tx
      .select()
      .from(savingsTransactions)
      .where(eq(savingsTransactions.savingsGoalId, existing.savingsGoalId));

    const newCurrentSavings = allTx.reduce((sum: number, t: any) => {
      const amt = Number(t.actualAmount) || 0;
      if (t.depositType === "investment_loss") return sum - amt;
      return sum + amt;
    }, 0);

    await tx
      .update(savingsGoals)
      .set({
        currentSavings: Math.max(0, newCurrentSavings),
        updatedAt: new Date(),
      })
      .where(eq(savingsGoals.id, existing.savingsGoalId));
  });

  const [updated] = await db
    .select()
    .from(savingsTransactions)
    .where(eq(savingsTransactions.id, params.txId))
    .limit(1);

  // Catat riwayat perubahan ke audit_logs lengkap dengan IP dan User-Agent
  let ip = "127.0.0.1";
  try {
    ip = getClientAddress();
  } catch {
    const xff = request.headers.get("x-forwarded-for");
    ip = xff ? xff.split(",")[0].trim() : (request.headers.get("x-real-ip") || "127.0.0.1");
  }
  const userAgent = request.headers.get("user-agent") || "Unknown Device";

  await createAuditLog({
    weddingId: params.id,
    userId: guard.user.id,
    action: "savings_transaction.update",
    entityType: "savings_transaction",
    entityId: params.txId,
    oldValues: {
      transactionMonth: existing.transactionMonth,
      targetAmount: existing.targetAmount,
      actualAmount: existing.actualAmount,
      depositType: existing.depositType,
      instrument: existing.instrument,
      saver: existing.saver,
      notes: existing.notes,
    },
    newValues: {
      transactionMonth: updated.transactionMonth,
      targetAmount: updated.targetAmount,
      actualAmount: updated.actualAmount,
      depositType: updated.depositType,
      instrument: updated.instrument,
      saver: updated.saver,
      notes: updated.notes,
    },
    ipAddress: ip,
    userAgent,
  });

  return ok(updated);
};

// DELETE /api/weddings/:id/savings/transactions/:txId
export const DELETE: RequestHandler = async ({ params, request, locals, getClientAddress }) => {
  const guard = requireMember(locals);
  if (!guard.ok) return guard.error;
  if (guard.weddingId !== params.id) return forbidden();

  const [existing] = await db
    .select()
    .from(savingsTransactions)
    .where(
      and(
        eq(savingsTransactions.id, params.txId),
        eq(savingsTransactions.weddingId, params.id),
      ),
    )
    .limit(1);

  if (!existing) return notFound("Transaksi tabungan");

  await db.transaction(async (tx) => {
    await tx
      .delete(savingsTransactions)
      .where(eq(savingsTransactions.id, params.txId));

    // Recalculate total savings
    const allTx = await tx
      .select()
      .from(savingsTransactions)
      .where(eq(savingsTransactions.savingsGoalId, existing.savingsGoalId));

    const newCurrentSavings = allTx.reduce((sum: number, t: any) => {
      const amt = Number(t.actualAmount) || 0;
      if (t.depositType === "investment_loss") return sum - amt;
      return sum + amt;
    }, 0);

    await tx
      .update(savingsGoals)
      .set({
        currentSavings: Math.max(0, newCurrentSavings),
        updatedAt: new Date(),
      })
      .where(eq(savingsGoals.id, existing.savingsGoalId));
  });

  // Catat audit log penghapusan transaksi
  let ip = "127.0.0.1";
  try {
    ip = getClientAddress();
  } catch {
    const xff = request.headers.get("x-forwarded-for");
    ip = xff ? xff.split(",")[0].trim() : (request.headers.get("x-real-ip") || "127.0.0.1");
  }
  const userAgent = request.headers.get("user-agent") || "Unknown Device";

  await createAuditLog({
    weddingId: params.id,
    userId: guard.user.id,
    action: "savings_transaction.delete",
    entityType: "savings_transaction",
    entityId: params.txId,
    oldValues: {
      transactionMonth: existing.transactionMonth,
      targetAmount: existing.targetAmount,
      actualAmount: existing.actualAmount,
      depositType: existing.depositType,
      instrument: existing.instrument,
      saver: existing.saver,
      notes: existing.notes,
    },
    ipAddress: ip,
    userAgent,
  });

  return ok({ message: "Transaksi tabungan berhasil dihapus" });
};
