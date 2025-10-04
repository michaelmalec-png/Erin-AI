export interface TrialSession {
  id: string;
  jurisdiction: string;
  caseType: string;
  role: string;
  trialType: string;
  phase: string;
  difficulty: string;
  status: 'active' | 'completed';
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
}

export interface FeedbackData {
  metrics: PerformanceMetrics;
  strengths: string[];
  weaknesses: string[];
  tips: string[];
  highlights: Array<{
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
