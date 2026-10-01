/**
 * Format angka ke rupiah
 */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format tanggal ke format Indonesia
 */
export function formatDateId(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(d);
}

/**
 * Format nomor HP ke format WA JID-friendly (62xxx)
 */
export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) return "62" + digits.slice(1);
  if (digits.startsWith("62")) return digits;
  return "62" + digits;
}

/**
 * Mask phone number untuk logging (PII protection)
 */
export function maskPhone(phone: string): string {
  if (phone.length < 8) return "****";
  return phone.slice(0, 4) + "****" + phone.slice(-4);
}

/**
 * Hitung persentase
 */
export function calcPercentage(part: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((part / total) * 100);
}

/**
 * Hitung countdown hari
 */
export function calcDaysRemaining(targetDate: Date, from?: Date): number {
  const today = from ?? new Date();
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.ceil((targetDate.getTime() - today.getTime()) / msPerDay);
}
