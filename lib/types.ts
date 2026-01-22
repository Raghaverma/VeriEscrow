/**
 * Type definitions for EscrowEngine contract integration
 */

export enum MilestoneStatus {
  LOCKED = 0,
  ACTIVE = 1,
  PENDING_REVIEW = 2,
  DISPUTED = 3,
  COMPLETED = 4,
  REFUNDED = 5,
}

export interface Milestone {
  descriptionHash: string;
  amount: bigint;
  unlockTime: bigint;
  status: MilestoneStatus;
  proofEvidence: string;
}

export interface Campaign {
  creator: string;
  totalGoal: bigint;
  totalRaised: bigint;
  disputeWindow: bigint;
  isCancelled: boolean;
  milestoneCount: bigint;
}

export interface CampaignWithMilestones extends Campaign {
  id: bigint;
  milestones: Milestone[];
}

export interface ContributorInfo {
  address: string;
  amount: bigint;
  percentage: number;
}

export interface CreateCampaignParams {
  descriptionHashes: string[];
  amounts: bigint[];
  disputeWindow: bigint;
  totalValue: bigint;
}

export interface TransactionReceipt {
  hash: string;
  blockNumber: number;
  status: 'success' | 'failed';
}

// Event types for frontend consumption
export interface CampaignCreatedEvent {
  campaignId: bigint;
  creator: string;
  totalGoal: bigint;
}

export interface ContributionMadeEvent {
  campaignId: bigint;
  backer: string;
  amount: bigint;
}

export interface ProofSubmittedEvent {
  campaignId: bigint;
  milestoneId: bigint;
  releaseTime: bigint;
}

export interface DisputeRaisedEvent {
  campaignId: bigint;
  milestoneId: bigint;
  disputer: string;
}

export interface FundsWithdrawnEvent {
  campaignId: bigint;
  milestoneId: bigint;
  amount: bigint;
}

export interface MilestoneRefundedEvent {
  campaignId: bigint;
  milestoneId: bigint;
}

export interface DisputeResolvedEvent {
  campaignId: bigint;
  milestoneId: bigint;
  approved: boolean;
}

// Helper type for status display
export const MilestoneStatusDisplay: Record<MilestoneStatus, string> = {
  [MilestoneStatus.LOCKED]: 'Locked',
  [MilestoneStatus.ACTIVE]: 'Active',
  [MilestoneStatus.PENDING_REVIEW]: 'Pending Review',
  [MilestoneStatus.DISPUTED]: 'Disputed',
  [MilestoneStatus.COMPLETED]: 'Completed',
  [MilestoneStatus.REFUNDED]: 'Refunded',
};

// Helper type for status colors (Tailwind classes)
export const MilestoneStatusColor: Record<MilestoneStatus, string> = {
  [MilestoneStatus.LOCKED]: 'text-slate-500',
  [MilestoneStatus.ACTIVE]: 'text-warning',
  [MilestoneStatus.PENDING_REVIEW]: 'text-warning',
  [MilestoneStatus.DISPUTED]: 'text-error',
  [MilestoneStatus.COMPLETED]: 'text-success',
  [MilestoneStatus.REFUNDED]: 'text-slate-400',
};
