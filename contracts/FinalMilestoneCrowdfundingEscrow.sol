// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract FinalMilestoneCrowdfundingEscrow {

    struct Milestone {
        string description;
        uint256 amount;
        bool submitted;
        bool approved;
        bool rejected;
        bool released;
        uint256 round;      // NEW: bumped on every resubmission, namespaces votes
        uint256 rejectedAt; // NEW: timestamp of rejection, used for dispute timeout
    }

    struct Project {
        address payable creator;
        string title;
        string description;

        uint256 goal;
        uint256 deadline;

        uint256 totalRaised;
        uint256 totalReleased;
        uint256 escrowBalance;
        uint256 refundPoolSnapshot; // NEW: escrowBalance frozen at cancellation time

        bool active;
        bool cancelled;

        Milestone[] milestones;
    }

    uint256 public constant DISPUTE_TIMEOUT = 7 days; // NEW

    uint256 public projectCount;
    mapping(uint256 => Project) public projects;

    mapping(uint256 => mapping(address => uint256)) public contributions;
    mapping(uint256 => address[]) private contributorList;

    // NEW: round-namespaced so a resubmitted milestone gets a clean vote
    mapping(uint256 => mapping(uint256 => mapping(uint256 => mapping(address => bool)))) public hasVoted;
    mapping(uint256 => mapping(uint256 => mapping(uint256 => uint256))) public yesVotes;
    mapping(uint256 => mapping(uint256 => mapping(uint256 => uint256))) public noVotes;

    event ProjectCreated(uint256 indexed projectId, address indexed creator, string title, uint256 goal);
    event ContributionMade(uint256 indexed projectId, address indexed contributor, uint256 amount);
    event MilestoneSubmitted(uint256 indexed projectId, uint256 indexed milestoneId);
    event MilestoneApproved(uint256 indexed projectId, uint256 indexed milestoneId);
    event MilestoneRejected(uint256 indexed projectId, uint256 indexed milestoneId);
    event FundsReleased(uint256 indexed projectId, uint256 indexed milestoneId, uint256 amount);
    event RefundIssued(uint256 indexed projectId, address indexed contributor, uint256 amount);
    event ProjectCancelled(uint256 indexed projectId);
    event MilestoneStalled(uint256 indexed projectId, uint256 indexed milestoneId); // NEW

    // NEW: minimal reentrancy guard
    bool private locked;
    modifier nonReentrant() {
        require(!locked, "Reentrant call");
        locked = true;
        _;
        locked = false;
    }

    // -------------------------
    // 1. CREATE PROJECT
    // -------------------------
    function createProject(
        string memory _title,
        string memory _description,
        uint256 _goal,
        uint256 _durationInDays,
        string[] memory _milestoneDescriptions,
        uint256[] memory _milestoneAmounts
    ) external {
        require(_goal > 0, "Goal must be > 0");
        require(_durationInDays > 0, "Duration must be > 0");
        require(_milestoneDescriptions.length > 0, "At least one milestone required");
        require(_milestoneDescriptions.length == _milestoneAmounts.length, "Milestone mismatch");

        uint256 totalMilestoneAmount;
        for (uint256 i = 0; i < _milestoneAmounts.length; i++) {
            require(_milestoneAmounts[i] > 0, "Milestone amount must be > 0");
            totalMilestoneAmount += _milestoneAmounts[i];
        }
        require(totalMilestoneAmount == _goal, "Milestones must equal goal");

        projectCount++;
        Project storage project = projects[projectCount];
        project.creator = payable(msg.sender);
        project.title = _title;
        project.description = _description;
        project.goal = _goal;
        project.deadline = block.timestamp + (_durationInDays * 1 days);
        project.active = true;

        for (uint256 i = 0; i < _milestoneDescriptions.length; i++) {
            project.milestones.push(Milestone({
                description: _milestoneDescriptions[i],
                amount: _milestoneAmounts[i],
                submitted: false,
                approved: false,
                rejected: false,
                released: false,
                round: 0,
                rejectedAt: 0
            }));
        }

        emit ProjectCreated(projectCount, msg.sender, _title, _goal);
    }

    // -------------------------
    // 2. CONTRIBUTE
    // -------------------------
    function contribute(uint256 _projectId) external payable {
        Project storage project = projects[_projectId];
        require(project.active, "Inactive project");
        require(!project.cancelled, "Project cancelled");
        require(block.timestamp < project.deadline, "Deadline passed");
        require(msg.value > 0, "Contribution must be > 0");
        require(project.totalRaised + msg.value <= project.goal, "Goal exceeded");
        require(msg.sender != project.creator, "Creator cannot contribute");

        if (contributions[_projectId][msg.sender] == 0) {
            contributorList[_projectId].push(msg.sender);
        }

        contributions[_projectId][msg.sender] += msg.value;
        project.totalRaised += msg.value;
        project.escrowBalance += msg.value;

        emit ContributionMade(_projectId, msg.sender, msg.value);
    }

    // -------------------------
    // 3. SUBMIT MILESTONE
    // -------------------------
    function submitMilestone(uint256 _projectId, uint256 _milestoneId) external {
        Project storage project = projects[_projectId];
        require(msg.sender == project.creator, "Only creator");
        require(project.active && !project.cancelled, "Project not active");
        require(_milestoneId < project.milestones.length, "Invalid milestone");
        require(project.totalRaised == project.goal, "Funding goal not reached");

        if (_milestoneId > 0) {
            require(project.milestones[_milestoneId - 1].released, "Previous milestone not released");
        }

        Milestone storage milestone = project.milestones[_milestoneId];
        require(!milestone.released, "Already released");
        require(!milestone.approved, "Already approved");
        require(!milestone.submitted, "Already submitted");

        // CHANGED: if this milestone was previously rejected, this is a
        // resubmission. Start a fresh voting round instead of being stuck
        // forever (old code had no way back from `rejected == true`).
        if (milestone.rejected) {
            milestone.rejected = false;
            milestone.rejectedAt = 0;
            milestone.round += 1;
        }

        milestone.submitted = true;
        emit MilestoneSubmitted(_projectId, _milestoneId);
    }

    // -------------------------
    // 4. VOTE YES/NO (weighted)
    // -------------------------
    function voteMilestone(uint256 _projectId, uint256 _milestoneId, bool approve) external {
        Project storage project = projects[_projectId];
        require(project.active, "Project is not active");
        require(!project.cancelled, "Project is cancelled");
        require(contributions[_projectId][msg.sender] > 0, "Only contributors");
        require(_milestoneId < project.milestones.length, "Invalid milestone");

        Milestone storage milestone = project.milestones[_milestoneId];
        require(milestone.submitted, "Not submitted");
        require(!milestone.approved && !milestone.rejected, "Already decided");

        uint256 round = milestone.round;
        require(!hasVoted[_projectId][_milestoneId][round][msg.sender], "Already voted");
        hasVoted[_projectId][_milestoneId][round][msg.sender] = true;

        uint256 weight = contributions[_projectId][msg.sender];

        if (approve) {
            yesVotes[_projectId][_milestoneId][round] += weight;
        } else {
            noVotes[_projectId][_milestoneId][round] += weight;
        }

        if (yesVotes[_projectId][_milestoneId][round] * 2 > project.totalRaised) {
            milestone.approved = true;
            emit MilestoneApproved(_projectId, _milestoneId);
        } else if (noVotes[_projectId][_milestoneId][round] * 2 > project.totalRaised) {
            // CHANGED: clear `submitted` immediately so the creator's next
            // call to submitMilestone() (a resubmission) is not blocked by
            // "Already submitted".
            milestone.rejected = true;
            milestone.rejectedAt = block.timestamp;
            milestone.submitted = false;
            emit MilestoneRejected(_projectId, _milestoneId);
        }
    }

    // -------------------------
    // 5. RELEASE FUNDS
    // -------------------------
    function releaseFunds(uint256 _projectId, uint256 _milestoneId) external nonReentrant {
        Project storage project = projects[_projectId];
        require(msg.sender == project.creator, "Only creator");
        require(_milestoneId < project.milestones.length, "Invalid milestone");
        require(project.totalRaised >= project.goal, "Goal not reached");

        Milestone storage milestone = project.milestones[_milestoneId];
        require(milestone.approved, "Not approved");
        require(!milestone.released, "Already released");

        uint256 amount = milestone.amount;
        require(project.escrowBalance >= amount, "Insufficient escrow");

        milestone.released = true;
        project.totalReleased += amount;
        project.escrowBalance -= amount;

        (bool success, ) = project.creator.call{value: amount}("");
        require(success, "Transfer failed");

        emit FundsReleased(_projectId, _milestoneId, amount);
    }

    // -------------------------
    // 6. REFUND (pro-rata, order-independent)
    // -------------------------
    function refund(uint256 _projectId) external nonReentrant {
        Project storage project = projects[_projectId];
        require(
            project.cancelled ||
            (block.timestamp >= project.deadline && project.totalRaised < project.goal),
            "Refund not available"
        );

        uint256 userContribution = contributions[_projectId][msg.sender];
        require(userContribution > 0, "No contribution");
        require(project.totalRaised > 0, "Nothing raised");

        // CHANGED: pay out a pro-rata share of whatever pool is left,
        // instead of the full original contribution. This matters when a
        // project is cancelled *after* one or more milestones were already
        // paid to the creator — the old code would try to refund 100% of
        // every contribution and eventually underflow escrowBalance once
        // total refunds exceeded what was actually left in escrow.
        //
        // For a cancellation, the pool is frozen at cancellation time
        // (refundPoolSnapshot) so payout order never affects fairness.
        // For the "deadline passed, goal never reached" path, no milestone
        // could ever have been released (submitMilestone requires
        // totalRaised == goal), so escrowBalance == totalRaised and this
        // naturally reduces to a full refund.
        uint256 pool = project.cancelled ? project.refundPoolSnapshot : project.escrowBalance;
        uint256 amount = (userContribution * pool) / project.totalRaised;

        contributions[_projectId][msg.sender] = 0;
        project.escrowBalance -= amount;

        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Refund failed");

        emit RefundIssued(_projectId, msg.sender, amount);
    }

    // -------------------------
    // 7. CANCEL PROJECT (creator-initiated)
    // -------------------------
    function cancelProject(uint256 _projectId) external {
        Project storage project = projects[_projectId];
        require(msg.sender == project.creator, "Only creator");
        require(project.active, "Project already inactive");
        require(!project.cancelled, "Already cancelled");
        require(project.totalReleased == 0, "Cannot cancel after funds released");

        project.active = false;
        project.cancelled = true;
        project.refundPoolSnapshot = project.escrowBalance; // NEW

        emit ProjectCancelled(_projectId);
    }

    // -------------------------
    // 8. RESOLVE STALLED MILESTONE (NEW — contributor-initiated escape hatch)
    // -------------------------
    // Problem this solves: if a milestone gets rejected and the creator
    // simply disappears (never resubmits, never cancels), the old contract
    // had no way for contributors to get their money back — cancelProject()
    // is creator-only, and the deadline-based refund path is unreachable
    // once totalRaised == goal. Funds would be permanently stuck.
    //
    // Any contributor can call this once a rejected milestone has sat
    // unresolved for longer than DISPUTE_TIMEOUT. It cancels the project,
    // which unlocks the normal (pro-rata) refund() path for everyone.
    function resolveStalledMilestone(uint256 _projectId, uint256 _milestoneId) external {
        Project storage project = projects[_projectId];
        require(project.active, "Project not active");
        require(!project.cancelled, "Already cancelled");
        require(_milestoneId < project.milestones.length, "Invalid milestone");
        require(contributions[_projectId][msg.sender] > 0, "Only contributors");

        Milestone storage milestone = project.milestones[_milestoneId];
        require(milestone.rejected, "Milestone not in rejected state");
        require(block.timestamp >= milestone.rejectedAt + DISPUTE_TIMEOUT, "Dispute timeout not reached");

        project.active = false;
        project.cancelled = true;
        project.refundPoolSnapshot = project.escrowBalance;

        emit MilestoneStalled(_projectId, _milestoneId);
        emit ProjectCancelled(_projectId);
    }

    // -------------------------
    // GETTERS
    // -------------------------
    function getContributors(uint256 _projectId) external view returns (address[] memory) {
        return contributorList[_projectId];
    }
    function getEscrowBalance(uint256 _projectId) external view returns (uint256) {
        return projects[_projectId].escrowBalance;
    }
    function getContribution(uint256 _projectId, address _user) external view returns (uint256) {
        return contributions[_projectId][_user];
    }
    function getMilestoneCount(uint256 _projectId) external view returns (uint256) {
        return projects[_projectId].milestones.length;
    }
    function getContributorCount(uint256 _projectId) external view returns (uint256) {
        return contributorList[_projectId].length;
    }
    function getMilestone(uint256 _projectId, uint256 _milestoneId) external view returns (string memory, uint256, bool, bool, bool, bool, uint256, uint256) {
        require(_milestoneId < projects[_projectId].milestones.length, "Invalid milestone");
        Milestone storage m = projects[_projectId].milestones[_milestoneId];
        return (m.description, m.amount, m.submitted, m.approved, m.rejected, m.released, m.round, m.rejectedAt);
    }

}