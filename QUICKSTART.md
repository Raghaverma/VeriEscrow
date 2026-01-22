# VeriEscrow - Quick Start Guide

Get the TrustGraph protocol running locally in under 5 minutes.

## Prerequisites

- Node.js 18+ installed
- MetaMask or another Web3 wallet
- Basic understanding of Ethereum and smart contracts

## Installation

```bash
# Navigate to project directory
cd D:\Projects\VeriEscrow

# Install dependencies
npm install
```

## Step 1: Compile Contracts

```bash
npx hardhat compile
```

Expected output:
```
Compiled 1 Solidity file successfully
```

## Step 2: Run Tests

```bash
npx hardhat test
```

You should see all tests passing with gas usage reports.

## Step 3: Start Local Blockchain

Open a new terminal and run:

```bash
npx hardhat node
```

This starts a local Ethereum node at `http://127.0.0.1:8545` with 20 pre-funded test accounts.

**Important**: Keep this terminal running throughout development.

## Step 4: Deploy Contract

In a separate terminal:

```bash
npx hardhat run scripts/deploy.ts --network localhost
```

Expected output:
```
Deploying EscrowEngine contract...
Deploying with account: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
Account balance: 10000.0 ETH
EscrowEngine deployed to: 0x5FbDB2315678afecb367f032d93F642f64180aa3
```

**Copy the deployed contract address** - you'll need it for frontend integration.

## Step 5: Configure Frontend

Create `.env.local` file:

```bash
cp .env.example .env.local
```

Update with your deployed contract address:

```env
NEXT_PUBLIC_CHAIN_ID=31337
NEXT_PUBLIC_RPC_URL=http://127.0.0.1:8545
NEXT_PUBLIC_ESCROW_ENGINE_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
```

## Step 6: Start Frontend

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Step 7: Configure MetaMask

1. Open MetaMask
2. Click network dropdown → "Add Network" → "Add a network manually"
3. Enter:
   - Network Name: `Hardhat Local`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `31337`
   - Currency Symbol: `ETH`
4. Click "Save"

## Step 8: Import Test Account

Import one of the Hardhat accounts to MetaMask:

1. Copy private key from Hardhat node output (Account #0)
2. MetaMask → Account menu → "Import Account"
3. Paste private key
4. You should see 10,000 ETH balance

**Warning**: NEVER use these private keys on mainnet!

## Testing the Full Flow

### Create a Campaign

```typescript
// In browser console or via frontend
const descHashes = [ethers.id("Build MVP"), ethers.id("Launch Beta")];
const amounts = [ethers.parseEther("2"), ethers.parseEther("3")];
const disputeWindow = 259200; // 3 days

const tx = await escrowEngine.createCampaign(
  descHashes,
  amounts,
  disputeWindow,
  { value: ethers.parseEther("5") }
);

await tx.wait();
console.log("Campaign created with ID: 0");
```

### Contribute to Campaign

```typescript
const tx = await escrowEngine.contribute(0, {
  value: ethers.parseEther("1")
});
await tx.wait();
console.log("Contributed 1 ETH to campaign 0");
```

### Submit Milestone Proof

```typescript
const tx = await escrowEngine.submitProof(
  0,
  0,
  "https://github.com/user/repo/pull/123"
);
await tx.wait();
console.log("Proof submitted for milestone 0");
```

### Fast-Forward Time (Testing Only)

```bash
# Advance blockchain time by 3 days
npx hardhat run --network localhost scripts/advanceTime.ts
```

Create `scripts/advanceTime.ts`:

```typescript
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";

async function main() {
  const THREE_DAYS = 259200;
  await time.increase(THREE_DAYS);
  console.log("Time advanced by 3 days");
}

main();
```

### Withdraw Funds

```typescript
const tx = await escrowEngine.withdrawUnlockedFunds(0, 0);
await tx.wait();
console.log("Funds withdrawn for milestone 0");
```

## Troubleshooting

### "Nonce too high" Error

Reset MetaMask account:
1. Settings → Advanced → Clear activity tab data
2. Refresh page

### "Invalid chain ID" Error

Ensure:
1. Hardhat node is running
2. MetaMask is connected to Hardhat Local network
3. Chain ID is 31337

### Contract Not Found

1. Verify contract is deployed: `npx hardhat run scripts/deploy.ts --network localhost`
2. Check contract address in `.env.local`
3. Ensure typechain types are generated: `npx hardhat compile`

### Transaction Fails

Check:
1. Sufficient ETH balance
2. Contract state allows operation (e.g., milestone is ACTIVE)
3. You're the campaign creator (for creator-only functions)

## Advanced Testing

### Run with Gas Reporting

```bash
REPORT_GAS=true npx hardhat test
```

### Run Specific Test Suite

```bash
npx hardhat test --grep "Campaign Creation"
```

### Run with Coverage

```bash
npm install --save-dev solidity-coverage
npx hardhat coverage
```

### Deploy to Testnet (Sepolia)

1. Get Sepolia ETH from [faucet](https://sepoliafaucet.com/)
2. Update `hardhat.config.ts`:

```typescript
networks: {
  sepolia: {
    url: `https://sepolia.infura.io/v3/${process.env.INFURA_API_KEY}`,
    accounts: [process.env.PRIVATE_KEY],
  },
}
```

3. Deploy:

```bash
npx hardhat run scripts/deploy.ts --network sepolia
```

## Next Steps

- Read [README.md](./README.md) for architecture details
- Review [EscrowEngine.sol](./contracts/EscrowEngine.sol) for contract logic
- Check [EscrowEngine.test.ts](./contracts/test/EscrowEngine.test.ts) for usage examples
- Explore [lib/contractHelpers.ts](./lib/contractHelpers.ts) for integration utilities

## Support

- Smart Contract Issues: Review test cases in `contracts/test/`
- Frontend Issues: Check browser console for errors
- Network Issues: Ensure Hardhat node is running

## Production Checklist

Before deploying to mainnet:

- [ ] Professional security audit completed
- [ ] All tests passing with 100% coverage
- [ ] Gas optimization performed
- [ ] Multi-sig admin wallet configured
- [ ] Emergency pause mechanism added
- [ ] Frontend audited for Web3 security
- [ ] Bug bounty program launched
- [ ] Legal review completed
- [ ] Insurance coverage secured
- [ ] Monitoring and alerting configured

**Remember**: This is Alpha software. Start with small amounts on testnet.
