# VeriEscrow - Architecture Documentation

## System Architecture

### High-Level Overview

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend Layer                          │
│  ┌────────────────────────────────────────────────────┐    │
│  │  Next.js 14 App Router + React + TypeScript        │    │
│  │  - Landing Page (app/page.tsx)                     │    │
│  │  - Campaign Browser                                 │    │
│  │  - Campaign Creation UI                            │    │
│  │  - Milestone Management                            │    │
│  └────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
                           │
                           │ ethers.js
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                   Integration Layer                          │
│  ┌────────────────────────────────────────────────────┐    │
│  │  lib/contractHelpers.ts                            │    │
│  │  - Type-safe wrappers                              │    │
│  │  - Validation logic                                │    │
│  │  - Error handling                                  │    │
│  │  - Gas estimation                                  │    │
│  └────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
                           │
                           │ Contract Calls
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                  Smart Contract Layer                        │
│  ┌────────────────────────────────────────────────────┐    │
│  │  EscrowEngine.sol (Solidity 0.8.20)                │    │
│  │  - Campaign Management                             │    │
│  │  - Milestone State Machine                         │    │
│  │  - Contribution Tracking                           │    │
│  │  - Dispute Resolution                              │    │
│  │  - Pull Payment Distribution                       │    │
│  └────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
                           │
                           │ State & Events
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                    Ethereum Blockchain                       │
│  - Immutable transaction history                            │
│  - Decentralized state storage                              │
│  - Event logs for indexing                                  │
└─────────────────────────────────────────────────────────────┘
```

## Smart Contract Architecture

### State Management

```
┌──────────────────────────────────────────────────┐
│             EscrowEngine.sol                     │
├──────────────────────────────────────────────────┤
│  State Variables:                                │
│  ┌─────────────────────────────────────────┐   │
│  │ _campaignCounter (uint256)               │   │
│  │ campaigns (mapping)                      │   │
│  │ campaignMilestones (mapping)             │   │
│  │ contributions (mapping)                  │   │
│  │ hasActiveDispute (mapping)               │   │
│  └─────────────────────────────────────────┘   │
│                                                  │
│  External Functions:                             │
│  ┌─────────────────────────────────────────┐   │
│  │ createCampaign()                         │   │
│  │ contribute()                             │   │
│  │ submitProof()                            │   │
│  │ raiseDispute()                           │   │
│  │ withdrawUnlockedFunds()                  │   │
│  │ refundMilestone()                        │   │
│  │ claimRefund()                            │   │
│  │ resolveDispute()                         │   │
│  └─────────────────────────────────────────┘   │
│                                                  │
│  Security:                                       │
│  ┌─────────────────────────────────────────┐   │
│  │ ReentrancyGuard                          │   │
│  │ Ownable                                  │   │
│  │ Access Control Modifiers                │   │
│  │ Check-Effects-Interactions               │   │
│  └─────────────────────────────────────────┘   │
└──────────────────────────────────────────────────┘
```

### Milestone State Machine

```
              createCampaign()
                     │
                     ▼
          ┌──────────────────┐
          │     LOCKED        │ (All milestones except first)
          └──────────────────┘
                     │
                     │ (First milestone auto-activated)
                     │ (Next activates after previous completes)
                     ▼
          ┌──────────────────┐
          │     ACTIVE        │ ◄─── Creator can work on milestone
          └──────────────────┘
                     │
                     │ submitProof()
                     ▼
          ┌──────────────────┐
          │  PENDING_REVIEW   │ ◄─── Dispute window open
          └──────────────────┘
                     │
            ┌────────┴────────┐
            │                 │
   raiseDispute()    No dispute after window
            │                 │
            ▼                 ▼
     ┌──────────┐      ┌──────────┐
     │ DISPUTED │      │COMPLETED │ ◄─── Funds withdrawn
     └──────────┘      └──────────┘
            │
            │ resolveDispute(false)
            │ OR refundMilestone()
            ▼
     ┌──────────┐
     │ REFUNDED │ ◄─── Proportional refunds available
     └──────────┘
