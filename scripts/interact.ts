import { ethers } from "hardhat";
import type { EscrowEngine } from "../typechain-types";

/**
 * Interactive script for testing deployed contract
 * Usage: npx hardhat run scripts/interact.ts --network localhost
 */

async function main() {
  // Get signers
  const [deployer, creator, backer1, backer2] = await ethers.getSigners();

  console.log("=".repeat(60));
  console.log("VeriEscrow Contract Interaction Script");
  console.log("=".repeat(60));

  // Replace with your deployed contract address
  const contractAddress = process.env.CONTRACT_ADDRESS || "";

  if (!contractAddress) {
    console.error("\n❌ Error: CONTRACT_ADDRESS not set");
    console.log("Usage: CONTRACT_ADDRESS=0x... npx hardhat run scripts/interact.ts");
    process.exit(1);
  }

  console.log("\n📋 Configuration:");
  console.log(`Contract Address: ${contractAddress}`);
  console.log(`Deployer: ${deployer.address}`);
  console.log(`Creator: ${creator.address}`);
  console.log(`Backer 1: ${backer1.address}`);
  console.log(`Backer 2: ${backer2.address}`);

  // Connect to deployed contract
  const EscrowEngine = await ethers.getContractFactory("EscrowEngine");
  const escrowEngine = EscrowEngine.attach(contractAddress) as EscrowEngine;

  console.log("\n✅ Connected to EscrowEngine contract");

  // Check initial state
  const campaignCount = await escrowEngine.getCampaignCount();
  console.log(`\nTotal campaigns: ${campaignCount}`);

  // Create a test campaign
  console.log("\n" + "=".repeat(60));
  console.log("Creating Test Campaign");
  console.log("=".repeat(60));

  const descHashes = [
    ethers.id("Milestone 1: Build MVP"),
    ethers.id("Milestone 2: Launch Beta"),
    ethers.id("Milestone 3: Public Release"),
  ];

  const amounts = [
    ethers.parseEther("2"),
    ethers.parseEther("3"),
    ethers.parseEther("5"),
  ];

  const totalGoal = amounts.reduce((sum, amount) => sum + amount, 0n);
  const disputeWindow = 259200; // 3 days

  console.log(`\nCampaign Details:`);
  console.log(`- Total Goal: ${ethers.formatEther(totalGoal)} ETH`);
  console.log(`- Milestones: ${amounts.length}`);
  console.log(`- Dispute Window: ${disputeWindow / 86400} days`);

  const createTx = await escrowEngine.connect(creator).createCampaign(
    descHashes,
    amounts,
    disputeWindow,
    { value: totalGoal }
  );

  console.log(`\nTransaction hash: ${createTx.hash}`);
  console.log("Waiting for confirmation...");

  const createReceipt = await createTx.wait();
  console.log(`✅ Campaign created in block ${createReceipt?.blockNumber}`);

  const campaignId = campaignCount; // New campaign ID

  // Fetch campaign details
  console.log("\n" + "=".repeat(60));
  console.log("Campaign Details");
  console.log("=".repeat(60));

  const campaign = await escrowEngine.getCampaign(campaignId);
  console.log(`\nCampaign #${campaignId}:`);
  console.log(`- Creator: ${campaign[0]}`);
  console.log(`- Total Goal: ${ethers.formatEther(campaign[1])} ETH`);
  console.log(`- Total Raised: ${ethers.formatEther(campaign[2])} ETH`);
  console.log(`- Dispute Window: ${campaign[3]} seconds`);
  console.log(`- Cancelled: ${campaign[4]}`);
  console.log(`- Milestone Count: ${campaign[5]}`);

  // Display milestones
  console.log("\n" + "=".repeat(60));
  console.log("Milestones");
  console.log("=".repeat(60));

  const milestones = await escrowEngine.getCampaignMilestones(campaignId);

  const statusNames = [
    "LOCKED",
    "ACTIVE",
    "PENDING_REVIEW",
    "DISPUTED",
    "COMPLETED",
    "REFUNDED",
  ];

  for (let i = 0; i < milestones.length; i++) {
    const milestone = milestones[i];
    console.log(`\nMilestone #${i}:`);
    console.log(`- Amount: ${ethers.formatEther(milestone.amount)} ETH`);
    console.log(`- Status: ${statusNames[Number(milestone.status)]}`);
    console.log(`- Description Hash: ${milestone.descriptionHash.slice(0, 10)}...`);
  }

  // Add contributions
  console.log("\n" + "=".repeat(60));
  console.log("Adding Contributions");
  console.log("=".repeat(60));

  const contribution1 = ethers.parseEther("2");
  const contribution2 = ethers.parseEther("3");

  console.log(`\nBacker 1 contributing ${ethers.formatEther(contribution1)} ETH...`);
  const contributeTx1 = await escrowEngine.connect(backer1).contribute(campaignId, {
    value: contribution1,
  });
  await contributeTx1.wait();
  console.log("✅ Contribution 1 confirmed");

  console.log(`\nBacker 2 contributing ${ethers.formatEther(contribution2)} ETH...`);
  const contributeTx2 = await escrowEngine.connect(backer2).contribute(campaignId, {
    value: contribution2,
  });
  await contributeTx2.wait();
  console.log("✅ Contribution 2 confirmed");

  // Check updated campaign
  const updatedCampaign = await escrowEngine.getCampaign(campaignId);
  console.log(`\nTotal raised: ${ethers.formatEther(updatedCampaign[2])} ETH`);

  // Submit proof for first milestone
  console.log("\n" + "=".repeat(60));
  console.log("Submitting Proof");
  console.log("=".repeat(60));

  const proofLink = "https://github.com/trustgraph/veriescrow/pull/1";
  console.log(`\nSubmitting proof for milestone 0: ${proofLink}`);

  const proofTx = await escrowEngine.connect(creator).submitProof(
    campaignId,
    0,
    proofLink
  );
  await proofTx.wait();
  console.log("✅ Proof submitted");

  // Check milestone status
  const updatedMilestone = await escrowEngine.getMilestone(campaignId, 0);
  console.log(`\nMilestone 0 status: ${statusNames[Number(updatedMilestone.status)]}`);
  console.log(`Unlock time: ${updatedMilestone.unlockTime}`);
  console.log(`Proof evidence: ${updatedMilestone.proofEvidence}`);

  // Summary
  console.log("\n" + "=".repeat(60));
  console.log("Summary");
  console.log("=".repeat(60));

  console.log(`\n✅ Test campaign created successfully!`);
  console.log(`\nCampaign ID: ${campaignId}`);
  console.log(`Contract: ${contractAddress}`);
  console.log(`\nNext steps:`);
  console.log(`1. Advance time: npx hardhat run scripts/advanceTime.ts`);
  console.log(`2. Withdraw funds: escrowEngine.withdrawUnlockedFunds(${campaignId}, 0)`);
  console.log(`3. Or raise dispute: escrowEngine.raiseDispute(${campaignId}, 0)`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Error:");
    console.error(error);
    process.exit(1);
  });
