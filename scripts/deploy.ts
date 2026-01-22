import { ethers } from "hardhat";

async function main() {
  console.log("Deploying EscrowEngine contract...");

  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH");

  const EscrowEngine = await ethers.getContractFactory("EscrowEngine");
  const escrowEngine = await EscrowEngine.deploy();

  await escrowEngine.waitForDeployment();

  const address = await escrowEngine.getAddress();
  console.log("EscrowEngine deployed to:", address);

  // Verify deployment
  console.log("\nVerifying deployment...");
  const owner = await escrowEngine.owner();
  console.log("Contract owner:", owner);

  const campaignCount = await escrowEngine.getCampaignCount();
  console.log("Initial campaign count:", campaignCount.toString());

  console.log("\n✅ Deployment successful!");
  console.log("\nNext steps:");
  console.log("1. Update your frontend with the contract address");
  console.log("2. Run tests: npx hardhat test");
  console.log("3. Verify on Etherscan (if deploying to mainnet/testnet)");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Deployment failed:");
    console.error(error);
    process.exit(1);
  });
