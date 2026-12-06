# Milestone Crowdfunding Escrow — blockchain setup

The original UI and CSS are retained. The Connect Wallet, New project, and Review milestone controls are connected to MetaMask and the Solidity contract. The contract is the source of truth for projects, contributions, votes, escrow, releases, cancellation, and refunds. The existing document upload area is still a local UI preview; it is not decentralized file storage.

## Requirements
- Node.js 20.9+ (Next.js 16 requirement)
- MetaMask browser extension
- A Sepolia RPC URL and a separate test wallet with Sepolia test ETH for deployment

## Install
Run in the project root:

```bash
npm install
cp .env.example .env.local
```

On Windows PowerShell, use `Copy-Item .env.example .env.local` instead of `cp`.

## Compile and deploy to Sepolia
1. In `.env.local`, set `SEPOLIA_RPC_URL` and `DEPLOYER_PRIVATE_KEY`. Use a throwaway test wallet only. Never paste a real wallet private key into a shared repository or send it to anyone.
2. Compile: `npm run compile:contract`
3. Deploy: `npm run deploy:sepolia`
4. Copy the deployed contract address printed by the command into `NEXT_PUBLIC_CONTRACT_ADDRESS` in `.env.local`.
5. Keep `NEXT_PUBLIC_CHAIN_ID=11155111` and switch MetaMask to Sepolia.
6. Restart the frontend after editing `.env.local`: `npm run dev`
7. Open `http://localhost:3000`.

## Local contract test network
`npm run deploy:local` deploys to a temporary Hardhat network. That network disappears after the command exits and is not available to the browser, so it is not a persistent frontend demo by itself. For a persistent local workflow, run a local node in one terminal (`npx hardhat node`), configure a local network and deploy to it, then connect MetaMask to chain ID 31337. Sepolia is simpler for a browser demonstration.

## Using the UI
- **Connect wallet** requests MetaMask permission, checks the configured chain ID, and reads deployed projects.
- **New project** asks for project information and milestone descriptions/amounts. Amounts are entered in ETH and must sum to the goal.
- **Review milestone** opens the action menu: contribute, submit a milestone, vote yes/no, release funds, refund, cancel, or resolve a stalled milestone. Milestone numbering in the contract starts at 0.
- Transactions require confirmation in MetaMask and test ETH for gas.

## Storage model
- **On-chain:** project title/description, funding goal/deadline, contribution amounts, milestone state, votes, escrow balance, and transaction events.
- **Off-chain currently:** selected documents are only held in the browser's UI state. No IPFS/file upload service is configured. Do not treat the document room as persistent or private storage.

## Important contract notes
The contract supplied for this project is preserved, with one additional read-only `getMilestone` getter so the UI can render milestone state. The voting threshold is strictly greater than 50% of the total raised amount, weighted by contribution value. The seven-day stalled milestone resolution is included.

Before using anything beyond a class/testnet demonstration, get the contract independently reviewed. In particular, test cancellation/refund flows, rounding dust in pro-rata refunds, and all milestone state transitions. This project is not audited and must not be used with real funds.


## Milestone voting controls in the UI
The project detail panel now exposes milestone actions directly instead of requiring the action-number prompt:
- Creator submits a milestone for contributor review.
- Contributors with a non-zero contribution can vote yes/no; voting weight is their contributed ETH.
- The current round's yes/no totals are displayed in ETH, and the connected wallet's vote state disables duplicate voting in the UI.
- The creator can release funds after the contract approves the milestone.
- Rejected milestones can be resubmitted by the creator; the contract starts a new voting round.
- The stalled-milestone resolution action is shown for rejected milestones; the contract enforces the seven-day timeout.
- Contribute, refund, and cancel actions are available from the selected project panel.
- After each confirmed transaction, the interface reloads project and milestone data from the deployed contract.

The Solidity source in `contracts/FinalMilestoneCrowdfundingEscrow.sol` is kept byte-for-byte identical to the supplied contract. The UI cannot override contract rules: the contract remains authoritative for permissions, voting thresholds, deadlines, escrow, cancellation, refunds, and transfer execution.

## Before presenting
1. Install dependencies with `npm install`.
2. Create `.env.local` from `.env.example` and set the deployed contract address and correct chain ID.
3. Run `npm run dev`, connect MetaMask to the configured network, and use a test wallet with test ETH.
4. Test with two wallets: one project creator and at least one contributor. A creator cannot contribute to their own project, and voting requires an actual contribution.
5. The contract requires the milestone amounts to sum exactly to the funding goal. Project/milestone IDs shown by the contract start at 1 for projects and 0 for milestones.
6. A project can be refunded after cancellation, or after its deadline if it did not reach its goal. For a stalled rejected milestone, the contract requires the seven-day dispute timeout to elapse before resolution.
7. The document upload area remains a local browser preview, not on-chain or IPFS storage.

This is a class/testnet demonstration, not an audited financial application. Contract behavior still depends on deployment, network configuration, wallet permissions, gas, and the contract's own state checks.

## Demo: milestone voting before the project deadline

The Solidity contract is unchanged. Once a project has reached its full funding goal, the creator can submit the first eligible milestone for review immediately; the contract does not require waiting until the project deadline to submit a milestone. Voting begins as soon as `submitMilestone` is confirmed. Later milestones still require the previous milestone to have been released.

## Switching contributor accounts in MetaMask

1. Connect the creator account and create/fund the project until the funding goal is reached.
2. Keep the creator account connected and click **Submit for vote** on the eligible milestone.
3. Click the wallet button in the top-right. After connecting, it reads **Switch wallet**; click it to open MetaMask's account permissions/account picker.
4. Select another MetaMask account. That account must have contributed to the project before it can vote.
5. Vote YES or NO, confirm the transaction, then repeat with another contributor account. Each address can vote once per voting round.
6. Switch back to the creator account to release funds after the contract marks the milestone approved.

Voting is weighted by each contributor's contribution. A side wins only when its accumulated vote weight is strictly greater than 50% of the project's total raised amount. The project goal must be fully funded before the creator can submit a milestone. The project deadline still controls funding-related contract rules; this demo change does not bypass any contract checks.
