# Security Architecture

This document outlines the security measures, threat model, and best practices implemented in the VeriEscrow protocol.

## Security Principles

### 1. Defense in Depth

Multiple layers of protection:
- Smart contract level: Access control, state validation
- Network level: ReentrancyGuard, pull payments
- Application level: Input validation, error handling

### 2. Fail-Safe Defaults

- All milestones start in LOCKED state
- Funds remain in escrow until explicit conditions met
- Disputes halt all fund movement for safety

### 3. Principle of Least Privilege

- Creator: Can only submit proof and request withdrawals
- Backers: Can only contribute and raise disputes
- Admin: Limited to dispute resolution (temporary Alpha solution)

## Threat Model

### Protected Against

#### 1. Reentrancy Attacks

**Mitigation**:
```solidity
function withdrawUnlockedFunds(...) external nonReentrant {
    // Effects
    milestone.status = MilestoneStatus.COMPLETED;

    // Interactions (after state changes)
    (bool success, ) = payable(msg.sender).call{value: amount}("");
    require(success, "Transfer failed");
}
```

- OpenZeppelin's `ReentrancyGuard` on all fund transfer functions
- Check-Effects-Interactions pattern strictly enforced
- State updates before external calls

#### 2. Integer Overflow/Underflow

**Mitigation**:
- Solidity 0.8.20+ has built-in overflow protection
- All arithmetic operations are safe by default
- No unchecked blocks used in critical paths

#### 3. Access Control Violations

**Mitigation**:
```solidity
modifier onlyCreator(uint256 campaignId) {
    require(campaigns[campaignId].creator == msg.sender, "Only campaign creator");
    _;
}
```

- Custom modifiers for role-based access
- OpenZeppelin's `Ownable` for admin functions
- Explicit checks before state changes

#### 4. Front-Running

**Mitigation**:
- Pull payment pattern eliminates race conditions
- No price oracles or time-sensitive pricing
- Dispute window provides time buffer
- Contributors cannot withdraw; only claim refunds

#### 5. Denial of Service

**Mitigation**:
```solidity
// No loops over unbounded arrays
// Each withdrawal/refund is individual transaction
function claimRefund(...) external {
    // Single contributor processes their own refund
    uint256 refundAmount = calculateProportionalRefund(...);
    (bool success, ) = payable(msg.sender).call{value: refundAmount}("");
}
```

- Pull payments avoid gas limit issues
- No iteration over contributor lists
- Proportional refund calculations are O(1)

#### 6. Timestamp Manipulation

**Mitigation**:
```solidity
// Dispute windows are multi-day (3+ days)
// Miner manipulation of ~15 seconds is negligible
require(block.timestamp >= milestone.unlockTime, "Funds still locked");
```

- Dispute windows measured in days (259200 seconds)
- 15-second miner manipulation is negligible
- No critical logic depends on exact timestamps

### Known Risks (Alpha Version)

#### 1. Centralized Dispute Resolution

**Risk**: Admin key compromise allows arbitrary dispute resolution

**Current State**:
```solidity
function resolveDispute(...) external onlyOwner {
    // Admin can approve or force refund
}
```

**Mitigation Roadmap**:
- [ ] Multi-sig wallet for admin role
- [ ] Decentralized arbitration (Kleros integration)
- [ ] Token-weighted voting by backers
- [ ] Time-locked admin actions

**Immediate Safeguards**:
- Use hardware wallet for admin key
- Implement 2/3 multi-sig before mainnet
- Add timelock for sensitive admin actions

#### 2. IPFS Link Manipulation

**Risk**: Description hashes point to mutable IPFS content

**Mitigation**:
- Store IPFS CID hash on-chain (immutable)
- Frontend validates CID matches hash
- Use Arweave for permanent storage
- Pin critical content to multiple gateways

#### 3. No Campaign Deadlines

**Risk**: Campaigns can run indefinitely, locking funds

**Mitigation Roadmap**:
- [ ] Add deadline parameter to campaigns
- [ ] Automatic refund after deadline
- [ ] Grace period for proof submission

#### 4. No Emergency Pause

**Risk**: Cannot halt contract in case of critical vulnerability

**Mitigation Roadmap**:
```solidity
// Future: Add Pausable from OpenZeppelin
import "@openzeppelin/contracts/security/Pausable.sol";

contract EscrowEngine is Ownable, ReentrancyGuard, Pausable {
    function contribute(...) external whenNotPaused {
        // ...
    }
}
```

## Audit Checklist

### Smart Contract

- [x] ReentrancyGuard on all fund transfers
- [x] Access control modifiers
- [x] Check-Effects-Interactions pattern
- [x] Input validation on all external functions
- [x] Event emission for state changes
- [x] No use of `tx.origin`
- [x] No use of `block.blockhash` for randomness
- [x] Solidity 0.8.20+ (overflow protection)
- [ ] Emergency pause mechanism (planned)
- [ ] Upgrade pattern (not implemented)

