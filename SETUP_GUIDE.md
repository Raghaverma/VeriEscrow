# Campaign Creation Interface - Setup Guide

## Files Created

### Application Pages
```
D:\Projects\VeriEscrow\app\create\page.tsx
```
Main campaign creation page with full state management and Web3 integration.

### Campaign Components
```
D:\Projects\VeriEscrow\components\campaign\ConversationalInput.tsx
D:\Projects\VeriEscrow\components\campaign\ContractPreview.tsx
D:\Projects\VeriEscrow\components\campaign\MilestoneEditor.tsx
D:\Projects\VeriEscrow\components\campaign\RiskAnalyzer.tsx
D:\Projects\VeriEscrow\components\campaign\WalletConnection.tsx
```

### UI Components
```
D:\Projects\VeriEscrow\components\ui\button.tsx
D:\Projects\VeriEscrow\components\ui\input.tsx
D:\Projects\VeriEscrow\components\ui\badge.tsx
D:\Projects\VeriEscrow\components\ui\card.tsx
```

### Providers
```
D:\Projects\VeriEscrow\components\providers\Web3Provider.tsx
```

### Library Functions
```
D:\Projects\VeriEscrow\lib\parseIntent.ts         (Natural language parsing)
D:\Projects\VeriEscrow\lib\riskAnalysis.ts        (Risk detection logic)
D:\Projects\VeriEscrow\lib\wagmi.ts               (Wagmi configuration)
D:\Projects\VeriEscrow\lib\contracts\escrowEngine.ts  (Contract ABI and helpers)
```

### TypeScript Types
```
D:\Projects\VeriEscrow\types\campaign.ts
```

### Configuration Files Updated
```
D:\Projects\VeriEscrow\app\layout.tsx             (Added Web3Provider and fonts)
D:\Projects\VeriEscrow\tailwind.config.ts         (Added font family config)
D:\Projects\VeriEscrow\.env.example               (Contract address template)
```

### Documentation
```
D:\Projects\VeriEscrow\CAMPAIGN_CREATION_FEATURE.md
D:\Projects\VeriEscrow\SETUP_GUIDE.md
```

## Quick Start

### 1. Environment Setup
Create a `.env.local` file with your contract address:
```bash
NEXT_PUBLIC_ESCROW_ENGINE_ADDRESS=0xYourContractAddressHere
```

### 2. Start Development Server
```bash
npm run dev
```

### 3. Access the Interface
Open your browser to:
```
http://localhost:3000/create
```

### 4. Deploy Your Contract (if not already deployed)
```bash
npm run node          # Terminal 1: Start local Hardhat node
npm run deploy        # Terminal 2: Deploy contract
```

Copy the deployed contract address to `.env.local`.

## Usage Flow

### Step 1: Connect Wallet
Click "CONNECT WALLET" in the top-right corner. MetaMask or any injected wallet will be detected.

### Step 2: Describe Your Campaign
In the left panel, type a natural language description:
```
I need 5 ETH to build a decentralized file storage CLI with
encrypted chunks and peer-to-peer sync.
```

### Step 3: Parse Intent
Click "PARSE INTENT" to analyze your description. The system will:
- Extract the ETH amount
- Detect milestones
- Analyze risk
- Suggest optimal milestone structure

### Step 4: Review Contract Preview
The right panel shows live JSON preview of your campaign structure:
```json
{
  "totalGoal": "5 ETH",
  "disputeWindow": "259200s (3d)",
  "milestones": [...]
}
```

### Step 5: Edit Milestones
Use the Milestone Editor to:
- Adjust descriptions
- Modify amounts
- Add/remove milestones
- Ensure amounts sum to total

### Step 6: Review Risk Analysis
If your campaign is classified as HIGH RISK:
- Read the warnings
- Check the acknowledgment box
- Consider the suggested milestone split

### Step 7: Deploy to Escrow
Click "DEPLOY TO ESCROW" button. This will:
1. Prepare contract parameters
2. Open wallet for transaction approval
3. Submit transaction to blockchain
4. Wait for confirmation
5. Display transaction hash on success

## Design System Reference

### Colors
```typescript
Background:  slate-950  // rgb(2, 6, 23)
Foreground:  slate-50   // rgb(248, 250, 252)
Borders:     slate-800  // rgb(30, 41, 59)
Success:     emerald-500 // rgb(34, 197, 94)
Warning:     amber-400  // rgb(251, 191, 36)
Error:       rose-600   // rgb(220, 38, 38)
```

### Typography
- **Headers**: Inter font, tight tracking, uppercase labels
- **Data/Code**: JetBrains Mono, monospace for amounts and hashes
- **Body**: Inter font

### Component Styling
- Minimal borders (1px solid)
- No gradients or glow effects
- No heavy rounded corners
- Industrial, operational aesthetic

## Risk Classification

### HIGH RISK (Rose-600)
- Single milestone campaigns
- Fewer than 2 milestones
- Warning: "Single-milestone campaigns show 60% lower completion trust"
- Requires acknowledgment checkbox

