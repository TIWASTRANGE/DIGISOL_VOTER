export interface Election {
  id: number;
  title: string;
  description: string | null;
  status: 'draft' | 'published' | 'closed';
  voting_method: 'direct' | 'multi_vote';
  shuffle_candidates: boolean;
  require_voter_name: boolean;
  seal_results: boolean;
  show_results_after_vote: boolean;
  live_election_monitor: boolean;
  allow_skip_positions: boolean;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
  positions?: Position[];
  groups?: VoterGroup[];
  voucher_stats?: { total: number; used: number };
  // List endpoint only
  position_count?: number;
  voucher_count?: number;
  voted_count?: number;
}

export interface Position {
  id: number;
  election_id: number;
  title: string;
  description: string | null;
  sort_order: number;
  max_votes: number;
  restricted_to_group_id: number | null;
  group_name: string | null;
  nominee_count?: number;
  nominees?: Nominee[];
}

export interface Nominee {
  id: number;
  full_name: string;
  email: string | null;
  division: string | null;
  role: string | null;
  photo_url: string | null;
  position_nominee_id?: number;
  nominee_id?: number;
}

export interface VoterGroup {
  id: number;
  election_id: number;
  name: string;
  voucher_count?: number;
  used_count?: number;
}

export interface Voucher {
  id: number;
  election_id: number;
  group_id: number | null;
  code: string;
  voter_name: string | null;
  is_used: boolean;
  used_at: string | null;
  group_name: string | null;
}

export interface BallotData {
  election: {
    id: number;
    title: string;
    description: string | null;
    voting_method: 'direct' | 'multi_vote';
    require_voter_name: boolean;
    allow_skip_positions: boolean;
  };
  voucher_id: number | null; // null in an admin preview
  positions: BallotPosition[];
}

export interface BallotPosition {
  id: number;
  title: string;
  description: string | null;
  sort_order: number;
  max_votes: number;
  nominees: BallotNominee[];
}

export interface BallotNominee {
  position_nominee_id: number;
  nominee_id: number;
  full_name: string;
  photo_url: string | null;
  division: string | null;
  role: string | null;
}

export interface Turnout {
  total: number;
  used: number;
}

export interface AuditEntry {
  voucher_id: number;
  code: string;
  voter_name: string | null;
  submitted_at: string;
  group_name: string | null;
}

export interface AdminResults {
  election: Election;
  sealed: boolean;
  turnout: Turnout;
  results: ElectionResult[];
  audit: AuditEntry[];
  total_submissions: number;
}

export interface PublicResult {
  position: { id: number; title: string; description: string | null; sort_order: number };
  nominees: { full_name: string; photo_url: string | null; vote_count: number }[];
}

export interface LiveResults {
  election: { id: number; title: string; description: string | null; status: Election["status"]; end_date: string | null };
  sealed: boolean;
  turnout: Turnout;
  results: PublicResult[];
}

export interface SubmitResponse {
  message: string;
  election_id: number;
  live_monitor: boolean;
  results?: PublicResult[];
  results_sealed?: boolean;
}

export interface ElectionResult {
  position: Position;
  total_voters: number;
  nominees: {
    position_nominee_id: number;
    full_name: string;
    photo_url: string | null;
    division: string | null;
    role: string | null;
    vote_count: number;
  }[];
}
