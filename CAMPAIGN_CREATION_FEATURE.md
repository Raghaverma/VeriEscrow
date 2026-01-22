# Campaign Creation Interface - Feature A Documentation

## Overview
Industrial, analytical campaign creation interface following Bloomberg Terminal design principles. This is NOT a traditional form - it's a negotiation interface between natural language intent and structured contract parameters.

## Design System
### Colors
- **Background**: `slate-950` (rgb(2 6 23))
- **Foreground**: `slate-50` (rgb(248 250 252))
- **Borders**: `slate-800` (rgb(30 41 59))
- **Verified/Success**: `emerald-500` (rgb(34 197 94))
- **Warning**: `amber-400` (rgb(251 191 36))
- **Risk/Error**: `rose-600` (rgb(220 38 38))

### Typography
- **Headers**: Inter (tight tracking, uppercase for labels)
- **Data/Code**: JetBrains Mono (monospace for amounts, hashes, addresses)
- **Icons**: Lucide React with strokeWidth={1.5}

### UI Principles
- NO gradients, glow effects, neon colors, or glassmorphism
- Minimal borders (1px solid)
- No heavy rounded corners
- No shadows except functional depth
- Industrial, operational aesthetic

## Architecture

### File Structure
```
app/
  create/
    page.tsx                    # Main creation page with state management
components/
  campaign/
    ConversationalInput.tsx     # Natural language input panel
    ContractPreview.tsx         # Live JSON preview panel
    RiskAnalyzer.tsx            # Risk classification display
    MilestoneEditor.tsx         # Manual milestone editing
    WalletConnection.tsx        # Web3 wallet connection
  providers/
    Web3Provider.tsx            # Wagmi + React Query provider
  ui/
    button.tsx                  # Base button component
    input.tsx                   # Input and textarea components
    badge.tsx                   # Badge and risk badge components
    card.tsx                    # Card layout components
lib/
  parseIntent.ts                # Natural language parsing
  riskAnalysis.ts               # Risk detection logic
  wagmi.ts                      # Wagmi configuration
  contracts/
    escrowEngine.ts             # Contract ABI and helpers
types/
  campaign.ts                   # TypeScript interfaces
```

### Data Flow
1. **User Input** → Natural language description
2. **Parse Intent** → Extract ETH amount, detect milestones
3. **Risk Analysis** → Classify risk level, generate warnings
4. **Live Preview** → Display structured JSON contract
5. **Manual Edit** → Adjust milestones via editor
6. **Deploy** → Call createCampaign on EscrowEngine contract

## Components

### ConversationalInput
Left panel for natural language input.
- Textarea for campaign description
- Parse button (or auto-parse with debounce)
- System response display (warnings, suggestions)
- Character counter

### ContractPreview
Right panel showing live contract structure.
- JSON preview with syntax highlighting
- Displays: totalGoal, disputeWindow, milestones array
- Uses JetBrains Mono for code-style display

### RiskAnalyzer
Risk classification badge and warnings.
- HIGH RISK (rose-600): Single milestone or < 2 milestones
- MEDIUM RISK (amber-400): Unbalanced distribution
- LOW RISK (emerald-500): 3+ balanced milestones
- Displays specific warnings and statistics

### MilestoneEditor
Manual milestone editing interface.
- Add/remove milestones
- Edit description and amount per milestone
- Real-time sum validation
- Shows allocated vs. total goal

### WalletConnection
Web3 wallet connection component.
- Connect wallet button
- Display connected address (shortened)
- Disconnect button

## State Management

### CampaignDraft Interface
```typescript
{
  description: string;
  totalGoal: string;           // ETH as string for precision
  disputeWindow: number;        // seconds, default 259200 (3 days)
  milestones: Milestone[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  warnings: string[];
}
```

### Milestone Interface
```typescript
{
  description: string;
  amount: string;              // ETH as string for precision
}
```

## Risk Classification Logic

### HIGH RISK
- Single milestone campaigns
- Fewer than 2 milestones
- Warning: "Single-milestone campaigns show 60% lower completion trust"
- System proposes milestone split (20% MVP, 80% Completion)

### MEDIUM RISK
- Any milestone > 70% of total funds
- Warning: "Large concentration of funds in single milestone detected"

### LOW RISK
- 3+ milestones with balanced distribution

## Parsing Logic

### ETH Amount Extraction
- Regex: `/(\d+(?:\.\d+)?)\s*ETH/i`
- Validates positive numbers
- Returns '0' if invalid

### Milestone Detection
- Keyword detection: milestone, phase, stage, mvp, release, etc.
- Numbered lists: `1. description`
- Bullet points: `- description`
- Default to 1 milestone if none detected

### Milestone Suggestions
- Single milestone → Suggest 2-milestone split (20/80)
- Multiple detected → Distribute evenly

## Contract Integration

