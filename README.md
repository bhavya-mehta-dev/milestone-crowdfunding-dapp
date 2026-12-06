# Milestone Crowdfunding Escrow DApp

A blockchain crowdfunding platform where contributors' funds are held in escrow and released to the project creator **milestone by milestone**, only after contributors vote to approve.

Runs locally with Hardhat and MetaMask. A testnet deployment script is included in `scripts/deploy.js`.

## Features
- Create projects with a funding goal, deadline and milestones
- Contribute ETH, held in escrow by the smart contract
- Creator submits a milestone; contributors vote (weighted by contribution, more than 50% needed)
- Funds are released per approved milestone; rejected milestones can be resubmitted
- Refunds and project cancellation
- 7-day stalled-milestone resolution
- Reentrancy protection on fund transfers

## Tech Stack
Solidity · Hardhat · Ethereum · Next.js · TypeScript · ethers.js · MetaMask

## Project Structure
- `contracts/`: Solidity escrow contract
- `scripts/`: deployment script
- `app/`, `components/`, `lib/`: Next.js frontend and contract integration

## Setup
See [README-BLOCKCHAIN-SETUP.md](README-BLOCKCHAIN-SETUP.md) for install, deploy and run steps.

## Note
Built for learning and testing purposes. Not audited, do not use with real funds.
