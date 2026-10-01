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
  const averageMonthlySaving =
    txList.length > 0
      ? txList.reduce((sum, t) => sum + t.actualAmount, 0) / txList.length
      : 0;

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