```

### Data Flow Diagram

#### Campaign Creation Flow

```
    User                    Frontend              Contract
     │                         │                     │
     │  Fill campaign form     │                     │
     ├────────────────────────►│                     │
     │                         │                     │
     │                         │  Validate params    │
     │                         │  (contractHelpers)  │
     │                         │                     │
     │                         │  createCampaign()   │
     │                         ├────────────────────►│
     │                         │                     │
     │                         │                     │  Validate:
     │                         │                     │  - Sum amounts = msg.value
     │                         │                     │  - At least 1 milestone
     │                         │                     │  - Dispute window > 0
     │                         │                     │
     │                         │                     │  Store campaign
     │                         │                     │  Set first milestone ACTIVE
     │                         │                     │  Emit CampaignCreated
     │                         │                     │
     │                         │  Transaction receipt│
     │                         │◄────────────────────┤
     │                         │                     │
     │  Campaign ID + status   │                     │
     │◄────────────────────────┤                     │
     │                         │                     │
```

#### Milestone Completion Flow

```
  Creator              Frontend             Contract              Backer
     │                    │                     │                   │
     │  Submit proof      │                     │                   │
     ├───────────────────►│                     │                   │
     │                    │  submitProof()      │                   │
     │                    ├────────────────────►│                   │
     │                    │                     │                   │
     │                    │                     │  Set PENDING_REVIEW
     │                    │                     │  Set unlockTime
     │                    │                     │  Store proof link
     │                    │                     │  Emit ProofSubmitted
     │                    │                     │                   │
     │                    │                     │  Dispute Window   │
     │                    │                     │  (3 days)         │
     │                    │                     │                   │
     │                    │                     │   Review proof    │
     │                    │                     │◄──────────────────┤
     │                    │                     │                   │
     │                    │                     │   raiseDispute()  │
     │                    │                     │   (if issues)     │
     │                    │                     │◄──────────────────┤
     │                    │                     │   OR              │
     │                    │                     │   (wait window)   │
     │                    │                     │                   │
     │                    │  withdrawUnlockedFunds()                │
     │                    ├────────────────────►│                   │
     │                    │                     │                   │
     │                    │                     │  Check:           │
     │                    │                     │  - time >= unlock │
     │                    │                     │  - no disputes    │
     │                    │                     │  - PENDING_REVIEW │
     │                    │                     │                   │
     │                    │                     │  Set COMPLETED    │
     │                    │                     │  Activate next    │
     │                    │                     │  Transfer funds   │
     │                    │                     │                   │
     │  Receive funds     │                     │                   │
     │◄───────────────────┴─────────────────────┤                   │
     │                                          │                   │
```

## Security Architecture

### Access Control Matrix

```
┌─────────────────────┬─────────┬─────────┬──────────┬───────┐
│ Function            │ Anyone  │ Creator │ Backer   │ Admin │
├─────────────────────┼─────────┼─────────┼──────────┼───────┤
│ createCampaign      │    ✓    │    ✓    │    ✓     │   ✓   │
│ contribute          │    ✓    │    ✓    │    ✓     │   ✓   │
│ submitProof         │         │    ✓    │          │       │
│ raiseDispute        │         │         │    ✓     │       │
│ withdrawUnlocked    │         │    ✓    │          │       │
│ refundMilestone     │         │    ✓    │          │       │
│ claimRefund         │         │         │    ✓     │   ✓   │
│ resolveDispute      │         │         │          │   ✓   │
│ getCampaign         │    ✓    │    ✓    │    ✓     │   ✓   │
│ getMilestone        │    ✓    │    ✓    │    ✓     │   ✓   │
└─────────────────────┴─────────┴─────────┴──────────┴───────┘
```

### Security Layers

```
┌────────────────────────────────────────────────────────┐
│                  Application Layer                      │
│  - Input validation (contractHelpers.ts)                │
│  - Type safety (TypeScript strict mode)                 │
│  - Error handling (parseContractError)                  │
└────────────────────────────────────────────────────────┘
                         │
                         ▼
┌────────────────────────────────────────────────────────┐
│                  Contract Layer                         │
│  ┌──────────────────────────────────────────────┐     │
│  │ Access Control                                │     │
│  │ - onlyCreator modifier                        │     │
│  │ - onlyOwner (OpenZeppelin)                   │     │
│  │ - campaignExists modifier                     │     │
│  │ - validMilestone modifier                     │     │
│  │ - noActiveDispute modifier                    │     │
│  └──────────────────────────────────────────────┘     │
│                                                         │
│  ┌──────────────────────────────────────────────┐     │
│  │ State Validation                              │     │
│  │ - require() statements                        │     │
│  │ - State machine enforcement                   │     │
│  │ - Amount validation                           │     │
│  │ - Time window checks                          │     │
│  └──────────────────────────────────────────────┘     │
│                                                         │
│  ┌──────────────────────────────────────────────┐     │
│  │ Reentrancy Protection                         │     │
│  │ - ReentrancyGuard (OpenZeppelin)             │     │
│  │ - Check-Effects-Interactions pattern          │     │
│  │ - Pull payment pattern                        │     │
│  └──────────────────────────────────────────────┘     │
└────────────────────────────────────────────────────────┘
                         │
                         ▼
