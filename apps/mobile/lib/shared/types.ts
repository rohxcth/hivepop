// ─── Enums ────────────────────────────────────────────────────────────────────

export type FollowStatus = 'pending' | 'approved';
export type ReportStatus = 'open' | 'reviewed' | 'actioned' | 'dismissed';
export type HiveStatus =
  | 'draft'
  | 'announced'
  | 'on_sale'
  | 'sales_closed'
  | 'matching'
  | 'revealed'
  | 'live'
  | 'paused'
  | 'reviewing'
  | 'finished'
  | 'cancelled';

export type TicketStatus = 'reserved' | 'paid' | 'refunded' | 'cancelled';
export type TeamChallengeStatus = 'locked' | 'active' | 'submitted' | 'passed' | 'failed' | 'skipped';
export type AIDecision = 'pass' | 'fail' | 'unsure';
export type GenderPreference = 'none' | 'at_least_one_same' | 'only_same';
export type AgeAssuranceMethod = 'stub' | 'yoti' | 'verify_my_age' | 'ocr_labs';

// ─── Core entities ────────────────────────────────────────────────────────────

export interface Profile {
  id: string;
  username: string;
  name: string;
  photo_url: string | null;
  university: string | null;
  occupation: string | null;
  degree: string | null;
  study_year: string | null;
  interests: string[];
  mbti: string | null;
  fun_question: string | null;
  fun_question_answer: string | null;
  is_private: boolean;
  terms_accepted_at: string | null;
  status: 'active' | 'suspended' | 'banned';
  created_at: string;
}

export interface PrivateDetails {
  user_id: string;
  date_of_birth: string;        // ISO date
  age_check_passed: boolean;
  age_check_method: AgeAssuranceMethod;
  age_check_date: string;
  gender: string | null;        // self-described, optional
  gender_preference: GenderPreference;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_expires_at: string | null;
}

export interface Follow {
  id: string;
  follower_id: string;
  followed_id: string;
  status: FollowStatus;
  created_at: string;
  updated_at: string;
}

export interface Block {
  id: string;
  blocker_id: string;
  blocked_id: string;
  created_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  target_type: 'profile' | 'photo' | 'chat_message' | 'team';
  target_id: string;
  reason: string;
  status: ReportStatus;
  created_at: string;
}

// ─── Hive ─────────────────────────────────────────────────────────────────────

export interface Hive {
  id: string;
  title: string;
  status: HiveStatus;
  starts_at: string;            // full ISO timestamp
  ends_at: string;
  start_area: string;
  price_aud_cents: number;
  capacity: number;
  team_size_target: number;
  team_size_min: number;
  team_size_max: number;
  prize_percentage: number;     // 0-100
  guaranteed_pool_aud_cents: number;
  sponsor_top_up_aud_cents: number;
  ticket_bar_min_count: number; // default 100
  sales_close_at: string;
  reveal_at: string;
  shuffle_open_at: string;
  shuffle_close_at: string;
  created_at: string;
}

export interface Ticket {
  id: string;
  hive_id: string;
  user_id: string;
  stripe_payment_intent_id: string;
  status: TicketStatus;
  gender_preference: GenderPreference;
  reserved_at: string;
  paid_at: string | null;
  refunded_at: string | null;
}

// ─── Teams ────────────────────────────────────────────────────────────────────

export interface Team {
  id: string;
  hive_id: string;
  name: string;
  challenge_set_id: string;
  status: 'forming' | 'confirmed' | 'checked_in' | 'active' | 'finished';
  match_seed: string;
  created_at: string;
}

export interface TeamMember {
  team_id: string;
  user_id: string;
  status: 'active' | 'left' | 'merged';
  joined_at: string;
}

export interface ShuffleRequest {
  id: string;
  user_id: string;
  team_id: string;
  hive_id: string;
  result: 'pending' | 'swapped' | 'stayed' | 'failed';
  created_at: string;
}

// ─── Challenges ───────────────────────────────────────────────────────────────

export interface Challenge {
  id: string;
  title: string;
  instructions: string;
  category: string;
  location_name: string | null;
  location_lat: number | null;
  location_lng: number | null;
  target_time_minutes: number;
  base_points: number;
  ai_verification_criteria: string;
  example_photo_url: string | null;
  involves_strangers: boolean;
  involves_spending: boolean;
  accessibility_notes: string | null;
  ai_required: boolean;
  active: boolean;
}

export interface ChallengeSet {
  id: string;
  hive_id: string;
  created_at: string;
}

export interface SetItem {
  id: string;
  set_id: string;
  challenge_id: string;
  position: number;
}

export interface TeamChallenge {
  id: string;
  team_id: string;
  challenge_id: string;
  set_item_id: string;
  status: TeamChallengeStatus;
  unlocked_at: string | null;
  submitted_at: string | null;
  base_points: number;
  speed_points: number;
  total_points: number;
}

// ─── Submissions ──────────────────────────────────────────────────────────────

export interface Submission {
  id: string;
  team_challenge_id: string;
  team_id: string;
  photo_path: string;
  server_time: string;
  device_time: string;
  ai_decision: AIDecision | null;
  ai_confidence: number | null;
  ai_reason: string | null;
  ai_safety_flag: boolean;
  reviewer_id: string | null;
  final_decision: 'pass' | 'fail' | null;
  dispute_requested: boolean;
  created_at: string;
}

// ─── Matching types (used in packages/shared/matching.ts) ────────────────────

export interface MatchingPlayer {
  id: string;
  mutualIds: Set<string>;
  gender: string | null;
  genderPreference: GenderPreference;
  pastTeammateIds: Set<string>;
  blockedIds: Set<string>;
}

export interface MatchingResult {
  teams: string[][];            // each array is a list of player IDs
  unmatched: string[];
  seed: string;
  score: number;
}

// ─── Scoring ──────────────────────────────────────────────────────────────────

export interface ScoreInput {
  basePoints: number;
  targetTimeMinutes: number;
  unlockedAt: Date;
  submittedAt: Date;
}

export interface ScoreOutput {
  basePoints: number;
  speedPoints: number;
  totalPoints: number;
  elapsedMinutes: number;
}
