/**
 * Helper functions for interacting with EscrowEngine contract
 * These functions provide type-safe wrappers around ethers.js calls
 */

import { ethers } from "ethers";
import type { EscrowEngine } from "../typechain-types";
import type {
  Campaign,
  Milestone,
  CampaignWithMilestones,
  CreateCampaignParams,
} from "./types";

/**
 * Formats wei to ETH with specified decimal places
 */
export function formatEther(wei: bigint, decimals: number = 4): string {
  return parseFloat(ethers.formatEther(wei)).toFixed(decimals);
}

/**
 * Parses ETH to wei
 */
export function parseEther(eth: string): bigint {
  return ethers.parseEther(eth);
}

/**
 * Generates keccak256 hash for milestone description
 */
export function hashDescription(description: string): string {
  return ethers.id(description);
}

/**
 * Validates campaign creation parameters
 */
export function validateCampaignParams(
  params: CreateCampaignParams
): { valid: boolean; error?: string } {
  if (params.descriptionHashes.length === 0) {
    return { valid: false, error: "At least one milestone required" };
  }

  if (params.descriptionHashes.length !== params.amounts.length) {
    return { valid: false, error: "Description hashes and amounts length mismatch" };
  }

  const totalAmount = params.amounts.reduce((sum, amount) => sum + amount, 0n);
  if (totalAmount !== params.totalValue) {
    return {
      valid: false,
      error: `Total milestone amounts (${formatEther(totalAmount)} ETH) must equal total value (${formatEther(params.totalValue)} ETH)`,
    };
  }

  if (params.disputeWindow <= 0n) {
    return { valid: false, error: "Dispute window must be positive" };
  }

  for (const amount of params.amounts) {
    if (amount <= 0n) {
      return { valid: false, error: "All milestone amounts must be positive" };
    }
  }

  return { valid: true };
}

/**
 * Fetches complete campaign data including milestones
 */
export async function getCampaignWithMilestones(
  contract: EscrowEngine,
  campaignId: bigint
): Promise<CampaignWithMilestones> {
  const [campaign, milestones] = await Promise.all([
    contract.getCampaign(campaignId),
    contract.getCampaignMilestones(campaignId),
  ]);

  return {
    id: campaignId,
    creator: campaign[0],
    totalGoal: campaign[1],
    totalRaised: campaign[2],
    disputeWindow: campaign[3],
    isCancelled: campaign[4],
    milestoneCount: campaign[5],
    milestones: milestones.map((m) => ({
      descriptionHash: m.descriptionHash,
      amount: m.amount,
      unlockTime: m.unlockTime,
      status: Number(m.status),
      proofEvidence: m.proofEvidence,
    })),
  };
}

/**
 * Checks if a milestone can be disputed
 */
export function canDisputeMilestone(
  milestone: Milestone,
  currentTimestamp: bigint
): boolean {
  return (
    milestone.status === 2 && // PENDING_REVIEW
    currentTimestamp < milestone.unlockTime
  );
}

/**
 * Checks if milestone funds can be withdrawn
 */
export function canWithdrawMilestone(
  milestone: Milestone,
  currentTimestamp: bigint,
  hasActiveDispute: boolean
): boolean {
  return (
    milestone.status === 2 && // PENDING_REVIEW
    currentTimestamp >= milestone.unlockTime &&
    !hasActiveDispute
  );
}

/**
 * Calculates time remaining in dispute window
 */
export function getDisputeTimeRemaining(
  milestone: Milestone,
  currentTimestamp: bigint
): bigint {
  if (milestone.status !== 2) {
    return 0n;
  }

  if (currentTimestamp >= milestone.unlockTime) {
    return 0n;
  }

  return milestone.unlockTime - currentTimestamp;
}

/**
 * Formats seconds to human-readable duration
 */
export function formatDuration(seconds: bigint): string {
  const secs = Number(seconds);

  if (secs < 60) {
    return `${secs}s`;
  }

  const minutes = Math.floor(secs / 60);
  if (minutes < 60) {
    return `${minutes}m`;
  }

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h ${minutes % 60}m`;
  }

  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h`;
}

/**
 * Calculates proportional refund for a contributor
 */
export function calculateRefund(
  contributionAmount: bigint,
  totalRaised: bigint,
  milestoneAmount: bigint
): bigint {
  if (totalRaised === 0n) {
    return 0n;
  }

  return (milestoneAmount * contributionAmount) / totalRaised;
}

/**
 * Estimates gas for contract function call
 */
export async function estimateGas(
  contractFunction: () => Promise<any>
): Promise<bigint> {
  try {
    return await contractFunction();
  } catch (error) {
    console.error("Gas estimation failed:", error);
    throw error;
  }
}

/**
 * Waits for transaction confirmation with timeout
 */
export async function waitForTransaction(
  tx: ethers.ContractTransactionResponse,
  confirmations: number = 1,
  timeout: number = 120000 // 2 minutes
): Promise<ethers.ContractTransactionReceipt | null> {
  const receipt = await Promise.race([
    tx.wait(confirmations),
    new Promise<null>((_, reject) =>
      setTimeout(() => reject(new Error("Transaction timeout")), timeout)
    ),
  ]);

  return receipt;
}

/**
 * Validates Ethereum address
 */
export function isValidAddress(address: string): boolean {
  return ethers.isAddress(address);
}

/**
 * Shortens Ethereum address for display
 */
export function shortenAddress(address: string, chars: number = 4): string {
  if (!isValidAddress(address)) {
    return address;
  }

  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}

/**
 * Converts timestamp to Date
 */
export function timestampToDate(timestamp: bigint): Date {
  return new Date(Number(timestamp) * 1000);
}

/**
 * Formats date for display
 */
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/**
 * Checks if wallet is connected
 */
export function isWalletConnected(provider: ethers.BrowserProvider | null): boolean {
  return provider !== null;
}

/**
 * Gets current network chain ID
 */
export async function getChainId(provider: ethers.BrowserProvider): Promise<number> {
  const network = await provider.getNetwork();
  return Number(network.chainId);
}

/**
 * Error message parser for user-friendly display
 */
export function parseContractError(error: any): string {
  if (error.reason) {
    return error.reason;
  }

  if (error.message) {
    // Extract revert reason from error message
    const match = error.message.match(/revert\s+(.+?)["']?\s*$/i);
    if (match?.[1]) {
      return match[1];
    }
    return error.message;
  }

  return "Transaction failed. Please try again.";
}
