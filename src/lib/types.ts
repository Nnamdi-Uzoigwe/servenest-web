export type Role = "customer" | "technician" | "admin" | "dispatcher";
export type StaffRole = "admin" | "dispatcher";

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: Role;
  status: "active" | "suspended";
  avatar?: { url: string; publicId: string };
  isEmailVerified: boolean;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: User;
  tokens: AuthTokens;
}

export interface MeResponse {
  user: User;
}

export type TechnicianApprovalStatus = "pending" | "approved" | "rejected" | "suspended";

export type DocumentType = "id_card" | "certificate" | "license" | "other";

export interface TechnicianDocument {
  _id: string;
  type: DocumentType;
  name: string;
  url: string;
  publicId: string;
  uploadedAt: string;
}

export interface WorkingLocation {
  state: string;
  city: string;
}

// The user details the API attaches to a technician profile
export interface TechnicianUser {
  _id: string;
  fullName: string;
  email: string;
  phone?: string;
  avatar?: { url: string; publicId: string };
  isEmailVerified: boolean;
  status: "active" | "suspended";
  suspendedReason?: string;
  createdAt: string;
}

export interface TechnicianListItem {
  _id: string;
  user: TechnicianUser;
  residentialAddress: string;
  yearsOfExperience: number;
  specializations: string[];
  workingLocations: WorkingLocation[];
  documents: TechnicianDocument[];
  references?: TechnicianReference[];
  approvalStatus: TechnicianApprovalStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface TechnicianList {
  items: TechnicianListItem[];
  pagination: Pagination;
}

export type TechnicianStats = Record<TechnicianApprovalStatus, number> & { total: number };

export type Weekday =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export interface AvailabilitySlot {
  day: Weekday;
  startTime: string;
  endTime: string;
}

export interface TechnicianDetail extends TechnicianListItem {
  bio?: string;
  weeklyAvailability: AvailabilitySlot[];
  isAvailable: boolean;
  rejectionReason?: string;
  suspensionReason?: string;
  rejectionReasons?: RejectionCode[];
  verification?: TechnicianVerification;
  reviewedBy?: { _id: string; fullName: string; email: string };
  reviewedAt?: string;
  ratingAverage: number;
  ratingCount: number;
  completedJobsCount: number;
}

export interface AuditLogItem {
  _id: string;
  action: string;
  actor?: { _id: string; fullName: string; email: string; role: string } | null;
  actorRole: string;
    metadata?: {
    from?: string;
    to?: string;
    reason?: string;
    note?: string;
    reasons?: string[];
    referenceName?: string;
    outcome?: string;
    referencesVouched?: number;
  };
  createdAt: string;
}

export interface AuditLogList {
  items: AuditLogItem[];
  pagination: Pagination;
}

export type IconKey =
  | "plumbing"
  | "electrical"
  | "ac"
  | "cleaning"
  | "generator"
  | "painting"
  | "appliance"
  | "carpentry"
  | "pest"
  | "maintenance"
  | "other";

export interface CatalogImage {
  url: string;
  publicId: string;
}

export interface AdminCategory {
  _id: string;
  name: string;
  slug: string;
  description: string;
  iconKey: IconKey;
  image?: CatalogImage;
  isActive: boolean;
  sortOrder: number;
  // Only on the list endpoint
  serviceCount?: number;
  activeServiceCount?: number;
}

export interface ServiceCategoryRef {
  _id: string;
  name: string;
  slug: string;
  iconKey: IconKey;
  isActive: boolean;
}

export interface AdminService {
  _id: string;
  category: ServiceCategoryRef;
  name: string;
  slug: string;
  description: string;
  image?: CatalogImage;
  // Whole kobo, so 850000 means 8,500 naira
  startingPrice: number;
  pricingNote: string;
  estimatedDurationMinutes: number;
  isActive: boolean;
  isAvailable: boolean;
  isFeatured: boolean;
}

export interface AdminServiceList {
  items: AdminService[];
  pagination: Pagination;
}

export type BookingStatus =
  | "pending_review"
  | "awaiting_quotation"
  | "quote_sent"
  | "awaiting_payment"
  | "confirmed"
  | "assigned"
  | "ongoing"
  | "completed"
  | "cancelled"
  | "rejected";

export type BookingWindow = "morning" | "afternoon" | "evening";

export interface BookingCustomer {
  _id: string;
  fullName: string;
  email: string;
  phone?: string;
  avatar?: { url: string; publicId: string };
  isEmailVerified?: boolean;
  status?: "active" | "suspended";
  createdAt?: string;
}

export interface AdminBookingListItem {
  _id: string;
  reference: string;
  customer: BookingCustomer;
  serviceSnapshot: {
    name: string;
    categoryName: string;
    // Whole kobo
    startingPrice: number;
    estimatedDurationMinutes: number;
  };
  description: string;
  photos: { url: string; publicId: string }[];
  address: { label: string; street: string; landmark: string; city: string; state: string };
  contactPhone: string;
  // YYYY-MM-DD in Nigerian time
  preferredDate: string;
  preferredWindow: BookingWindow;
  status: BookingStatus;
  technician?: BookingTechnician | null;
  jobStage?: JobStage;
  jobIssueOpen?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BookingHistoryEvent {
  status: BookingStatus;
  at: string;
  note?: string;
  by?: { _id: string; fullName: string; role: string } | null;
  byRole?: string;
}

export interface AdminBookingDetail extends AdminBookingListItem {
  statusHistory: BookingHistoryEvent[];
  assignmentHistory?: AssignmentEvent[];
  manualConfirmation?: { reason: string; at: string };
  assignedAt?: string;
  rejectionReason?: string;
  cancellation?: { by: "customer" | "admin"; reason?: string; at: string };
  job?: BookingJob;
  jobIssueOpen?: boolean;
}

export interface AdminBookingList {
  items: AdminBookingListItem[];
  pagination: Pagination;
}

export type BookingStats = Record<BookingStatus, number> & { total: number };

export type QuoteStatus = "sent" | "accepted" | "declined" | "expired" | "withdrawn";

export interface QuoteItem {
  label: string;
  quantity: number;
  // Whole kobo
  unitPrice: number;
  amount: number;
}

export interface QuotePerson {
  _id: string;
  fullName: string;
  role: string;
}

export interface AdminQuote {
  _id: string;
  bookingReference: string;
  version: number;
  items: QuoteItem[];
  subtotal: number;
  discount: number;
  total: number;
  notes: string;
  // YYYY-MM-DD in Nigerian time, valid through the end of that day
  validUntil: string;
  status: QuoteStatus;
  // True when it ran out but has not been closed yet
  isExpired: boolean;
  createdBy?: QuotePerson | null;
  createdByRole: string;
  respondedAt?: string;
  declineReason?: string;
  // Internal, never shown to the customer
  withdrawnReason?: string;
  withdrawnBy?: QuotePerson | null;
  createdAt: string;
}


export type ReferenceOutcome = "pending" | "vouched" | "unreachable" | "declined";

export type ReferenceRelationship =
  | "previous_employer"
  | "colleague"
  | "past_customer"
  | "community_leader"
  | "relative"
  | "other";

export type RejectionCode =
  | "id_missing"
  | "id_unclear"
  | "id_mismatch"
  | "certificate_needed"
  | "details_incomplete"
  | "references_needed"
  | "reference_unreachable"
  | "other";

export interface TechnicianReference {
  _id: string;
  name: string;
  // Masked for dispatchers, in full for administrators
  phone: string;
  relationship: ReferenceRelationship;
  outcome: ReferenceOutcome;
  // Internal notes from staff
  note?: string;
  checkedBy?: { _id: string; fullName: string } | null;
  checkedAt?: string;
}

export interface TechnicianVerification {
  idReviewed?: boolean;
  verifiedAt?: string;
}

export type JobStage =
  | "assigned"
  | "accepted"
  | "on_the_way"
  | "arrived"
  | "in_progress"
  | "completed";

export interface BookingTechnician {
  _id: string;
  user: {
    _id: string;
    fullName: string;
    email?: string;
    phone?: string;
    avatar?: { url: string; publicId: string };
  } | null;
  ratingAverage?: number;
  completedJobsCount?: number;
  yearsOfExperience?: number;
}

export interface AssignmentTechnicianRef {
  _id: string;
  user?: { fullName: string } | null;
}

// Staff only. Customers never receive this.
export interface AssignmentEvent {
  type: "assigned" | "reassigned" | "unassigned" | "declined";
  technician?: AssignmentTechnicianRef | null;
  previousTechnician?: AssignmentTechnicianRef | null;
  by?: { _id: string; fullName: string; role: string } | null;
  byRole?: string;
  at: string;
  // Why it was moved, removed or declined
  note?: string;
  // Why someone outside the job's service, area or hours was chosen anyway
  override?: string;
}

export type FitArea = "city" | "state" | "none";
// "unknown" means the technician has set no working hours at all
export type FitHours = "full" | "partial" | "none" | "unknown";

export interface Candidate {
  technicianId: string;
  name: string;
  phone?: string;
  avatarUrl?: string;
  yearsOfExperience: number;
  specializations: string[];
  ratingAverage: number;
  completedJobsCount: number;
  fit: { service: boolean; area: FitArea; hours: FitHours };
  warnings: string[];
  notes: string[];
  // Set when the technician already holds that date and window
  conflict: { reference: string } | null;
  day: Record<BookingWindow, boolean>;
  jobsThisWeek: number;
  acceptingJobs: boolean;
  isCurrent: boolean;
  level: "good" | "check" | "busy";
}

export interface CandidatesResponse {
  booking: {
    reference: string;
    status: BookingStatus;
    date: string;
    window: BookingWindow;
    category: string;
    state: string;
    city: string;
  };
  candidates: Candidate[];
}

export interface BookingJobPhoto {
  _id: string;
  kind: "before" | "after";
  url: string;
  publicId: string;
  at: string;
}

export interface BookingJobNote {
  _id: string;
  text: string;
  at: string;
}

export interface BookingJobIssue {
  _id: string;
  note: string;
  photo?: { url: string; publicId: string };
  at: string;
  resolvedAt?: string;
  resolvedBy?: { _id: string; fullName: string } | null;
  // Internal. The technician never sees it.
  resolution?: string;
}

// What the technician recorded while doing the job
export interface BookingJob {
  acceptedAt?: string;
  onTheWayAt?: string;
  arrivedAt?: string;
  startedAt?: string;
  completedAt?: string;
  summary?: string;
  photos: BookingJobPhoto[];
  notes: BookingJobNote[];
  issues: BookingJobIssue[];
}

export type PaymentStatus = "pending" | "paid" | "failed" | "abandoned";

export type RefundStatus =
  | "requested"
  | "unconfirmed"
  | "pending"
  | "processing"
  | "needs_attention"
  | "processed"
  | "failed";

export interface PaymentEvent {
  type: string;
  at: string;
  note?: string;
}

export interface PaymentRefund {
  _id: string;
  amount: number;
  method: "paystack" | "offline";
  kind: "cancellation" | "staff";
  status: RefundStatus;
  // Internal, never shown to the customer
  reason: string;
  initiatedBy?: { _id: string; fullName: string } | null;
  paystack?: { refundId?: number; expectedAt?: string };
  events: PaymentEvent[];
  createdAt: string;
}

export interface PaymentItem {
  _id: string;
  reference: string;
  bookingReference: string;
  customer: { _id: string; fullName: string; email: string } | null;
  // Whole kobo
  amount: number;
  currency: string;
  status: PaymentStatus;
  method: "paystack" | "offline";
  channel?: string;
  paidAt?: string;
  // The share ServeNest keeps, recorded when the payment was made
  commissionPercent: number;
  needsRefund?: boolean;
  flag?: string;
  refundedAmount: number;
  paystack?: { transactionId?: number; gatewayResponse?: string; fees?: number };
  offline?: { reason: string; by?: { _id: string; fullName: string } | null };
  events: PaymentEvent[];
  createdAt: string;
}

export interface PaymentDetail extends PaymentItem {
  refunds: PaymentRefund[];
}

export interface PaymentList {
  items: PaymentItem[];
  pagination: { page: number; limit: number; total: number; pages: number };
}