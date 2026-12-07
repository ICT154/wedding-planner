// ============================================================
// ENUMS — seluruh nilai enum dari PRD
// ============================================================

export type UserRole = "bride" | "groom" | "admin";

export type WeddingStatus = "active" | "archived";

export type VendorCategory =
  | "venue"
  | "catering"
  | "decoration"
  | "wo"
  | "photography"
  | "videography"
  | "mua"
  | "attire"
  | "invitation"
  | "entertainment"
  | "mc"
  | "souvenir"
  | "transportation"
  | "other"
  | (string & {});

export type VendorStatus =
  | "prospect"
  | "contacted"
  | "negotiating"
  | "booked"
  | "rejected";

export type VendorServiceType = "indoor" | "outdoor" | "both";

export type TaskStatus = "todo" | "in_progress" | "blocked" | "done";
export type TaskPriority = "high" | "medium" | "low";

export type MilestoneLabel =
  | "H-12"
  | "H-9"
  | "H-6"
  | "H-3"
  | "H-1M"
  | "H-1W"
  | "H-1D"
  | "H-Day"
  | "Other";

export type PaymentStatus = "unpaid" | "partial" | "paid" | "overdue";
export type PaymentType = "deposit" | "installment" | "full";

export type RelationshipCategory =
  | "family_bride"
  | "family_groom"
  | "friend_bride"
  | "friend_groom"
  | "colleague"
  | "other";

export type RsvpStatus =
  | "pending"
  | "attending"
  | "not_attending"
  | "maybe"
  | "checked_in";

export type DeliveryChannel = "whatsapp" | "manual";

export type MessageDeliveryStatus =
  | "pending"
  | "queued"
  | "sent"
  | "delivered"
  | "read"
  | "failed";

export type MessageDirection = "outbound" | "inbound";

export type MessageType =
  | "invitation"
  | "rsvp_reminder"
  | "payment_reminder"
  | "rsvp_response"
  | "task_reminder"
  | "confirmation";

export type NotificationChannel = "in_app" | "whatsapp";

export type ResponseChannel = "whatsapp" | "manual" | "web";

// ============================================================
// VENDOR MATCHING TYPES
// ============================================================

export interface VendorMatchCriteria {
  category: VendorCategory;
  budgetMax: number;
  guestCount?: number;
  location?: string;
  eventType?: string;
  style?: string;
  preferredServices?: string[];
}

export interface VendorMatchResult {
  vendorId: string;
  vendorName: string;
  totalScore: number;
  breakdown: {
    locationScore: number;
    priceScore: number;
    eventTypeScore: number;
    styleScore: number;
    ratingScore: number;
    statusScore: number;
  };
  excluded: boolean;
  excludeReason?: string;
}

// ============================================================
// SAVINGS CALCULATION TYPES
// ============================================================

export interface SavingsCalculation {
  monthsRemaining: number;
  requiredMonthlySaving: number;
  averageMonthlySaving: number;
  projectedFinalSavings: number;
  projectedShortfall: number;   // positif = shortfall, negatif = surplus
  projectedSurplus: number;     // positif = surplus
  currentSavings: number;
  savingsTarget: number;
  remainingTarget: number;
}

// ============================================================
// DASHBOARD KPI TYPES
// ============================================================

export interface DashboardKpi {
  weddingDate: string;
  daysRemaining: number;
  budget: {
    planned: number;
    committed: number;
    paid: number;
    remaining: number;
    variance: number;
    percentageUsed: number;
    contingencyFund: number;
  };
  savings: SavingsCalculation;
  tasks: {
    total: number;
    done: number;
    inProgress: number;
    blocked: number;
    overdue: number;
    completionRate: number;
  };
  guests: {
    totalInvited: number;
    totalRsvpResponded: number;
    attending: number;
    notAttending: number;
    pending: number;
    checkedIn: number;
    rsvpResponseRate: number;
  };
  upcomingDeadlines: UpcomingDeadline[];
  paymentReminders: PaymentReminder[];
  financials?: {
    totalIncome: number;
    currentSavings: number;
    totalGifts: number;
    totalCashGifts: number;
    totalTransferGifts: number;
    physicalGiftCount: number;
    totalExpensePaid: number;
    totalExpenseCommitted: number;
    netCashflow: number;
  };
  categoryBreakdown?: {
    categoryId: string;
    categoryName: string;
    allocated: number;
    committed: number;
    paid: number;
    percentage: number;
  }[];
  monthlyCashflow?: {
    month: string;
    savingsIn: number;
    giftsIn: number;
    expenseOut: number;
  }[];
}