┌────────────────────────────────────────────────────────┐
│                  Blockchain Layer                       │
│  - Immutable transaction history                        │
│  - Consensus-based validation                           │
│  - Cryptographic security                               │
└────────────────────────────────────────────────────────┘
```

## Component Architecture

### Frontend Component Hierarchy (Planned)

```
App (layout.tsx)
│
├─ Navigation
│  ├─ Logo
│  └─ NavLinks (Home, Campaigns, Create)
│
├─ Page (/)
│  ├─ Hero Section
│  ├─ Features Grid
│  └─ How It Works
│
├─ CampaignsPage (/campaigns)
│  ├─ CampaignFilters
│  ├─ CampaignGrid
│  │  └─ CampaignCard (multiple)
│  └─ Pagination
│
├─ CampaignDetailPage (/campaigns/[id])
│  ├─ CampaignHeader
│  ├─ MilestoneList
│  │  └─ MilestoneCard (multiple)
│  │     ├─ StatusBadge
│  │     ├─ ProofEvidence
│  │     └─ ActionButtons
│  ├─ ContributionForm
│  └─ DisputeForm
│
├─ CreateCampaignPage (/create)
│  ├─ CampaignForm
│  ├─ MilestoneBuilder
│  │  └─ MilestoneInput (multiple)
│  └─ PreviewSection
│
└─ WalletConnect (global)
   ├─ ConnectButton
   ├─ AccountInfo
   └─ NetworkSelector
```

### Integration Layer Components

```
lib/contractHelpers.ts
├─ Formatting Functions
│  ├─ formatEther()
│  ├─ parseEther()
│  ├─ formatDuration()
│  └─ formatDate()
│
├─ Validation Functions
│  ├─ validateCampaignParams()
│  ├─ isValidAddress()
│  ├─ canDisputeMilestone()
│  └─ canWithdrawMilestone()
│
├─ Calculation Functions
│  ├─ calculateRefund()
│  ├─ getDisputeTimeRemaining()
│  └─ estimateGas()
│
└─ Utility Functions
   ├─ hashDescription()
   ├─ waitForTransaction()
   ├─ parseContractError()
   └─ shortenAddress()
```

## Deployment Architecture

### Development Environment

```
┌─────────────────────────────────────────┐
│        Developer Machine                 │
│  ┌───────────────────────────────────┐  │
│  │  Hardhat Development Network      │  │
│  │  Port: 8545                       │  │
│  │  Chain ID: 31337                  │  │
│  │  20 Pre-funded Accounts           │  │
│  └───────────────────────────────────┘  │
│                  │                       │
│                  ▼                       │
│  ┌───────────────────────────────────┐  │
│  │  EscrowEngine.sol                 │  │
│  │  Address: 0x5FbDB...              │  │
│  └───────────────────────────────────┘  │
│                  │                       │
│                  ▼                       │
│  ┌───────────────────────────────────┐  │
│  │  Next.js Dev Server               │  │
│  │  Port: 3000                       │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

### Production Environment (Planned)

```
┌──────────────────────────────────────────────┐
│           Ethereum Mainnet                    │
│  ┌────────────────────────────────────────┐  │
│  │  EscrowEngine.sol                      │  │
│  │  - Multi-sig admin wallet              │  │
│  │  - Verified source code                │  │
│  │  - Audited by professionals            │  │
│  └────────────────────────────────────────┘  │
└──────────────────────────────────────────────┘
                    │
                    ▼
┌──────────────────────────────────────────────┐
│          Frontend (Vercel/Netlify)            │
│  ┌────────────────────────────────────────┐  │
│  │  Next.js Static Export                 │  │
│  │  - CDN distribution                    │  │
│  │  - Edge caching                        │  │
│  └────────────────────────────────────────┘  │
└──────────────────────────────────────────────┘
                    │
                    ▼
┌──────────────────────────────────────────────┐
│         Indexing (The Graph)                  │
│  - Campaign events                            │
│  - Contribution tracking                      │
│  - Milestone updates                          │
│  - Fast queries                               │
└──────────────────────────────────────────────┘
```

## Event-Driven Architecture

### Event Flow

