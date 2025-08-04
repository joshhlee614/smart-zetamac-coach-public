export interface Problem {
  question: string;
  answer: string;
  latency: number;
  operation?: 'addition' | 'subtraction' | 'multiplication' | 'division';
  operands?: number[];
}

export interface Session {
  id: string;
  timestamp: Date;
  score: number;
  userId: string;
  problems: Problem[];
}

export interface UserStats {
  avgScore: number;
  maxScore: number;
  sessionCount: number;
  avgLatencyByOperation: Record<string, number>;
  trends: {
    scores: number[];
    dates: Date[];
  };
}

export interface WeaknessAnalysis {
  slowestOperation: string;
  avgLatency: number;
  problemAreas: {
    operation: string;
    avgLatency: number;
    count: number;
  }[];
}

export interface ZetamacSettings {
  operation: string;
  range: string;
  duration: number;
  description: string;
}

export interface UserProfile {
  userId: string;
  preferredSettings?: ZetamacSettings;
  lastAnalysis?: WeaknessAnalysis;
  createdAt: Date;
  updatedAt: Date;
}