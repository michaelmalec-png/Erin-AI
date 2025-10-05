export interface TrialSession {
  id: string;
  jurisdiction: string;
  caseType: string;
  role: string;
  trialType: string;
  phase: string;
  difficulty: string;
  status: 'active' | 'completed';
  createdAt?: Date | string;
}

export interface Witness {
  id: string;
  name: string;
  role: string;
  personality: string[];
  background: string;
  facts: Record<string, any>;
  caseType: string;
}

export interface TranscriptEntry {
  id: string;
  speaker: 'prosecutor' | 'defense' | 'witness' | 'judge';
  content: string;
  timestamp: string;
  objectionable?: boolean;
  objectionGrounds?: string;
  ruling?: 'sustained' | 'overruled';
}

export interface PerformanceMetrics {
  objectionsCaught: number;
  objectionsMissed: number;
  sustained: number;
  overruled: number;
  persuasiveness: number;
  totalQuestions: number;
  tp?: number;
  fp?: number;
  fn?: number;
  precision?: number | null;
  recall?: number | null;
  f1?: number | null;
  avg_time_margin_sec?: number;
}

export interface FeedbackData {
  run_id?: string;
  totals?: {
    score_100: number;
    grade: string;
  };
  pillars?: {
    objections_60: number;
    cross_30: number;
    flow_10: number;
  };
  metrics?: PerformanceMetrics;
  highlights?: {
    wins: string[];
    fix_next: string[];
    drill: string;
  };
  strengths?: string[];
  weaknesses?: string[];
  tips?: string[];
  legacy_highlights?: Array<{
    transcriptId: string;
    type: 'strength' | 'weakness';
    reason: string;
  }>;
}

export type ObjectionGrounds = 'hearsay' | 'leading' | 'relevance' | 'argumentative' | 'compound';

export interface TrialState {
  session: TrialSession | null;
  witness: Witness | null;
  transcript: TranscriptEntry[];
  feedback: FeedbackData | null;
  isLoading: boolean;
  currentPhase: 'setup' | 'direct' | 'cross' | 'simulation' | 'feedback' | 'complete';
}
