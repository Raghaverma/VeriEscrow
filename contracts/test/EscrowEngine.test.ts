import { expect } from "chai";
import { ethers } from "hardhat";
import { EscrowEngine } from "../../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";
import { time } from "@nomicfoundation/hardhat-network-helpers";

describe("EscrowEngine", function () {
  let escrowEngine: EscrowEngine;
  let owner: SignerWithAddress;
  let creator: SignerWithAddress;
  let backer1: SignerWithAddress;
  let backer2: SignerWithAddress;

  const THREE_DAYS = 259200; // 3 days in seconds
  const ONE_ETH = ethers.parseEther("1");
  const TWO_ETH = ethers.parseEther("2");
  const THREE_ETH = ethers.parseEther("3");

  beforeEach(async function () {
    [owner, creator, backer1, backer2] = await ethers.getSigners();

    const EscrowEngineFactory = await ethers.getContractFactory("EscrowEngine");
    escrowEngine = await EscrowEngineFactory.deploy();
    await escrowEngine.waitForDeployment();
  });

  describe("Campaign Creation", function () {
    it("Should create a campaign with correct parameters", async function () {
      const descHashes = [
        ethers.id("milestone1"),
        ethers.id("milestone2"),
      ];
      const amounts = [ONE_ETH, TWO_ETH];

      const tx = await escrowEngine.connect(creator).createCampaign(
        descHashes,
        amounts,
        THREE_DAYS,
        { value: THREE_ETH }
      );

      await expect(tx)
        .to.emit(escrowEngine, "CampaignCreated")
        .withArgs(0, creator.address, THREE_ETH);

      const campaign = await escrowEngine.getCampaign(0);
      expect(campaign.creator).to.equal(creator.address);
      expect(campaign.totalGoal).to.equal(THREE_ETH);
      expect(campaign.totalRaised).to.equal(THREE_ETH);
      expect(campaign.disputeWindow).to.equal(THREE_DAYS);
    });

    it("Should set first milestone as ACTIVE and rest as LOCKED", async function () {
      const descHashes = [
        ethers.id("milestone1"),
        ethers.id("milestone2"),
      ];
      const amounts = [ONE_ETH, TWO_ETH];

      await escrowEngine.connect(creator).createCampaign(
        descHashes,
        amounts,
        THREE_DAYS,
        { value: THREE_ETH }
      );

      const milestone0 = await escrowEngine.getMilestone(0, 0);
      const milestone1 = await escrowEngine.getMilestone(0, 1);

      expect(milestone0.status).to.equal(1); // ACTIVE
      expect(milestone1.status).to.equal(0); // LOCKED
    });

    it("Should revert if milestone amounts don't match funding", async function () {
      const descHashes = [ethers.id("milestone1")];
      const amounts = [ONE_ETH];

      await expect(
        escrowEngine.connect(creator).createCampaign(
          descHashes,
          amounts,
          THREE_DAYS,
          { value: TWO_ETH }
        )
      ).to.be.revertedWith("Total milestones must equal funding");
    });

    it("Should revert if no milestones provided", async function () {
      await expect(
        escrowEngine.connect(creator).createCampaign(
          [],
          [],
          THREE_DAYS,
          { value: ONE_ETH }
        )
      ).to.be.revertedWith("At least one milestone required");
    });

    it("Should revert if arrays length mismatch", async function () {
      const descHashes = [ethers.id("milestone1"), ethers.id("milestone2")];
      const amounts = [ONE_ETH];

      await expect(
        escrowEngine.connect(creator).createCampaign(
          descHashes,
          amounts,
          THREE_DAYS,
          { value: ONE_ETH }
        )
      ).to.be.revertedWith("Arrays length mismatch");
    });
  });

  describe("Contributions", function () {
    beforeEach(async function () {
      const descHashes = [ethers.id("milestone1")];
      const amounts = [ONE_ETH];

      await escrowEngine.connect(creator).createCampaign(
        descHashes,
        amounts,
        THREE_DAYS,
        { value: ONE_ETH }
      );
    });

    it("Should allow contributions to existing campaign", async function () {
      const tx = await escrowEngine.connect(backer1).contribute(0, {
        value: ONE_ETH,
      });

      await expect(tx)
        .to.emit(escrowEngine, "ContributionMade")
        .withArgs(0, backer1.address, ONE_ETH);

      const contribution = await escrowEngine.getContribution(0, backer1.address);
      expect(contribution).to.equal(ONE_ETH);

      const campaign = await escrowEngine.getCampaign(0);
      expect(campaign.totalRaised).to.equal(TWO_ETH);
    });

    it("Should track multiple contributions from same backer", async function () {
      await escrowEngine.connect(backer1).contribute(0, { value: ONE_ETH });
      await escrowEngine.connect(backer1).contribute(0, { value: ONE_ETH });

      const contribution = await escrowEngine.getContribution(0, backer1.address);
      expect(contribution).to.equal(TWO_ETH);
    });

    it("Should revert contribution to non-existent campaign", async function () {
      await expect(
        escrowEngine.connect(backer1).contribute(999, { value: ONE_ETH })
      ).to.be.revertedWith("Campaign does not exist");
    });

    it("Should revert zero-value contribution", async function () {
      await expect(
        escrowEngine.connect(backer1).contribute(0, { value: 0 })
      ).to.be.revertedWith("Contribution must be positive");
    });
  });

  describe("Proof Submission", function () {
    beforeEach(async function () {
      const descHashes = [ethers.id("milestone1"), ethers.id("milestone2")];
      const amounts = [ONE_ETH, ONE_ETH];

      await escrowEngine.connect(creator).createCampaign(
        descHashes,
        amounts,
        THREE_DAYS,
        { value: TWO_ETH }
      );
    });

    it("Should allow creator to submit proof for active milestone", async function () {
      const proofLink = "https://github.com/user/repo/pull/123";

      const tx = await escrowEngine.connect(creator).submitProof(
        0,
        0,
        proofLink
      );

      const currentTime = await time.latest();
      const expectedUnlockTime = currentTime + THREE_DAYS;

      await expect(tx)
        .to.emit(escrowEngine, "ProofSubmitted")
        .withArgs(0, 0, expectedUnlockTime);

      const milestone = await escrowEngine.getMilestone(0, 0);
      expect(milestone.status).to.equal(2); // PENDING_REVIEW
      expect(milestone.proofEvidence).to.equal(proofLink);
      expect(milestone.unlockTime).to.be.closeTo(expectedUnlockTime, 2);
    });

    it("Should revert if non-creator tries to submit proof", async function () {
      await expect(
        escrowEngine.connect(backer1).submitProof(
          0,
          0,
          "https://proof.com"
        )
      ).to.be.revertedWith("Only campaign creator");
    });

    it("Should revert if milestone is not active", async function () {
      // Try to submit proof for locked milestone
      await expect(
        escrowEngine.connect(creator).submitProof(
          0,
          1,
          "https://proof.com"
        )
      ).to.be.revertedWith("Milestone not active");
    });

    it("Should revert if proof link is empty", async function () {
      await expect(
        escrowEngine.connect(creator).submitProof(0, 0, "")
      ).to.be.revertedWith("Proof link required");
    });
  });

  describe("Dispute Mechanism", function () {
    beforeEach(async function () {
      const descHashes = [ethers.id("milestone1")];
      const amounts = [ONE_ETH];

      await escrowEngine.connect(creator).createCampaign(
        descHashes,
        amounts,
        THREE_DAYS,
        { value: ONE_ETH }
      );

      // Backer contributes
      await escrowEngine.connect(backer1).contribute(0, { value: ONE_ETH });

      // Creator submits proof
      await escrowEngine.connect(creator).submitProof(
        0,
        0,
        "https://proof.com"
      );
    });

    it("Should allow contributor to raise dispute", async function () {
      const tx = await escrowEngine.connect(backer1).raiseDispute(0, 0);

      await expect(tx)
        .to.emit(escrowEngine, "DisputeRaised")
        .withArgs(0, 0, backer1.address);

      const milestone = await escrowEngine.getMilestone(0, 0);
      expect(milestone.status).to.equal(3); // DISPUTED

      const hasDispute = await escrowEngine.hasActiveDispute(0);
      expect(hasDispute).to.be.true;
    });

    it("Should revert if non-contributor tries to raise dispute", async function () {
      await expect(
        escrowEngine.connect(backer2).raiseDispute(0, 0)
      ).to.be.revertedWith("Must be a contributor");
    });

    it("Should revert dispute after unlock time expires", async function () {
      // Fast forward past dispute window
      await time.increase(THREE_DAYS + 1);

      await expect(
        escrowEngine.connect(backer1).raiseDispute(0, 0)
      ).to.be.revertedWith("Dispute window expired");
    });

    it("Should revert dispute if milestone not in PENDING_REVIEW", async function () {
      // Create new campaign with active milestone
      const descHashes = [ethers.id("milestone2")];
      const amounts = [ONE_ETH];

      await escrowEngine.connect(creator).createCampaign(
        descHashes,
        amounts,
        THREE_DAYS,
        { value: ONE_ETH }
      );

      await expect(
        escrowEngine.connect(creator).raiseDispute(1, 0)
      ).to.be.revertedWith("Milestone not pending review");
    });
  });

  describe("Fund Withdrawal", function () {
    beforeEach(async function () {
      const descHashes = [ethers.id("milestone1"), ethers.id("milestone2")];
      const amounts = [ONE_ETH, ONE_ETH];

      await escrowEngine.connect(creator).createCampaign(
        descHashes,
        amounts,
        THREE_DAYS,
        { value: TWO_ETH }
      );

      // Submit proof for first milestone
      await escrowEngine.connect(creator).submitProof(
        0,
        0,
        "https://proof.com"
      );
    });

    it("Should allow creator to withdraw after unlock time", async function () {
      // Fast forward past dispute window
      await time.increase(THREE_DAYS + 1);

      const creatorBalanceBefore = await ethers.provider.getBalance(creator.address);

      const tx = await escrowEngine.connect(creator).withdrawUnlockedFunds(0, 0);
      const receipt = await tx.wait();
      const gasUsed = receipt!.gasUsed * receipt!.gasPrice;

      await expect(tx)
        .to.emit(escrowEngine, "FundsWithdrawn")
        .withArgs(0, 0, ONE_ETH);

      const creatorBalanceAfter = await ethers.provider.getBalance(creator.address);
      expect(creatorBalanceAfter).to.equal(
        creatorBalanceBefore + ONE_ETH - gasUsed
      );

      const milestone = await escrowEngine.getMilestone(0, 0);
      expect(milestone.status).to.equal(4); // COMPLETED
    });

    it("Should activate next milestone after withdrawal", async function () {
      await time.increase(THREE_DAYS + 1);

      await escrowEngine.connect(creator).withdrawUnlockedFunds(0, 0);

      const milestone1 = await escrowEngine.getMilestone(0, 1);
      expect(milestone1.status).to.equal(1); // ACTIVE
    });

    it("Should revert withdrawal before unlock time", async function () {
      await expect(
        escrowEngine.connect(creator).withdrawUnlockedFunds(0, 0)
      ).to.be.revertedWith("Funds still locked");
    });

    it("Should revert if non-creator tries to withdraw", async function () {
      await time.increase(THREE_DAYS + 1);

      await expect(
        escrowEngine.connect(backer1).withdrawUnlockedFunds(0, 0)
      ).to.be.revertedWith("Only campaign creator");
    });

    it("Should revert withdrawal if campaign has active dispute", async function () {
      // Add a backer and raise dispute
      await escrowEngine.connect(backer1).contribute(0, { value: ONE_ETH });
      await escrowEngine.connect(backer1).raiseDispute(0, 0);

      await time.increase(THREE_DAYS + 1);

      await expect(
        escrowEngine.connect(creator).withdrawUnlockedFunds(0, 0)
      ).to.be.revertedWith("Campaign has active dispute");
    });
  });

  describe("Refund Mechanism", function () {
    beforeEach(async function () {
      const descHashes = [ethers.id("milestone1")];
      const amounts = [TWO_ETH];

      await escrowEngine.connect(creator).createCampaign(
        descHashes,
        amounts,
        THREE_DAYS,
        { value: TWO_ETH }
      );

      // Backers contribute
      await escrowEngine.connect(backer1).contribute(0, { value: ONE_ETH });
      await escrowEngine.connect(backer2).contribute(0, { value: ONE_ETH });

      // Creator submits proof
      await escrowEngine.connect(creator).submitProof(
        0,
        0,
        "https://proof.com"
      );

      // Backer raises dispute
      await escrowEngine.connect(backer1).raiseDispute(0, 0);
    });

    it("Should allow creator to refund disputed milestone", async function () {
      const tx = await escrowEngine.connect(creator).refundMilestone(0, 0);

      await expect(tx)
        .to.emit(escrowEngine, "MilestoneRefunded")
        .withArgs(0, 0);

      const milestone = await escrowEngine.getMilestone(0, 0);
      expect(milestone.status).to.equal(5); // REFUNDED

      const hasDispute = await escrowEngine.hasActiveDispute(0);
      expect(hasDispute).to.be.false;
    });

    it("Should allow backers to claim proportional refund", async function () {
      await escrowEngine.connect(creator).refundMilestone(0, 0);

      // Total raised: 4 ETH (2 creator + 1 backer1 + 1 backer2)
      // Milestone amount: 2 ETH
      // Backer1 contribution: 1 ETH (25% of 4 ETH)
      // Expected refund: 0.5 ETH (25% of 2 ETH)

      const backer1BalanceBefore = await ethers.provider.getBalance(backer1.address);

      const tx = await escrowEngine.connect(backer1).claimRefund(0, 0);
      const receipt = await tx.wait();
      const gasUsed = receipt!.gasUsed * receipt!.gasPrice;

      const backer1BalanceAfter = await ethers.provider.getBalance(backer1.address);
      const expectedRefund = ethers.parseEther("0.5");

      expect(backer1BalanceAfter).to.equal(
        backer1BalanceBefore + expectedRefund - gasUsed
      );
    });

    it("Should prevent claiming refund twice", async function () {
      await escrowEngine.connect(creator).refundMilestone(0, 0);

      await escrowEngine.connect(backer1).claimRefund(0, 0);

      await expect(
        escrowEngine.connect(backer1).claimRefund(0, 0)
      ).to.be.revertedWith("No contributions to refund");
    });

    it("Should revert refund if milestone not disputed", async function () {
      // Create new campaign without dispute
      const descHashes = [ethers.id("milestone2")];
      const amounts = [ONE_ETH];

      await escrowEngine.connect(creator).createCampaign(
        descHashes,
        amounts,
        THREE_DAYS,
        { value: ONE_ETH }
      );

      await escrowEngine.connect(creator).submitProof(1, 0, "https://proof.com");

      await expect(
        escrowEngine.connect(creator).refundMilestone(1, 0)
      ).to.be.revertedWith("Milestone not disputed");
    });
  });

  describe("Dispute Resolution (Admin)", function () {
    beforeEach(async function () {
      const descHashes = [ethers.id("milestone1")];
      const amounts = [ONE_ETH];

      await escrowEngine.connect(creator).createCampaign(
        descHashes,
        amounts,
        THREE_DAYS,
        { value: ONE_ETH }
      );

      await escrowEngine.connect(backer1).contribute(0, { value: ONE_ETH });
      await escrowEngine.connect(creator).submitProof(0, 0, "https://proof.com");
      await escrowEngine.connect(backer1).raiseDispute(0, 0);
    });

    it("Should allow owner to approve disputed milestone", async function () {
      const tx = await escrowEngine.connect(owner).resolveDispute(0, 0, true);

      await expect(tx)
        .to.emit(escrowEngine, "DisputeResolved")
        .withArgs(0, 0, true);

      const milestone = await escrowEngine.getMilestone(0, 0);
      expect(milestone.status).to.equal(2); // PENDING_REVIEW
      expect(milestone.unlockTime).to.be.lte(await time.latest());

      const hasDispute = await escrowEngine.hasActiveDispute(0);
      expect(hasDispute).to.be.false;
    });

    it("Should allow owner to force refund disputed milestone", async function () {
      const tx = await escrowEngine.connect(owner).resolveDispute(0, 0, false);

      await expect(tx)
        .to.emit(escrowEngine, "DisputeResolved")
        .withArgs(0, 0, false);

      const milestone = await escrowEngine.getMilestone(0, 0);
      expect(milestone.status).to.equal(5); // REFUNDED
    });

    it("Should revert if non-owner tries to resolve dispute", async function () {
      await expect(
        escrowEngine.connect(creator).resolveDispute(0, 0, true)
      ).to.be.revertedWithCustomError(escrowEngine, "OwnableUnauthorizedAccount");
    });
  });

  describe("View Functions", function () {
    it("Should return correct campaign count", async function () {
      expect(await escrowEngine.getCampaignCount()).to.equal(0);

      const descHashes = [ethers.id("milestone1")];
      const amounts = [ONE_ETH];

      await escrowEngine.connect(creator).createCampaign(
        descHashes,
        amounts,
        THREE_DAYS,
        { value: ONE_ETH }
      );

      expect(await escrowEngine.getCampaignCount()).to.equal(1);
    });

    it("Should return all campaign milestones", async function () {
      const descHashes = [
        ethers.id("milestone1"),
        ethers.id("milestone2"),
        ethers.id("milestone3"),
      ];
      const amounts = [ONE_ETH, ONE_ETH, ONE_ETH];

      await escrowEngine.connect(creator).createCampaign(
        descHashes,
        amounts,
        THREE_DAYS,
        { value: THREE_ETH }
      );

      const milestones = await escrowEngine.getCampaignMilestones(0);
      expect(milestones.length).to.equal(3);
      expect(milestones[0].amount).to.equal(ONE_ETH);
      expect(milestones[1].amount).to.equal(ONE_ETH);
      expect(milestones[2].amount).to.equal(ONE_ETH);
    });
  });
});
