import { BrowserProvider, Contract, parseEther, formatEther } from 'ethers'

export const ABI = [
 'function projectCount() view returns (uint256)',
 'function projects(uint256) view returns (address creator,string title,string description,uint256 goal,uint256 deadline,uint256 totalRaised,uint256 totalReleased,uint256 escrowBalance,uint256 refundPoolSnapshot,bool active,bool cancelled)',
 'function createProject(string,string,uint256,uint256,string[],uint256[])',
 'function contribute(uint256) payable',
 'function submitMilestone(uint256,uint256)',
 'function voteMilestone(uint256,uint256,bool)',
 'function releaseFunds(uint256,uint256)',
 'function refund(uint256)',
 'function cancelProject(uint256)',
 'function resolveStalledMilestone(uint256,uint256)',
 'function getMilestoneCount(uint256) view returns (uint256)',
 'function getContributorCount(uint256) view returns (uint256)',
 'function getEscrowBalance(uint256) view returns (uint256)',
 'function getContribution(uint256,address) view returns (uint256)',
 'function getContributors(uint256) view returns (address[])',
 'function getMilestone(uint256,uint256) view returns (string,uint256,bool,bool,bool,bool,uint256,uint256)',
 'function yesVotes(uint256,uint256,uint256) view returns (uint256)',
 'function noVotes(uint256,uint256,uint256) view returns (uint256)',
 'function hasVoted(uint256,uint256,uint256,address) view returns (bool)',
 'event MilestoneSubmitted(uint256 indexed projectId,uint256 indexed milestoneId)',
 'event MilestoneApproved(uint256 indexed projectId,uint256 indexed milestoneId)',
 'event MilestoneRejected(uint256 indexed projectId,uint256 indexed milestoneId)',
 'event FundsReleased(uint256 indexed projectId,uint256 indexed milestoneId,uint256 amount)',
 'event ContributionMade(uint256 indexed projectId,address indexed contributor,uint256 amount)',
 'event ProjectCancelled(uint256 indexed projectId)',
 'event RefundIssued(uint256 indexed projectId,address indexed contributor,uint256 amount)', 
 'event ProjectCreated(uint256 indexed projectId,address indexed creator,string title,uint256 goal)',
]

export function getContract(signerOrProvider: any) {
 const address = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS
 if (!address) throw new Error('Contract address is not configured. Deploy the contract and set NEXT_PUBLIC_CONTRACT_ADDRESS in .env.local.')
 return new Contract(address, ABI, signerOrProvider)
}
function getInjectedWallet() {
 const injected = (window as any).ethereum
 if (!injected) throw new Error('MetaMask is not installed. Install or enable the MetaMask extension and try again.')
 if (Array.isArray(injected.providers)) {
  const metamask = injected.providers.find((wallet: any) => wallet.isMetaMask && !wallet.isRabby)
  if (metamask) return metamask
  throw new Error('Could not identify MetaMask among the installed wallet extensions. Enable MetaMask and reload this page.')
 }
 if (injected.isRabby && !injected.isMetaMask) throw new Error('Rabby Wallet is selected instead of MetaMask. Enable MetaMask and reload, or disable Rabby for localhost.')
 return injected
}

async function ensureExpectedNetwork(wallet: any) {
 const expected = process.env.NEXT_PUBLIC_CHAIN_ID
 if (!expected) return
 const chainId = `0x${BigInt(expected).toString(16)}`
 const current = await wallet.request({ method: 'eth_chainId' })
 if (BigInt(current) === BigInt(expected)) return
 try {
  await wallet.request({ method: 'wallet_switchEthereumChain', params: [{ chainId }] })
 } catch (error: any) {
  if (error?.code === 4902 && BigInt(expected) === 11155111n) {
   await wallet.request({ method: 'wallet_addEthereumChain', params: [{
    chainId, chainName: 'Sepolia', nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: ['https://ethereum-sepolia-rpc.publicnode.com'], blockExplorerUrls: ['https://sepolia.etherscan.io']
   }] })
  } else if (error?.code === 4001) {
   throw new Error(`Please approve switching MetaMask to chain ID ${expected}.`)
  } else throw error
 }
 const verified = await wallet.request({ method: 'eth_chainId' })
 if (BigInt(verified) !== BigInt(expected)) throw new Error(`MetaMask is still on the wrong network. Select chain ID ${expected}.`)
}

export async function getWalletContract() {
 const wallet = getInjectedWallet()
 await ensureExpectedNetwork(wallet)
 const provider = new BrowserProvider(wallet)
 const accounts = await wallet.request({ method: 'eth_requestAccounts' })
 if (!accounts?.length) throw new Error('No wallet account was selected. Unlock MetaMask and connect an account.')
 const signer = await provider.getSigner(accounts[0])
 return { provider, signer, contract: getContract(signer) }
}
export { parseEther, formatEther }
