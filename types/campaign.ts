export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface Milestone {
  description: string;
  amount: string; // ETH as string for precision
}

export interface CampaignDraft {
  description: string;
  totalGoal: string;
  disputeWindow: number; // seconds, default 259200 (3 days)
  milestones: Milestone[];
  riskLevel: RiskLevel;
  warnings: string[];
}

export interface ParseResult {
  totalGoal: string;
  milestones: Milestone[];
  detectedMilestoneCount: number;
}

export interface RiskAnalysisResult {
  riskLevel: RiskLevel;
  warnings: string[];
  suggestions: Milestone[];
}