### Required Environment Variable
```bash
NEXT_PUBLIC_ESCROW_ENGINE_ADDRESS=0x...
```

### createCampaign Parameters
```solidity
function createCampaign(
  bytes32[] descriptionHashes,
  uint256[] amounts,
  uint256 disputeWindow
) payable returns (uint256)
```

### Preparation Steps
1. Hash milestone descriptions using keccak256
2. Convert ETH amounts to wei using parseEther
3. Calculate total value for transaction
4. Call contract with value

## Validation Rules

### Deployment Enabled When:
- ✅ Wallet connected
- ✅ At least 1 milestone
- ✅ Milestone amounts sum to total goal (±0.0001 ETH tolerance)
- ✅ Total goal > 0
- ✅ If HIGH risk, user has acknowledged

### Deployment Disabled When:
- ❌ Wallet not connected
- ❌ No milestones defined
- ❌ Amounts don't sum correctly
- ❌ HIGH risk without acknowledgment

## User Flow Example

### Input
```
I need 5 ETH to build a decentralized file storage CLI
with encrypted chunks and peer-to-peer sync.
```

### System Analysis
```
Detected: 1 milestone
Total Goal: 5 ETH
Risk Classification: HIGH

Warnings:
- Single-milestone campaigns show 60% lower completion trust.
- Consider splitting into multiple verifiable stages.

Proposed Split:
  1. MVP / Initial Development (1.0000 ETH)
  2. Stable Release / Completion (4.0000 ETH)
```

### Contract Preview
```json
{
  "totalGoal": "5 ETH",
  "disputeWindow": "259200s (3d)",
  "milestones": [
    {
      "id": 0,
      "description": "MVP / Initial Development",
      "amount": "1.0000 ETH"
    },
    {
      "id": 1,
      "description": "Stable Release / Completion",
      "amount": "4.0000 ETH"
    }
  ]
}
```

### User Actions
1. Review parsed milestones
2. Edit descriptions/amounts if needed
3. Acknowledge HIGH risk warning (checkbox)
4. Click "DEPLOY TO ESCROW"
5. Approve transaction in wallet
6. Wait for confirmation

## Transaction States

### States
- **Idle**: Ready to deploy
- **Deploying**: Transaction submitted, waiting for wallet
- **Confirming**: Transaction confirmed, waiting for block
- **Confirmed**: Campaign deployed successfully
- **Failed**: Transaction rejected or failed

### UI Feedback
- Badge displays current state
- Error messages shown below deploy button
- Transaction hash displayed on success

## Dependencies

### Required Packages
```json
{
  "wagmi": "^2.x",
  "viem": "^2.x",
  "lucide-react": "^0.x",
  "zod": "^3.x",
  "@tanstack/react-query": "^5.x"
}
```

### Fonts
- Inter (Google Fonts)
- JetBrains Mono (Google Fonts)

## Setup Instructions

1. **Install dependencies**
   ```bash
   npm install wagmi viem lucide-react zod @tanstack/react-query
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your deployed contract address
   ```

3. **Run development server**
   ```bash
   npm run dev
   ```

4. **Deploy contract** (if not already deployed)
   ```bash
   npm run deploy
   # Copy contract address to .env.local
   ```

5. **Access feature**
   Navigate to `http://localhost:3000/create`

## Testing Checklist

- [ ] Natural language parsing extracts ETH amounts correctly
- [ ] Risk classification triggers for single milestone
- [ ] Proposed splits sum to total goal
- [ ] Manual milestone editing updates contract preview
- [ ] Sum validation prevents deployment when incorrect
- [ ] Wallet connection flow works
- [ ] HIGH risk acknowledgment checkbox required
- [ ] Transaction submission works on local Hardhat network
- [ ] Transaction confirmation displays hash
- [ ] Error messages display for failed transactions

## Future Enhancements

1. **AI-Powered Parsing**: Integrate GPT API for better milestone detection
2. **Template Library**: Pre-built milestone templates for common project types
3. **Historical Analysis**: Show completion rates for similar campaign structures
4. **Gas Estimation**: Display estimated gas costs before deployment
5. **Draft Persistence**: Save drafts to localStorage or IPFS
6. **Multi-Language Support**: Parse descriptions in multiple languages

## Security Considerations

1. **Input Sanitization**: All user inputs are sanitized before parsing
2. **Amount Validation**: Strict validation of ETH amounts (no negative, no overflow)
3. **Sum Verification**: Client-side validation that milestones sum correctly
4. **Contract Validation**: Verify contract address before deployment
5. **Transaction Safety**: Use Wagmi hooks for secure transaction handling
6. **Error Boundaries**: Graceful error handling for all operations

## Accessibility

- Semantic HTML structure
- Keyboard navigation support
- ARIA labels for interactive elements
- High contrast color scheme (WCAG AAA compliant)
- Screen reader compatible
- Focus indicators on all interactive elements
