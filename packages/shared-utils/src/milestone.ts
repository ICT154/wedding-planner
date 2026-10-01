import type { MilestoneLabel } from "@wedding/shared-types";

/**
 * Hitung milestone label berdasarkan hari sebelum wedding
 * Sesuai PRD §8.7 BR-017
 */
export function getMilestoneLabel(daysBeforeWedding: number): MilestoneLabel {
  if (daysBeforeWedding <= 1) return "H-Day";
  if (daysBeforeWedding <= 7) return "H-1W";
  if (daysBeforeWedding <= 30) return "H-1M";
  if (daysBeforeWedding <= 90) return "H-3";
  if (daysBeforeWedding <= 180) return "H-6";
  if (daysBeforeWedding <= 270) return "H-9";
  if (daysBeforeWedding <= 365) return "H-12";
  return "Other";
}

/**
 * Hitung relative deadline dalam hari dari wedding date
 */
export function calcRelativeDeadlineDays(
  weddingDate: Date,
  taskDueDate: Date
): number {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.ceil(
    (weddingDate.getTime() - taskDueDate.getTime()) / msPerDay
  );
}

/**
 * Batas tanggal per milestone untuk filtering
 */
export function getMilestoneRange(
  weddingDate: Date,
  label: MilestoneLabel
): { from: Date; until: Date } {
  const d = new Date(weddingDate);
  switch (label) {
    case "H-Day":
      return { from: addDays(d, -1), until: d };
    case "H-1W":
      return { from: addDays(d, -7), until: addDays(d, -2) };
    case "H-1M":
      return { from: addDays(d, -30), until: addDays(d, -8) };
    case "H-3":
      return { from: addDays(d, -90), until: addDays(d, -31) };
    case "H-6":
      return { from: addDays(d, -180), until: addDays(d, -91) };
    case "H-9":
      return { from: addDays(d, -270), until: addDays(d, -181) };
    case "H-12":
      return { from: addDays(d, -365), until: addDays(d, -271) };
    default:
      return { from: new Date(0), until: addDays(d, -366) };
  }
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}
