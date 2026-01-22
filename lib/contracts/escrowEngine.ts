import { parseEther, keccak256, toUtf8Bytes } from 'ethers';

export const ESCROW_ENGINE_ADDRESS = process.env.NEXT_PUBLIC_ESCROW_ENGINE_ADDRESS || '0x0000000000000000000000000000000000000000';

export const ESCROW_ENGINE_ABI = [
  'function createCampaign(bytes32[] descriptionHashes, uint256[] amounts, uint256 disputeWindow) payable returns (uint256)',
  'function getCampaign(uint256 campaignId) view returns (address creator, uint256 totalGoal, uint256 totalRaised, uint256 disputeWindow, bool isCancelled, uint256 milestoneCount)',
  'function getCampaignCount() view returns (uint256)',
  'event CampaignCreated(uint256 indexed campaignId, address indexed creator, uint256 totalGoal)',
] as const;

export interface CreateCampaignParams {
  descriptionHashes: string[];
  amounts: bigint[];
  disputeWindow: bigint;
}

export function prepareCreateCampaignParams(
  milestoneDescriptions: string[],
  milestoneAmounts: string[], // ETH amounts as strings
  disputeWindowSeconds: number
): CreateCampaignParams {
  if (milestoneDescriptions.length !== milestoneAmounts.length) {
    throw new Error('Milestone descriptions and amounts must have the same length');
  }

  if (milestoneDescriptions.length === 0) {
    throw new Error('At least one milestone is required');
  }

  const descriptionHashes = milestoneDescriptions.map(desc =>
    keccak256(toUtf8Bytes(desc))
  );

  const amounts = milestoneAmounts.map(amount => {
    try {
      return parseEther(amount);
    } catch (error) {
      throw new Error(`Invalid amount: ${amount}`);
    }
  });

  return {
    descriptionHashes,
    amounts,
    disputeWindow: BigInt(disputeWindowSeconds),
  };
}

export function calculateTotalValue(amounts: bigint[]): bigint {
  return amounts.reduce((sum, amount) => sum + amount, 0n);
}
