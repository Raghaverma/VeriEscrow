// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title EscrowEngine
 * @notice Decentralized milestone-based crowdfunding protocol with dispute resolution
 * @dev Implements pull-payment pattern and state machine for milestone progression
 */
contract EscrowEngine is Ownable, ReentrancyGuard {

    /* ========== ENUMS ========== */

    enum MilestoneStatus {
        LOCKED,
        ACTIVE,
        PENDING_REVIEW,
        DISPUTED,
        COMPLETED,
        REFUNDED
    }

    /* ========== STRUCTS ========== */

    struct Milestone {
        bytes32 descriptionHash;     // IPFS CID hash of requirements
        uint256 amount;              // Allocated wei
        uint256 unlockTime;          // Set only after proof submission
        MilestoneStatus status;
        string proofEvidence;        // GitHub PR, Arweave TX, or media URL
    }

    struct Campaign {
        address creator;
        uint256 totalGoal;
        uint256 totalRaised;
        uint256 disputeWindow;       // Default: 259200 seconds (3 days)
        bool isCancelled;
        uint256 milestoneCount;
    }

    /* ========== STATE VARIABLES ========== */

    uint256 private _campaignCounter;

    // Campaign ID => Campaign data
    mapping(uint256 => Campaign) public campaigns;

    // Campaign ID => Milestone array
    mapping(uint256 => Milestone[]) public campaignMilestones;

    // Campaign ID => Backer address => Contribution amount
    mapping(uint256 => mapping(address => uint256)) public contributions;

    // Campaign ID => Whether it has any active dispute
    mapping(uint256 => bool) public hasActiveDispute;

    /* ========== EVENTS ========== */

    event CampaignCreated(
        uint256 indexed campaignId,
        address indexed creator,
        uint256 totalGoal
    );

    event ContributionMade(
        uint256 indexed campaignId,
        address indexed backer,
        uint256 amount
    );

    event ProofSubmitted(
        uint256 indexed campaignId,
        uint256 indexed milestoneId,
        uint256 releaseTime
    );

    event DisputeRaised(
        uint256 indexed campaignId,
        uint256 indexed milestoneId,
        address indexed disputer
    );

    event FundsWithdrawn(
        uint256 indexed campaignId,
        uint256 indexed milestoneId,
        uint256 amount
    );

    event MilestoneRefunded(
        uint256 indexed campaignId,
        uint256 indexed milestoneId
    );

    event DisputeResolved(
        uint256 indexed campaignId,
        uint256 indexed milestoneId,
        bool approved
    );

    /* ========== MODIFIERS ========== */

    modifier onlyCreator(uint256 campaignId) {
        require(
            campaigns[campaignId].creator == msg.sender,
            "Only campaign creator"
        );
        _;
    }

    modifier campaignExists(uint256 campaignId) {
        require(campaignId < _campaignCounter, "Campaign does not exist");
        _;
    }

    modifier validMilestone(uint256 campaignId, uint256 milestoneId) {
        require(
            milestoneId < campaignMilestones[campaignId].length,
            "Invalid milestone ID"
        );
        _;
    }

    modifier noActiveDispute(uint256 campaignId) {
        require(!hasActiveDispute[campaignId], "Campaign has active dispute");
        _;
    }

    /* ========== CONSTRUCTOR ========== */

    constructor() Ownable(msg.sender) {}

    /* ========== EXTERNAL FUNCTIONS ========== */

    /**
     * @notice Creates a new crowdfunding campaign with milestone-based fund release
     * @param descriptionHashes IPFS CID hashes for each milestone's requirements
     * @param amounts Wei allocation for each milestone
     * @param disputeWindow Time window (seconds) for backers to dispute after proof submission
     */
    function createCampaign(
        bytes32[] calldata descriptionHashes,
        uint256[] calldata amounts,
        uint256 disputeWindow
    ) external payable returns (uint256) {
        require(descriptionHashes.length > 0, "At least one milestone required");
        require(
            descriptionHashes.length == amounts.length,
            "Arrays length mismatch"
        );
        require(disputeWindow > 0, "Dispute window must be positive");

        // Validate total milestone amounts equal msg.value
        uint256 totalAmount = 0;
        for (uint256 i = 0; i < amounts.length; i++) {
            require(amounts[i] > 0, "Milestone amount must be positive");
            totalAmount += amounts[i];
        }
        require(totalAmount == msg.value, "Total milestones must equal funding");

        uint256 campaignId = _campaignCounter++;

        // Initialize campaign
        Campaign storage campaign = campaigns[campaignId];
        campaign.creator = msg.sender;
        campaign.totalGoal = msg.value;
        campaign.totalRaised = msg.value;
        campaign.disputeWindow = disputeWindow;
        campaign.isCancelled = false;
        campaign.milestoneCount = descriptionHashes.length;

        // Initialize milestones
        for (uint256 i = 0; i < descriptionHashes.length; i++) {
            Milestone memory milestone = Milestone({
                descriptionHash: descriptionHashes[i],
                amount: amounts[i],
                unlockTime: 0,
                status: i == 0 ? MilestoneStatus.ACTIVE : MilestoneStatus.LOCKED,
                proofEvidence: ""
            });
            campaignMilestones[campaignId].push(milestone);
        }

        // Track creator's initial contribution
        contributions[campaignId][msg.sender] = msg.value;

        emit CampaignCreated(campaignId, msg.sender, msg.value);

        return campaignId;
    }

    /**
     * @notice Contribute funds to an existing campaign
     * @param campaignId The campaign to contribute to
     */
    function contribute(uint256 campaignId)
        external
        payable
        campaignExists(campaignId)
        noActiveDispute(campaignId)
    {
        require(msg.value > 0, "Contribution must be positive");
        require(!campaigns[campaignId].isCancelled, "Campaign is cancelled");

        Campaign storage campaign = campaigns[campaignId];
        campaign.totalRaised += msg.value;
        contributions[campaignId][msg.sender] += msg.value;

        emit ContributionMade(campaignId, msg.sender, msg.value);
    }

    /**
     * @notice Submit proof of milestone completion
     * @param campaignId The campaign ID
     * @param milestoneId The milestone to submit proof for
     * @param proofLink URL to proof evidence (GitHub PR, Arweave TX, etc.)
     */
    function submitProof(
        uint256 campaignId,
        uint256 milestoneId,
        string calldata proofLink
    )
        external
        campaignExists(campaignId)
        validMilestone(campaignId, milestoneId)
        onlyCreator(campaignId)
        noActiveDispute(campaignId)
    {
        Milestone storage milestone = campaignMilestones[campaignId][milestoneId];

        require(
            milestone.status == MilestoneStatus.ACTIVE,
            "Milestone not active"
        );
        require(bytes(proofLink).length > 0, "Proof link required");

        // State transition: ACTIVE -> PENDING_REVIEW
        milestone.status = MilestoneStatus.PENDING_REVIEW;
        milestone.proofEvidence = proofLink;
        milestone.unlockTime = block.timestamp + campaigns[campaignId].disputeWindow;

        emit ProofSubmitted(campaignId, milestoneId, milestone.unlockTime);
    }

    /**
     * @notice Raise a dispute against a milestone's submitted proof
     * @param campaignId The campaign ID
     * @param milestoneId The milestone to dispute
     */
    function raiseDispute(
        uint256 campaignId,
        uint256 milestoneId
    )
        external
        campaignExists(campaignId)
        validMilestone(campaignId, milestoneId)
    {
        require(
            contributions[campaignId][msg.sender] > 0,
            "Must be a contributor"
        );

        Milestone storage milestone = campaignMilestones[campaignId][milestoneId];

        require(
            milestone.status == MilestoneStatus.PENDING_REVIEW,
            "Milestone not pending review"
        );
        require(
            block.timestamp < milestone.unlockTime,
            "Dispute window expired"
        );

        // State transition: PENDING_REVIEW -> DISPUTED
        milestone.status = MilestoneStatus.DISPUTED;
        hasActiveDispute[campaignId] = true;

        emit DisputeRaised(campaignId, milestoneId, msg.sender);
    }

    /**
     * @notice Withdraw funds for a completed milestone (pull payment pattern)
     * @param campaignId The campaign ID
     * @param milestoneId The milestone to withdraw funds from
     */
    function withdrawUnlockedFunds(
        uint256 campaignId,
        uint256 milestoneId
    )
        external
        nonReentrant
        campaignExists(campaignId)
        validMilestone(campaignId, milestoneId)
        onlyCreator(campaignId)
        noActiveDispute(campaignId)
    {
        Milestone storage milestone = campaignMilestones[campaignId][milestoneId];

        require(
            milestone.status == MilestoneStatus.PENDING_REVIEW,
            "Milestone not pending review"
        );
        require(
            block.timestamp >= milestone.unlockTime,
            "Funds still locked"
        );

        uint256 amount = milestone.amount;

        // Effects: Update state before transfer
        milestone.status = MilestoneStatus.COMPLETED;

        // Activate next milestone if exists
        if (milestoneId + 1 < campaignMilestones[campaignId].length) {
            Milestone storage nextMilestone = campaignMilestones[campaignId][milestoneId + 1];
            if (nextMilestone.status == MilestoneStatus.LOCKED) {
                nextMilestone.status = MilestoneStatus.ACTIVE;
            }
        }

        emit FundsWithdrawn(campaignId, milestoneId, amount);

        // Interaction: Transfer funds last
        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Transfer failed");
    }

    /**
     * @notice Creator voluntarily refunds a disputed milestone to backers
     * @param campaignId The campaign ID
     * @param milestoneId The disputed milestone to refund
     */
    function refundMilestone(
        uint256 campaignId,
        uint256 milestoneId
    )
        external
        nonReentrant
        campaignExists(campaignId)
        validMilestone(campaignId, milestoneId)
        onlyCreator(campaignId)
    {
        Milestone storage milestone = campaignMilestones[campaignId][milestoneId];

        require(
            milestone.status == MilestoneStatus.DISPUTED,
            "Milestone not disputed"
        );

        // Effects: Update state
        milestone.status = MilestoneStatus.REFUNDED;
        hasActiveDispute[campaignId] = false;

        emit MilestoneRefunded(campaignId, milestoneId);

        // Note: Actual refund distribution happens via claimRefund function
        // to avoid iterating over potentially unbounded contributor list
    }

    /**
     * @notice Claim proportional refund for a refunded milestone
     * @param campaignId The campaign ID
     * @param milestoneId The refunded milestone
     */
    function claimRefund(
        uint256 campaignId,
        uint256 milestoneId
    )
        external
        nonReentrant
        campaignExists(campaignId)
        validMilestone(campaignId, milestoneId)
    {
        require(
            contributions[campaignId][msg.sender] > 0,
            "No contributions to refund"
        );

        Milestone storage milestone = campaignMilestones[campaignId][milestoneId];
        require(
            milestone.status == MilestoneStatus.REFUNDED,
            "Milestone not refunded"
        );

        Campaign storage campaign = campaigns[campaignId];

        // Calculate proportional refund
        uint256 contributorShare = contributions[campaignId][msg.sender];
        uint256 refundAmount = (milestone.amount * contributorShare) / campaign.totalRaised;

        require(refundAmount > 0, "No refund available");

        // Effects: Clear contribution to prevent re-claiming
        contributions[campaignId][msg.sender] = 0;

        // Interaction: Transfer refund
        (bool success, ) = payable(msg.sender).call{value: refundAmount}("");
        require(success, "Refund transfer failed");
    }

    /**
     * @notice Admin function to resolve disputes (Alpha version - centralized)
     * @param campaignId The campaign ID
     * @param milestoneId The disputed milestone
     * @param approved True to approve milestone, false to force refund
     */
    function resolveDispute(
        uint256 campaignId,
        uint256 milestoneId,
        bool approved
    )
        external
        onlyOwner
        campaignExists(campaignId)
        validMilestone(campaignId, milestoneId)
    {
        Milestone storage milestone = campaignMilestones[campaignId][milestoneId];

        require(
            milestone.status == MilestoneStatus.DISPUTED,
            "Milestone not disputed"
        );

        if (approved) {
            // Approve the milestone - allow creator to withdraw
            milestone.status = MilestoneStatus.PENDING_REVIEW;
            milestone.unlockTime = block.timestamp; // Immediate unlock
        } else {
            // Force refund
            milestone.status = MilestoneStatus.REFUNDED;
        }

        hasActiveDispute[campaignId] = false;

        emit DisputeResolved(campaignId, milestoneId, approved);
    }

    /* ========== VIEW FUNCTIONS ========== */

    /**
     * @notice Get campaign details
     */
    function getCampaign(uint256 campaignId)
        external
        view
        campaignExists(campaignId)
        returns (
            address creator,
            uint256 totalGoal,
            uint256 totalRaised,
            uint256 disputeWindow,
            bool isCancelled,
            uint256 milestoneCount
        )
    {
        Campaign storage campaign = campaigns[campaignId];
        return (
            campaign.creator,
            campaign.totalGoal,
            campaign.totalRaised,
            campaign.disputeWindow,
            campaign.isCancelled,
            campaign.milestoneCount
        );
    }

    /**
     * @notice Get milestone details
     */
    function getMilestone(uint256 campaignId, uint256 milestoneId)
        external
        view
        campaignExists(campaignId)
        validMilestone(campaignId, milestoneId)
        returns (
            bytes32 descriptionHash,
            uint256 amount,
            uint256 unlockTime,
            MilestoneStatus status,
            string memory proofEvidence
        )
    {
        Milestone storage milestone = campaignMilestones[campaignId][milestoneId];
        return (
            milestone.descriptionHash,
            milestone.amount,
            milestone.unlockTime,
            milestone.status,
            milestone.proofEvidence
        );
    }

    /**
     * @notice Get contributor's total contribution to a campaign
     */
    function getContribution(uint256 campaignId, address contributor)
        external
        view
        campaignExists(campaignId)
        returns (uint256)
    {
        return contributions[campaignId][contributor];
    }

    /**
     * @notice Get total number of campaigns
     */
    function getCampaignCount() external view returns (uint256) {
        return _campaignCounter;
    }

    /**
     * @notice Get all milestones for a campaign
     */
    function getCampaignMilestones(uint256 campaignId)
        external
        view
        campaignExists(campaignId)
        returns (Milestone[] memory)
    {
        return campaignMilestones[campaignId];
    }
}
