/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type MembershipTier = "free" | "student" | "standard" | "family" | "FREE" | "STUDENT" | "STANDARD" | "FAMILY";
export type AppRole = "member" | "venue_staff" | "admin";
export type RedemptionStatus = "pending" | "redeemed" | "expired" | "cancelled";
export type AccountCreationRole = "member" | "venue_staff" | "admin";

export type UserRole = AppRole;
export type MemberTier = MembershipTier;
export type TicketStatus = RedemptionStatus;

export interface Profile {
  id: string;
  full_name: string;
  email?: string;
  role: AppRole;
  tier: MembershipTier;
  tier_expires_at: string | null;
  student_verified: boolean;
  total_saved_zar: number;
  is_flagged: boolean;
  created_at: string;
  updated_at: string;
  fullName: string;
  savedSoFar: number;
  monthlyRedemptionsUsed: number;
  monthlyLimit: number;
  avatarUrl: string;
  joinedDate: string;
  status: string;
  venue_id?: string | null;
  venueName?: string | null;
  restaurantId?: string | null;
  restaurant_code?: string | null;
  pass_code?: string;
  member_code?: string;
  staff_code?: string;
}

export type Member = Profile;

export interface Venue {
  id: string;
  restaurant_code: string;
  name: string;
  slug: string;
  area: string;
  address: string;
  image_url: string;
  is_active: boolean;
  created_at: string;
  imageUrl: string;
  category: string;
  assignedStaffId: string;
  activeDealsCount: number;
  rating: number;
}

export interface RestaurantMenuItem {
  id: string;
  venue_id: string;
  item_name: string;
  description: string;
  category: string;
  price_zar: number;
  member_discount_label: string;
  is_available: boolean;
  created_at: string;
  updated_at?: string;
}

export interface StaffMemberRecord {
  id: string;
  staff_id: string;
  user_id: string;
  full_name: string;
  email: string;
  venue_id: string;
  venue_name: string;
  restaurant_code: string;
  staff_code?: string;
  status: string;
  total_redemptions_processed: number;
  created_at: string;
}

export interface Deal {
  id: string;
  venue_id: string;
  title: string;
  description: string;
  tag_label: string;
  original_price_zar: number;
  discounted_price_zar: number;
  savings_zar: number;
  eligible_tiers: MembershipTier[];
  is_active: boolean;
  created_at: string;
  venue?: Venue;
  venueId: string;
  venueName: string;
  area: string;
  tag: string;
  originalPrice: number;
  discountedPrice: number;
  savings: number;
  minimumTier: MembershipTier;
  category: string;
  imageUrl: string;
  validDays: string[];
  terms: string;
}

export interface RedemptionTicket {
  id: string;
  member_id: string;
  venue_id: string;
  deal_id: string;
  code_6digit: string;
  qr_nonce: string;
  status: RedemptionStatus;
  savings_zar: number;
  expires_at: string;
  redeemed_at: string | null;
  redeemed_by: string | null;
  created_at: string;
  member_name: string;
  member_tier: MembershipTier;
  venue_name: string;
  deal_title: string;
  code: string;
  qrNonce: string;
  memberId: string;
  memberName: string;
  memberTier: MembershipTier;
  venueId: string;
  venueName: string;
  dealId: string;
  dealTitle: string;
  savings: number;
  expiresAt: string;
  redeemedAt: string;
  redeemedByStaffName: string;
  voidReason: string;
  createdAt: string;
}

export interface StaffUser {
  id: string;
  name: string;
  venueId: string;
  venueName: string;
  restaurantCode?: string;
  venueArea?: string;
  email: string;
}

export interface MemberPassValidationResult {
  valid: boolean;
  error?: string;
  mode: 'ticket' | 'member_pass';
  member?: Profile;
  ticket?: RedemptionTicket;
  venue?: Venue;
  eligible_discount_label?: string;
  suggested_savings_zar?: number;
  remaining_redemptions?: string;
  subscription_active?: boolean;
  menu_specials?: RestaurantMenuItem[];
}

export interface GeneratedCodeResponse {
  ok: boolean;
  error?: string;
  redemption_id?: string;
  code_6digit?: string;
  qr_nonce?: string;
  expires_at?: string;
  ttl_seconds?: number;
  deal_title?: string;
  savings_zar?: number;
  success: boolean;
  ticket?: RedemptionTicket;
}

export interface ConfirmRedemptionResponse {
  ok: boolean;
  error?: string;
  redemption_id?: string;
  member_name?: string;
  tier?: MembershipTier;
  venue_name?: string;
  deal_title?: string;
  savings_zar?: number;
  redeemed_at?: string;
  success: boolean;
  ticket?: RedemptionTicket;
}

export interface VoidTicketResponse {
  ok: boolean;
  error?: string;
  redemption_id?: string;
  previous_status?: RedemptionStatus;
  new_status?: RedemptionStatus;
  refunded_savings_zar?: number;
  reason?: string;
  success: boolean;
  ticket?: RedemptionTicket;
}

export interface TeamDashboardMetrics {
  ok: boolean;
  error?: string;
  accounts?: {
    total: number;
    members: number;
    venue_staff: number;
    admins: number;
  };
  memberships?: {
    free: number;
    student: number;
    standard: number;
    family: number;
    active_paid_subscriptions: number;
  };
  venues?: {
    total_restaurants: number;
    active_restaurants: number;
  };
  redemptions?: {
    total_redeemed: number;
    total_savings_zar: number;
  };
  analytics?: {
    by_venue: Array<{
      venue_id: string;
      venue_name: string;
      restaurant_code: string;
      redemptions: number;
      savings_zar: number;
    }>;
    by_tier: Array<{
      tier: string;
      signups: number;
      redemptions: number;
    }>;
  };
}

export interface MembershipPlanConfig {
  tier: 'free' | 'student' | 'family';
  name: string;
  price_zar: number;
  monthly_discounts_per_member: number;
  max_members: number;
  requires_verification: boolean;
  tagline: string;
  perks: string[];
  is_active: boolean;
}

