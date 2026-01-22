# VeriEscrow - TrustGraph Protocol

A decentralized milestone-based crowdfunding protocol built on Ethereum with transparent dispute resolution.

## Features

- **Milestone-Based Funding**: Funds are released incrementally as creators complete verifiable milestones
- **Secure Escrow**: Smart contracts hold funds with built-in safety mechanisms
- **Dispute Resolution**: 3-day dispute window for backers to challenge milestone completion
- **Pull Payment Pattern**: Non-custodial fund withdrawal for enhanced security
- **IPFS Integration**: Store milestone requirements and proof evidence on decentralized storage

## Project Structure

```
VeriEscrow/
├── contracts/
│   ├── EscrowEngine.sol          # Main escrow smart contract
│   └── test/
│       └── EscrowEngine.test.ts  # Comprehensive test suite
├── app/
│   ├── layout.tsx                # Next.js root layout
│   ├── page.tsx                  # Landing page
│   └── globals.css               # Tailwind styles
├── scripts/
│   └── deploy.ts                 # Deployment script
├── hardhat.config.ts             # Hardhat configuration
└── package.json                  # Dependencies
```

## Smart Contract Architecture

### Enums

- `MilestoneStatus`: LOCKED → ACTIVE → PENDING_REVIEW → (COMPLETED | DISPUTED → REFUNDED)

### Core Functions

1. **createCampaign**: Initialize campaign with milestones and escrow funds
2. **contribute**: Add funds to campaign escrow
3. **submitProof**: Submit milestone completion evidence (starts dispute timer)
4. **raiseDispute**: Challenge milestone completion during review window
5. **withdrawUnlockedFunds**: Claim milestone payment after dispute window
6. **refundMilestone**: Voluntary refund for disputed milestones
7. **resolveDispute**: Admin resolution for Alpha version

### Security Features

- OpenZeppelin's `ReentrancyGuard` on all fund transfers
- OpenZeppelin's `Ownable` for admin functions
- Check-Effects-Interactions pattern throughout
- Pull payment model (no auto-push to recipients)
- Strict state machine enforcement

## Installation

```bash
# Install dependencies
npm install

# Compile contracts
npx hardhat compile

# Run tests
npx hardhat test

# Start local Hardhat node
npx hardhat node

# Deploy to local network
npx hardhat run scripts/deploy.ts --network localhost

# Start Next.js development server
npm run dev
```

## Usage

### Creating a Campaign

```solidity
bytes32[] memory descHashes = [keccak256("Milestone 1"), keccak256("Milestone 2")];
uint256[] memory amounts = [1 ether, 2 ether];
uint256 disputeWindow = 259200; // 3 days

escrowEngine.createCampaign{value: 3 ether}(descHashes, amounts, disputeWindow);
```

### Contributing to Campaign

```solidity
escrowEngine.contribute{value: 1 ether}(campaignId);
```

### Submitting Milestone Proof

```solidity
string memory proofLink = "https://github.com/user/repo/pull/123";
escrowEngine.submitProof(campaignId, milestoneId, proofLink);
```

### Raising a Dispute

```solidity
// Must be called within dispute window by contributors
escrowEngine.raiseDispute(campaignId, milestoneId);
```

### Withdrawing Funds

```solidity
// After dispute window expires with no disputes
escrowEngine.withdrawUnlockedFunds(campaignId, milestoneId);
```

## Testing

The test suite covers:

- Campaign creation validation
- Contribution tracking
- Proof submission flow
- Dispute mechanism
- Fund withdrawal with reentrancy protection
- Proportional refund calculations
- Admin dispute resolution
- Edge cases and access control

Run tests:

```bash
npx hardhat test
```

For gas reporting:

```bash
REPORT_GAS=true npx hardhat test
```

## Design Decisions

### Why Pull Payments?

Pull payments eliminate reentrancy risks and give recipients explicit control over fund claims. This pattern is recommended by OpenZeppelin for secure fund distribution.

### Why 3-Day Dispute Window?

Balances creator velocity with backer protection. Short enough to maintain momentum, long enough for meaningful review.

### Why Proportional Refunds?

Ensures fair distribution based on contribution percentage. Avoids gas-intensive iteration over unbounded contributor lists.

### Alpha Limitations

- **Centralized Dispute Resolution**: Admin-controlled in v1. Future versions will implement decentralized arbitration (Kleros integration, token-weighted voting)
- **No Campaign Deadlines**: Campaigns can run indefinitely. Add deadline logic in production
- **Single Dispute Per Milestone**: First dispute freezes milestone. Could support multiple disputes with threshold logic

## Security Considerations

### Audited Patterns

- OpenZeppelin contracts (battle-tested)
- ReentrancyGuard on all external calls
- Ownable for admin functions

### Known Risks

- Admin key compromise (single point of failure for dispute resolution)
- Gas griefing via many small contributions (mitigated by pull payments)
- IPFS link manipulation (off-chain proof validation needed)

### Recommended Practices

1. Use hardware wallets for admin keys
2. Implement multi-sig for owner role
3. Add circuit breaker for emergency pause
4. Conduct professional security audit before mainnet
5. Start with low-value campaigns for initial testing

## Roadmap

- [ ] Decentralized dispute resolution (Kleros/Aragon Court)
- [ ] Campaign deadline enforcement
- [ ] Milestone requirement templates
- [ ] Multi-token support (ERC20)
- [ ] Reputation system for creators
- [ ] Quadratic funding mechanisms
- [ ] Cross-chain deployment (Layer 2s)

## License

MIT

## Contributing

PRs welcome. Please include tests for new functionality.

## Disclaimer

This is Alpha software. Use at your own risk. Not audited for production use.
