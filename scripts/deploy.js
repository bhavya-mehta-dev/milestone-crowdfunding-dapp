const hre = require('hardhat');

async function main() {
  const Factory = await hre.ethers.getContractFactory('FinalMilestoneCrowdfundingEscrow');
  const contract = await Factory.deploy();
  await contract.waitForDeployment();
  const address = await contract.getAddress();
  console.log('FinalMilestoneCrowdfundingEscrow deployed to:', address);
  console.log(`Set NEXT_PUBLIC_CONTRACT_ADDRESS=${address} in .env.local`);
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
