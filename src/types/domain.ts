export type OfferLevel = "Beginner" | "Intermediate" | "Advanced";
export type BookingStatus = "BOOKED" | "CANCELLED" | "COMPLETED";
export type DemoMember = { id: string; display_name: string; avatar_seed: string; initial_credits: number };
export type DemoContext = { workspaceId: string; activeMemberId: string; members: DemoMember[] };
export type Offer = {
  id: string; mentor_id: string; mentor_name: string; title: string; category: string;
  level: OfferLevel; duration_minutes: number; credit_cost: number; description: string;
  rating_average: number | null; rating_count: number; open_slot_count: number; fully_booked: boolean; is_own_offer: boolean;
  slots: { id: string; starts_at: string; ends_at: string }[];
};
export type WalletData = { balance: number; transactions: {
  id: string; type: string; description: string; amount: number; created_at: string;
  booking_id: string | null; booking_code: string | null;
}[]; reconciled: boolean };
export type SessionRecord = {
  id: string; booking_code: string; offer_id: string; slot_id: string; learner_id: string; mentor_id: string;
  learner_name: string; mentor_name: string; offer_title: string; category: string; duration_minutes: number;
  starts_at: string; ends_at: string; credits: number; status: BookingStatus; refund_credits: number;
  has_rating: boolean; rating_score: number | null;
};
export type ApiError = { error: { code: string; message: string; details?: unknown; requestId?: string } };