```
Smart Contract Events
        │
        ├─ CampaignCreated
        │     └─► Index to database
        │     └─► Update campaign list
        │     └─► Notify creator
        │
        ├─ ContributionMade
        │     └─► Update campaign total
        │     └─► Update contributor list
        │     └─► Notify campaign creator
        │
        ├─ ProofSubmitted
        │     └─► Start dispute timer
        │     └─► Notify backers
        │     └─► Update milestone status
        │
        ├─ DisputeRaised
        │     └─► Freeze campaign
        │     └─► Notify creator
        │     └─► Notify admin
        │
        ├─ FundsWithdrawn
        │     └─► Update milestone status
        │     └─► Activate next milestone
        │     └─► Notify backers
        │
        ├─ MilestoneRefunded
        │     └─► Enable refund claims
        │     └─► Notify contributors
        │
        └─ DisputeResolved
              └─► Update milestone status
              └─► Notify all parties
              └─► Resume operations
```

## Testing Architecture

### Test Pyramid

```
                    ┌───────────────┐
                    │   End-to-End  │  (Planned)
                    │   - Full user │
                    │     flows     │
                    └───────────────┘
                   ┌─────────────────┐
                   │   Integration    │  (Planned)
                   │   - Frontend +   │
                   │     Contract     │
                   └─────────────────┘
               ┌───────────────────────┐
               │   Contract Unit Tests  │  ✅ Implemented
               │   - 32 test cases      │
               │   - All state machines │
               │   - Edge cases         │
               │   - Access control     │
               └───────────────────────┘
```

### Test Coverage

```
EscrowEngine.sol
├─ Campaign Creation (5 tests)
│  ├─ Valid creation
│  ├─ Validation failures
│  └─ State initialization
│
├─ Contributions (4 tests)
│  ├─ Valid contributions
│  ├─ Multiple contributions
│  └─ Edge cases
│
├─ Proof Submission (4 tests)
│  ├─ Valid submission
│  ├─ Authorization
│  └─ State transitions
│
├─ Dispute Mechanism (4 tests)
│  ├─ Valid disputes
│  ├─ Time windows
│  └─ Authorization
│
├─ Fund Withdrawal (6 tests)
│  ├─ Valid withdrawals
│  ├─ Reentrancy protection
│  ├─ Time locks
│  └─ State progression
│
├─ Refund Mechanism (4 tests)
│  ├─ Proportional calculations
│  ├─ Claim tracking
│  └─ Authorization
│
├─ Dispute Resolution (3 tests)
│  ├─ Admin approval
│  ├─ Force refund
│  └─ Authorization
│
└─ View Functions (2 tests)
   ├─ Campaign queries
   └─ Milestone queries
```

## Scalability Considerations

### Gas Optimization

```
High Gas Operations:
├─ createCampaign()
│  └─ O(n) where n = number of milestones
│     Mitigation: Limit max milestones to 50
│
├─ getCampaignMilestones()
│  └─ O(n) read operation
│     Mitigation: Use pagination in frontend
│
└─ All other operations are O(1)
```

### Storage Optimization

```
Campaign Struct:
├─ address creator      (20 bytes)
├─ uint256 totalGoal    (32 bytes)
├─ uint256 totalRaised  (32 bytes)
├─ uint256 disputeWindow (32 bytes)
├─ bool isCancelled     (1 byte)
└─ uint256 milestoneCount (32 bytes)
Total: 149 bytes per campaign

Milestone Struct:
├─ bytes32 descriptionHash (32 bytes)
├─ uint256 amount          (32 bytes)
├─ uint256 unlockTime      (32 bytes)
├─ MilestoneStatus status  (1 byte)
└─ string proofEvidence    (variable)
Total: ~97 bytes + proof length
```

## Future Enhancements

### Layer 2 Integration

```
┌─────────────────────────────────────┐
│     Ethereum L1 (Security)           │
│     - Final settlement               │
└─────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────┐
│     Optimism/Arbitrum (Speed)        │
│     - Fast transactions              │
│     - Low fees                       │
│     - L1 security inheritance        │
└─────────────────────────────────────┘
```

### Decentralized Dispute Resolution

```
        Dispute Raised
              │
              ▼
     ┌─────────────────┐
     │  Kleros Court    │
     │  - Juror selection│
     │  - Evidence period│
     │  - Voting period  │
     │  - Appeal rounds  │
     └─────────────────┘
              │
              ▼
    Resolution Enforced
```

---

**Document Version**: 1.0.0
**Last Updated**: 2026-01-22
**Maintained By**: VeriEscrow Core Team