export interface UpcomingDeadline {
  type: "task" | "payment";
  id: string;
  title: string;
  dueDate: string;
  daysUntilDue: number;
  priority?: TaskPriority;
}

export interface PaymentReminder {
  budgetItemId: string;
  budgetItemName: string;
  vendorName?: string;
  remainingPayment: number;
  dueDate: string;
  daysUntilDue: number;
  status: PaymentStatus;
}

// ============================================================
// WO vs DIY COMPARISON TYPES
// ============================================================

export interface WoDiyComparison {
  wo: {
    packagePrice: number;
    includedServices: string[];
    excludedServices: string[];
    vendorsManaged: number;
    estimatedCoordHoursPerWeek: number;
    userEffortDescription?: string;
  };
  diy: {
    totalCost: number;
    vendorCount: number;
    taskCount: number;
    estimatedCoordHoursPerWeek: number;
    riskLevel: "low" | "medium" | "high";
  };
  comparison: {
    costDifference: number;  // WO - DIY (positif = DIY lebih murah)
    effortDifference: number; // DIY - WO effort (positif = DIY lebih besar usahanya)
    vendorDifference: number; // DIY vendors - WO vendors
  };
}

// ============================================================
// API RESPONSE WRAPPER
// ============================================================

export interface ApiSuccess<T> {
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
  };
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: Array<{ field: string; message: string }>;
  };
}

// ============================================================
// CHECK-IN TYPES
// ============================================================

export interface CheckInResult {
  status: "checked_in" | "already_checked_in" | "invalid" | "expired";
  guestGroup?: {
    name: string;
    attendeesCount: number;
  };
  checkedInAt?: string;
  message: string;
  existingCheckIn?: {
    checkedInAt: string;
    checkedInBy: string;
  };
}

export interface OfflineCheckIn {
  token: string;
  weddingId: string;
  timestamp: string;
  deviceInfo?: string;
  synced: boolean;
}

// ============================================================
// ONLINE WEDDING INVITATION TYPES
// ============================================================

export type InvitationTheme =
  | "botanical_ivory"
  | "royal_emerald"
  | "javanese_heritage";

export interface InvitationEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime?: string; // HH:mm atau "Selesai"
  timezone: "WIB" | "WITA" | "WIT";
  venueName: string;
  address: string;
  mapsUrl?: string;
  note?: string;
}

export interface LoveStoryItem {
  id: string;
  year: string;
  title: string;
  description: string;
}

export interface GalleryPhotoItem {
  id: string;
  url: string;
  caption?: string;
}

export interface GiftAccountItem {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface OnlineInvitationData {
  id: string;
  weddingId: string;
  slug: string;
  isPublished: boolean;
  theme: InvitationTheme;
  coverPhotoUrl: string | null;
  heroPhotoUrl: string | null;
  musicUrl: string | null;
  musicTitle: string | null;
  openingGreeting: string | null;
  quoteText: string | null;
  quoteSource: string | null;
  groomFullName: string | null;
  groomParents: string | null;
  groomPhotoUrl: string | null;
  groomInstagram: string | null;
  brideFullName: string | null;
  brideParents: string | null;
  bridePhotoUrl: string | null;
  brideInstagram: string | null;
  events: InvitationEvent[];
  loveStory: LoveStoryItem[];
  gallery: GalleryPhotoItem[];
  showGiftSection: boolean;
  giftAccounts: GiftAccountItem[];
  giftAddress: string | null;
  giftRecipient: string | null;
  dressCode: string | null;
  closingNote: string | null;
  viewCount: number;
}

export interface InvitationWishItem {
  id: string;
  weddingId: string;
  invitationId?: string | null;
  senderName: string;
  attendance: "attending" | "not_attending" | "maybe";
  attendeesCount: number;
  message: string;
  isHidden?: boolean;
  createdAt: string;
}
