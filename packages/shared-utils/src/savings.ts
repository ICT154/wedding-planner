import type { SavingsCalculation } from "@wedding/shared-types";

/**
 * Hitung semua metrik savings goal
 * Formula sesuai PRD §9.3
 */
export function calculateSavings(params: {
  savingsTarget: number;
  currentSavings: number;
  weddingDate: Date;
  today?: Date;
  transactions?: Array<{ actualAmount: number }>;
}): SavingsCalculation {
  const today = params.today ?? new Date();
  const msPerDay = 1000 * 60 * 60 * 24;
  const daysRemaining = Math.ceil(
    (params.weddingDate.getTime() - today.getTime()) / msPerDay
  );
  const monthsRemaining = Math.max(0, Math.ceil(daysRemaining / 30));

  const remainingTarget = Math.max(
    0,
    params.savingsTarget - params.currentSavings
  );

  const requiredMonthlySaving =
    monthsRemaining > 0 ? Math.ceil(remainingTarget / monthsRemaining) : 0;

  const txList = params.transactions ?? [];
  const uniqueMonths = new Set(
    txList.map((t: any) => {
      if (!t.transactionMonth) return Math.random().toString();
      const d = new Date(t.transactionMonth);
      return `${d.getFullYear()}-${d.getMonth() + 1}`;
    })
  );
  const monthsCount = Math.max(1, uniqueMonths.size);
  const totalSaved = txList.reduce((sum, t: any) => {
    const amt = Number(t.actualAmount) || 0;
    if (t.depositType === 'investment_loss') return sum - amt;
    return sum + amt;
  }, 0);
  const averageMonthlySaving = txList.length > 0 ? totalSaved / monthsCount : 0;

  const projectedFinalSavings =
    params.currentSavings + averageMonthlySaving * monthsRemaining;

  const rawShortfall = params.savingsTarget - projectedFinalSavings;
  const projectedShortfall = rawShortfall > 0 ? rawShortfall : 0;
  const projectedSurplus = rawShortfall < 0 ? Math.abs(rawShortfall) : 0;

  return {
    monthsRemaining,
    requiredMonthlySaving,
    averageMonthlySaving,
    projectedFinalSavings: Math.round(projectedFinalSavings),
    projectedShortfall: Math.round(projectedShortfall),
    projectedSurplus: Math.round(projectedSurplus),
    currentSavings: params.currentSavings,
    savingsTarget: params.savingsTarget,
    remainingTarget,
  };
}

/**
 * Hitung deviasi tabungan bulan ini
 * Negatif = di bawah target, positif = di atas target
 */
export function calculateMonthlyDeviation(
  actualAmount: number,
  targetAmount: number
): number {
  return actualAmount - targetAmount;
}

/**
 * Apakah tabungan bulan ini di bawah 80% target?
 */
export function isSavingsBelowThreshold(
  actualAmount: number,
  targetAmount: number,
  threshold = 0.8
): boolean {
  if (targetAmount <= 0) return false;
  return actualAmount < targetAmount * threshold;
}