### Testing

- [x] Unit tests for all functions
- [x] Edge case coverage
- [x] Access control tests
- [x] State transition tests
- [x] Reentrancy tests
- [ ] Formal verification (future)
- [ ] Professional security audit (before mainnet)

### Deployment

- [ ] Multi-sig admin wallet
- [ ] Testnet deployment and testing
- [ ] Bug bounty program
- [ ] Monitoring and alerting
- [ ] Incident response plan

## Best Practices

### For Creators

1. **Milestone Planning**:
   - Define clear, verifiable deliverables
   - Use IPFS for requirement documentation
   - Keep milestones small and frequent

2. **Proof Submission**:
   - Use permanent storage (Arweave, IPFS)
   - Link to verifiable evidence (GitHub PRs)
   - Include comprehensive documentation

3. **Dispute Management**:
   - Respond quickly to backer concerns
   - Provide evidence proactively
   - Consider voluntary refunds if disputed

### For Backers

1. **Due Diligence**:
   - Review milestone requirements (IPFS CIDs)
   - Check creator reputation
   - Start with small contributions

2. **Proof Review**:
   - Review submitted evidence within dispute window
   - Raise disputes only if proof is insufficient
   - Coordinate with other backers

3. **Refund Claims**:
   - Track refunded milestones
   - Claim refunds promptly
   - Verify refund amount calculation

### For Developers

1. **Contract Interaction**:
   ```typescript
   // Always validate before sending transaction
   const validation = validateCampaignParams(params);
   if (!validation.valid) {
     throw new Error(validation.error);
   }

   // Use try-catch for all contract calls
   try {
     const tx = await escrowEngine.createCampaign(...);
     await waitForTransaction(tx, confirmations);
   } catch (error) {
     const userError = parseContractError(error);
     // Handle error appropriately
   }
   ```

2. **Gas Management**:
   ```typescript
   // Estimate gas before transactions
   const gasEstimate = await escrowEngine.createCampaign.estimateGas(...);
   const gasLimit = gasEstimate * 120n / 100n; // 20% buffer

   const tx = await escrowEngine.createCampaign(..., { gasLimit });
   ```

3. **Error Handling**:
   ```typescript
   // Parse and display user-friendly errors
   function handleContractError(error: any) {
     const message = parseContractError(error);

     if (message.includes("Only campaign creator")) {
       return "You must be the campaign creator to perform this action";
     }

     return message;
   }
   ```

## Vulnerability Reporting

### Responsible Disclosure

If you discover a security vulnerability:

1. **DO NOT** create a public GitHub issue
2. Email: security@veriescrow.example (replace with actual email)
3. Include:
   - Description of vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (optional)

### Response Timeline

- Initial response: 24 hours
- Vulnerability assessment: 72 hours
- Patch development: Depends on severity
- Public disclosure: After patch deployment + 30 days

### Bug Bounty

*To be announced after mainnet deployment*

Severity levels:
- Critical: Up to $50,000
- High: Up to $25,000
- Medium: Up to $10,000
- Low: Up to $1,000

## Security Resources

### OpenZeppelin Contracts

- [ReentrancyGuard](https://docs.openzeppelin.com/contracts/4.x/api/security#ReentrancyGuard)
- [Ownable](https://docs.openzeppelin.com/contracts/4.x/api/access#Ownable)
- [Security Best Practices](https://docs.openzeppelin.com/contracts/4.x/security)

### External Audits

- [ ] CertiK
- [ ] Trail of Bits
- [ ] Consensys Diligence

### Community Resources

- [Smart Contract Security Verification Standard](https://github.com/securing/SCSVS)
- [Ethereum Smart Contract Security Best Practices](https://consensys.github.io/smart-contract-best-practices/)
- [SWC Registry](https://swcregistry.io/)

## Mainnet Deployment Checklist

Before deploying to mainnet:

- [ ] Professional security audit completed
- [ ] All critical and high severity issues resolved
- [ ] Multi-sig admin wallet configured (2/3 or 3/5)
- [ ] Timelock contract for admin actions
- [ ] Emergency pause mechanism implemented
- [ ] Testnet deployment running for 30+ days
- [ ] Bug bounty program launched
- [ ] Incident response team assembled
- [ ] Insurance coverage obtained
- [ ] Legal review completed
- [ ] Monitoring and alerting configured
- [ ] User education materials published

## Contact

Security concerns: security@veriescrow.example (replace with actual contact)

---

**Last Updated**: 2026-01-22
**Version**: Alpha 0.1.0
