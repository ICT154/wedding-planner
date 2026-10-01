import type {
  VendorMatchCriteria,
  VendorMatchResult,
  VendorCategory,
} from "@wedding/shared-types";

interface VendorForScoring {
  id: string;
  name: string;
  category: VendorCategory;
  priceMin?: number | null;
  priceMax?: number | null;
  capacityMin?: number | null;
  capacityMax?: number | null;
  location?: string | null;
  serviceType?: string | null;
  eventStyle?: string | null;
  status: string;
  averageRating?: number | null; // 1-5
}

const CATEGORIES_WITH_CAPACITY: VendorCategory[] = ["venue", "catering"];

/**
 * Vendor Matching Scoring Engine
 * Formula sesuai PRD §9.4
 *
 * Skor maksimum = 100
 * Minimum acceptable score = 50
 */
export function scoreVendors(
  vendors: VendorForScoring[],
  criteria: VendorMatchCriteria
): VendorMatchResult[] {
  return vendors
    .filter((v) => v.category === criteria.category)
    .map((vendor) => scoreVendor(vendor, criteria))
    .sort((a, b) => {
      // Sort by score desc, then by rating desc (tie-breaking)
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      // Tie-break: nama alfabetis
      return a.vendorName.localeCompare(b.vendorName);
    });
}

function scoreVendor(
  vendor: VendorForScoring,
  criteria: VendorMatchCriteria
): VendorMatchResult {
  // ── Mandatory checks ──────────────────────────────────────────────────────
  if (criteria.budgetMax > 0 && vendor.priceMin != null) {
    if (vendor.priceMin > criteria.budgetMax) {
      return excluded(vendor, "Harga minimum melebihi budget");
    }
  }

  if (
    criteria.guestCount != null &&
    CATEGORIES_WITH_CAPACITY.includes(criteria.category)
  ) {
    if (
      vendor.capacityMax != null &&
      vendor.capacityMax < criteria.guestCount
    ) {
      return excluded(vendor, "Kapasitas tidak mencukupi jumlah tamu");
    }
  }

  // ── Weighted scoring ─────────────────────────────────────────────────────
  const locationScore = scoreLocation(vendor.location, criteria.location);
  const priceScore = scorePrice(vendor.priceMin, criteria.budgetMax);
  const eventTypeScore = scoreEventType(
    vendor.serviceType,
    criteria.eventType
  );
  const styleScore = scoreStyle(vendor.eventStyle, criteria.style);
  const ratingScore = scoreRating(vendor.averageRating);
  const statusScore = scoreStatus(vendor.status);

  // Weights: location=25, price=20, eventType=20, style=15, rating=15, status=5
  const totalScore = Math.round(
    locationScore +
      priceScore +
      eventTypeScore +
      styleScore +
      ratingScore +
      statusScore
  );

  return {
    vendorId: vendor.id,
    vendorName: vendor.name,
    totalScore,
    breakdown: {
      locationScore,
      priceScore,
      eventTypeScore,
      styleScore,
      ratingScore,
      statusScore,
    },
    excluded: false,
  };
}

function excluded(vendor: VendorForScoring, reason: string): VendorMatchResult {
  return {
    vendorId: vendor.id,
    vendorName: vendor.name,
    totalScore: 0,
    breakdown: {
      locationScore: 0,
      priceScore: 0,
      eventTypeScore: 0,
      styleScore: 0,
      ratingScore: 0,
      statusScore: 0,
    },
    excluded: true,
    excludeReason: reason,
  };
}

function scoreLocation(
  vendorLocation?: string | null,
  criteriaLocation?: string
): number {
  if (!criteriaLocation || !vendorLocation) return 12; // neutral if no criteria
  const vl = vendorLocation.toLowerCase();
  const cl = criteriaLocation.toLowerCase();
  if (vl.includes(cl) || cl.includes(vl)) return 25; // exact/strong match
  // Province-level match (simplified: first word)
  const vProvince = vl.split(",")[0].trim();
  const cProvince = cl.split(",")[0].trim();
  if (vProvince === cProvince) return 15;
  return 0;
}

function scorePrice(
  priceMin?: number | null,
  budgetMax?: number
): number {
  if (!budgetMax || !priceMin) return 10; // neutral
  const ratio = priceMin / budgetMax;
  if (ratio <= 0.8) return 20;
  if (ratio <= 1.0) return 10;
  return 0;
}

function scoreEventType(
  serviceType?: string | null,
  eventType?: string
): number {
  if (!eventType || !serviceType) return 10; // neutral
  const st = serviceType.toLowerCase();
  const et = eventType.toLowerCase();
  if (st === "both") return 20;
  if (st === et) return 20;
  return 0;
}

function scoreStyle(vendorStyle?: string | null, criteriaStyle?: string): number {
  if (!criteriaStyle || !vendorStyle) return 7; // neutral
  if (vendorStyle.toLowerCase().includes(criteriaStyle.toLowerCase())) return 15;
  return 0;
}

function scoreRating(rating?: number | null): number {
  if (!rating) return 7; // neutral (3.5/5 default)
  return Math.round((rating / 5) * 15);
}

function scoreStatus(status: string): number {
  switch (status) {
    case "negotiating": return 5;
    case "contacted": return 3;
    case "prospect": return 1;
    case "booked": return 0; // sudah dipilih, tidak perlu di-match lagi
    case "rejected": return 0;
    default: return 0;
  }
}

export const MINIMUM_ACCEPTABLE_SCORE = 50;
