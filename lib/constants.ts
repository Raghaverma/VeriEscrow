/**
 * Application constants and configuration
 */

// Default dispute window (3 days in seconds)
export const DEFAULT_DISPUTE_WINDOW = 259200n;

// Minimum dispute window (1 hour in seconds)
export const MIN_DISPUTE_WINDOW = 3600n;

// Maximum dispute window (30 days in seconds)
export const MAX_DISPUTE_WINDOW = 2592000n;

// Network configurations
export const NETWORKS = {
  HARDHAT: {
    chainId: 31337,
    name: "Hardhat",
    rpcUrl: "http://127.0.0.1:8545",
    blockExplorer: null,
  },
  LOCALHOST: {
    chainId: 31337,
    name: "Localhost",
    rpcUrl: "http://127.0.0.1:8545",
    blockExplorer: null,
  },
  SEPOLIA: {
    chainId: 11155111,
    name: "Sepolia",
    rpcUrl: "https://sepolia.infura.io/v3/",
    blockExplorer: "https://sepolia.etherscan.io",
  },
  MAINNET: {
    chainId: 1,
    name: "Ethereum Mainnet",
    rpcUrl: "https://mainnet.infura.io/v3/",
    blockExplorer: "https://etherscan.io",
  },
} as const;

// Contract configuration
export const CONTRACT_CONFIG = {
  // Gas limits for common operations
  GAS_LIMITS: {
    CREATE_CAMPAIGN: 500000n,
    CONTRIBUTE: 100000n,
    SUBMIT_PROOF: 150000n,
    RAISE_DISPUTE: 100000n,
    WITHDRAW_FUNDS: 100000n,
    REFUND_MILESTONE: 150000n,
    CLAIM_REFUND: 100000n,
    RESOLVE_DISPUTE: 150000n,
  },

  // Transaction confirmation requirements
  CONFIRMATIONS: {
    DEVELOPMENT: 1,
    TESTNET: 2,
    MAINNET: 3,
  },

  // Transaction timeout (milliseconds)
  TX_TIMEOUT: 120000, // 2 minutes
} as const;

// UI Configuration
export const UI_CONFIG = {
  // Pagination
  CAMPAIGNS_PER_PAGE: 12,
  MILESTONES_PER_PAGE: 10,

  // Refresh intervals (milliseconds)
  REFRESH_INTERVAL: 15000, // 15 seconds
  DISPUTE_TIMER_INTERVAL: 1000, // 1 second

  // File upload limits
  MAX_PROOF_URL_LENGTH: 500,
  MAX_DESCRIPTION_LENGTH: 1000,

  // Formatting
  ETH_DECIMALS: 4,
  PERCENTAGE_DECIMALS: 2,
} as const;

// Validation rules
export const VALIDATION = {
  MIN_CAMPAIGN_GOAL: 0.01, // ETH
  MAX_CAMPAIGN_GOAL: 10000, // ETH
  MIN_MILESTONE_AMOUNT: 0.001, // ETH
  MAX_MILESTONES: 50,
  MIN_MILESTONES: 1,
  MIN_CONTRIBUTION: 0.001, // ETH
} as const;

// Error messages
export const ERROR_MESSAGES = {
  WALLET_NOT_CONNECTED: "Please connect your wallet to continue",
  INSUFFICIENT_FUNDS: "Insufficient funds for this transaction",
  TRANSACTION_FAILED: "Transaction failed. Please try again.",
  NETWORK_MISMATCH: "Please switch to the correct network",
  INVALID_ADDRESS: "Invalid Ethereum address",
  INVALID_AMOUNT: "Invalid amount specified",
  CONTRACT_NOT_DEPLOYED: "Contract not deployed on this network",
  USER_REJECTED: "Transaction rejected by user",
} as const;

// Success messages
export const SUCCESS_MESSAGES = {
  CAMPAIGN_CREATED: "Campaign created successfully!",
  CONTRIBUTION_MADE: "Contribution successful!",
  PROOF_SUBMITTED: "Proof submitted. Dispute window is now active.",
  DISPUTE_RAISED: "Dispute raised successfully.",
  FUNDS_WITHDRAWN: "Funds withdrawn successfully!",
  REFUND_CLAIMED: "Refund claimed successfully!",
  DISPUTE_RESOLVED: "Dispute resolved by admin.",
} as const;

// IPFS Configuration (for future use)
export const IPFS_CONFIG = {
  GATEWAY: "https://ipfs.io/ipfs/",
  PINATA_GATEWAY: "https://gateway.pinata.cloud/ipfs/",
  TIMEOUT: 30000, // 30 seconds
} as const;

// Proof evidence types
export const PROOF_TYPES = {
  GITHUB_PR: {
    label: "GitHub Pull Request",
    pattern: /^https:\/\/github\.com\/[\w-]+\/[\w-]+\/pull\/\d+$/,
    example: "https://github.com/username/repo/pull/123",
  },
  ARWEAVE: {
    label: "Arweave Transaction",
    pattern: /^https:\/\/arweave\.net\/[\w-]+$/,
    example: "https://arweave.net/TX_ID",
  },
  IPFS: {
    label: "IPFS CID",
    pattern: /^(ipfs:\/\/|https:\/\/ipfs\.io\/ipfs\/)[\w]+$/,
    example: "ipfs://QmXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  },
  URL: {
    label: "General URL",
    pattern: /^https?:\/\/.+/,
    example: "https://example.com/proof",
  },
} as const;

// Local storage keys
export const STORAGE_KEYS = {
  CONNECTED_WALLET: "veriescrow_wallet",
  RECENT_CAMPAIGNS: "veriescrow_recent_campaigns",
  USER_PREFERENCES: "veriescrow_preferences",
} as const;

// Feature flags
export const FEATURES = {
  ENABLE_IPFS_UPLOAD: false, // Enable when IPFS integration is ready
  ENABLE_NOTIFICATIONS: false, // Enable when notification system is ready
  ENABLE_ANALYTICS: false, // Enable when analytics is ready
  SHOW_GAS_ESTIMATES: true,
} as const;