### MEDIUM RISK (Amber-400)
- Any milestone > 70% of total funds
- Unbalanced distribution

### LOW RISK (Emerald-500)
- 3+ milestones
- Balanced distribution

## Parsing Examples

### Example 1: Simple Single Goal
**Input:**
```
I need 5 ETH to build a decentralized file storage CLI.
```

**Parsed:**
- Total Goal: 5 ETH
- Detected: 1 milestone
- Risk: HIGH
- Suggested Split:
  - MVP / Initial Development (1 ETH)
  - Stable Release / Completion (4 ETH)

### Example 2: Multiple Phases
**Input:**
```
Seeking 10 ETH for three-phase development:
1. MVP prototype (2 ETH)
2. Beta testing (3 ETH)
3. Production launch (5 ETH)
```

**Parsed:**
- Total Goal: 10 ETH
- Detected: 3 milestones
- Risk: LOW
- Milestones distributed as specified

### Example 3: Keywords Detection
**Input:**
```
Need 3 ETH for MVP development, then 7 ETH for stable release.
```

**Parsed:**
- Total Goal: 10 ETH (3 + 7)
- Detected: 2 milestones (MVP, release)
- Risk: MEDIUM

## Transaction States

### Idle
- Wallet connected
- Ready to deploy
- All validations passed

### Deploying
- Transaction submitted
- Waiting for wallet approval
- Shows yellow badge: "Deploying"

### Confirming
- Transaction approved in wallet
- Waiting for block confirmation
- Shows yellow badge: "Confirming"

### Confirmed
- Campaign successfully deployed
- Transaction hash displayed
- Shows green badge: "Deployed"
- Auto-resets form after 3 seconds

### Failed
- Transaction rejected or failed
- Error message displayed
- Shows red badge: "Failed"

## Validation Rules

### Deployment Enabled When
✅ Wallet is connected
✅ At least 1 milestone defined
✅ Milestone amounts sum to total goal (±0.0001 ETH tolerance)
✅ Total goal > 0
✅ If HIGH risk, user has checked acknowledgment

### Deployment Disabled When
❌ Wallet not connected
❌ No milestones defined
❌ Amounts don't sum correctly
❌ HIGH risk without acknowledgment

## Troubleshooting

### Issue: "Module not found" errors
**Solution:** Make sure all dependencies are installed:
```bash
npm install wagmi viem lucide-react zod @tanstack/react-query
```

### Issue: Wallet not connecting
**Solutions:**
- Install MetaMask or another Web3 wallet
- Make sure you're on the correct network (Hardhat Local / Sepolia / Mainnet)
- Check browser console for errors

### Issue: Transaction failing
**Solutions:**
- Check you have enough ETH in your wallet
- Verify contract address in `.env.local` is correct
- Ensure you're on the correct network where contract is deployed
- Check milestone amounts sum correctly

### Issue: Risk analysis not showing
**Solution:** Make sure you clicked "PARSE INTENT" after entering your description

### Issue: Build errors
**Solution:** The TypeScript errors from Hardhat test files don't affect Next.js build. Run:
```bash
npm run dev
```
The Next.js app will compile successfully.

## Network Configuration

### Local Development (Hardhat)
```typescript
Network: Hardhat Local
RPC: http://127.0.0.1:8545
Chain ID: 31337
```

### Sepolia Testnet
```typescript
Network: Sepolia
RPC: https://rpc.sepolia.org
Chain ID: 11155111
```

### Ethereum Mainnet
```typescript
Network: Ethereum Mainnet
RPC: https://eth.llamarpc.com
Chain ID: 1
```

## Security Checklist

Before deploying to production:

- [ ] Set proper contract address in environment variable
- [ ] Test on testnet (Sepolia) first
- [ ] Verify all input validation is working
- [ ] Test with different wallet types (MetaMask, WalletConnect)
- [ ] Ensure error handling covers all edge cases
- [ ] Review gas estimation for large deployments
- [ ] Test with various milestone configurations
- [ ] Verify risk analysis logic is accurate
- [ ] Check transaction confirmation works correctly
- [ ] Test disconnecting/reconnecting wallet

## Next Steps

1. **Test Locally**
   - Start Hardhat node
   - Deploy contract
   - Create test campaign

2. **Deploy to Testnet**
   - Update Wagmi config for Sepolia
   - Deploy contract to Sepolia
   - Test full flow with testnet ETH

3. **Production Deployment**
   - Build optimized production bundle
   - Deploy to hosting (Vercel, Netlify, etc.)
   - Set production environment variables
   - Deploy contract to mainnet
   - Monitor transactions and errors

## Support

For detailed feature documentation, see:
- `CAMPAIGN_CREATION_FEATURE.md` - Complete feature specification
- `README.md` - Main project README

For contract documentation:
- `contracts/EscrowEngine.sol` - Smart contract source
- `typechain-types/` - Generated TypeScript types
