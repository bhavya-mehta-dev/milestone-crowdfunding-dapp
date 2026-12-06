'use client'

import { useEffect, useMemo, useState } from 'react'
import { getContract, getWalletContract, formatEther, parseEther } from '@/lib/blockchain'
import {
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  FileText,
  FolderOpen,
  Github,
  LayoutDashboard,
  LockKeyhole,
  MoreHorizontal,
  Plus,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  Wallet,
  X,
} from 'lucide-react'

type Milestone = { label: string; amount: string; state: 'released' | 'review' | 'locked' | 'rejected' | 'approved'; submitted: boolean; approved: boolean; rejected: boolean; round: number; rejectedAt: number; yesVotes: number; noVotes: number; hasVoted: boolean }
type Project = { id: number; title: string; category: string; raised: number; goal: number; investors: number; days: number; status: string; accent: string; milestones: Milestone[]; docs: string[]; escrow: number; contributors: { address: string; amount: number }[]; myStake: number }

const initialProjects: Project[] = []

function shortAddress(address: string) { return `${address.slice(0, 6)}...${address.slice(-4)}` }
function formatEth(value: number) { return `${Number(value.toFixed(4))} ETH` }

function formatMoney(value: number) { return `${Number(value.toFixed(4))} ETH` }

type Investor = { address: string; stake: number; projects: string[] }
type Stats = { released: number; review: number; locked: number; total: number; onTrack: number; nextDeadline: number | null }

function WorkspacePage({ activeNav, projects, totalRaised, investors, stats, onUpload, onSelect }: { activeNav: string; projects: Project[]; totalRaised: number; investors: Investor[]; stats: Stats; onUpload: () => void; onSelect: (id: number) => void }) {
  if (activeNav === 'Overview') return null
  const chartLabels = [30, 22, 15, 7, 0].map((daysAgo) => new Date(Date.now() - daysAgo * 86400000).toLocaleDateString('en-US', { month: 'short', day: '2-digit' }))
  const pageCopy = {
    Projects: ['Project command center', 'Track every raise, milestone, and document from one room.'],
    Investors: ['Investor network', 'See who is backing the mission and where conviction is growing.'],
    Analytics: ['Signal, not noise', 'A living view of capital velocity, milestone health, and investor momentum.'],
  }[activeNav as 'Projects' | 'Investors' | 'Analytics']
  return <div className="workspace-page">
    <div className="page-hero"><div><p className="eyebrow">{activeNav.toUpperCase()} / ATLAS LABS</p><h1>{pageCopy[0]}</h1><p className="subhead">{pageCopy[1]}</p></div><div className="hero-orbit"><div className="orbit-core">{activeNav === 'Analytics' ? '↗' : activeNav === 'Investors' ? investors.length : projects.length}</div><span className="orbit-ring ring-one" /><span className="orbit-ring ring-two" /></div></div>
    {activeNav === 'Projects' && <><div className="stat-strip"><div><span>Active raises</span><strong>{String(projects.length).padStart(2, '0')}</strong></div><div><span>Capital deployed</span><strong>{formatMoney(totalRaised)}</strong></div><div><span>Next deadline</span><strong>{stats.nextDeadline === null ? '—' : `${stats.nextDeadline} days`}</strong></div></div><div className="workspace-grid project-workspace">{projects.map((project) => <button className="workspace-project" key={project.id} onClick={() => onSelect(project.id)}><div className={`project-orb ${project.accent}`}><span /><span /><span /></div><div><p className="eyebrow">PROJECT {String(project.id).padStart(2, '0')}</p><h3>{project.title}</h3><p>{project.category}</p><div className="wide-progress"><span style={{ width: `${Math.round(project.raised / project.goal * 100)}%` }} /></div><small>{formatMoney(project.raised)} of {formatMoney(project.goal)} · {project.investors} investors</small></div><ArrowUpRight /></button>)}</div><div className="section-heading"><div><p className="eyebrow">SHARED EVIDENCE</p><h2>Investor-ready rooms</h2></div><button className="upload-button" onClick={onUpload}><Upload /> Add files</button></div><div className="insight-card"><FolderOpen /><div><strong>Documents follow the project</strong><p>Select a project from the overview to manage its diligence room and upload fresh evidence for verified investors.</p></div><ShieldCheck /></div></>}
    {activeNav === 'Investors' && <><div className="stat-strip"><div><span>Verified investors</span><strong>{investors.length}</strong></div><div><span>Average conviction</span><strong>{formatEth(investors.length ? investors.reduce((sum, i) => sum + i.stake, 0) / investors.length : 0)}</strong></div><div><span>Active projects</span><strong className="green-number">{projects.length}</strong></div></div>{investors.length ? <div className="investor-table">{investors.map((investor) => <div className="investor-row" key={investor.address}><div className="investor-avatar">{investor.address.slice(2, 4).toUpperCase()}</div><div><strong>{shortAddress(investor.address)}</strong><span>Contributor</span></div><span className="investor-focus">{investor.projects.length === 1 ? investor.projects[0] : `${investor.projects.length} projects`}</span><strong>{formatEth(investor.stake)}</strong><span className="status-chip">Active</span><ArrowUpRight /></div>)}</div> : <div className="insight-card"><Users /><div><strong>No investors yet</strong><p>Contributors will appear here once they back a project on-chain.</p></div><ArrowUpRight /></div>}</>}
    {activeNav === 'Analytics' && <><div className="analytics-grid"><div className="chart-card"><div className="card-title"><div><p className="eyebrow">CAPITAL VELOCITY</p><h3>Funding momentum</h3></div><span>Last 30 days</span></div><div className="line-chart"><div className="chart-line" /><div className="chart-point p1" /><div className="chart-point p2" /><div className="chart-point p3" /><div className="chart-point p4" /><div className="chart-point p5" /></div><div className="chart-labels">{chartLabels.map((label) => <span key={label}>{label}</span>)}</div></div><div className="chart-card health-card"><div className="card-title"><div><p className="eyebrow">PROTOCOL HEALTH</p><h3>Milestone health</h3></div><span className="green-number">{stats.total === 0 ? '—' : stats.onTrack >= 50 ? 'Good' : 'Early'}</span></div><div className="health-ring"><strong>{stats.onTrack}%</strong><span>on track</span></div><div className="health-legend"><span><i className="dot violet-dot" /> Released <b>{stats.released}</b></span><span><i className="dot orange-dot" /> In review <b>{stats.review}</b></span><span><i className="dot gray-dot" /> Locked <b>{stats.locked}</b></span></div></div></div><div className="insight-card purple-insight"><Sparkles /><div><strong>Your strongest signal is milestone delivery</strong><p>{stats.released} of {stats.total} milestones released across {projects.length} {projects.length === 1 ? 'project' : 'projects'}, with {stats.review} awaiting votes.</p></div><ArrowUpRight /></div></>}
  </div>
}

export default function Page() {
  const [projects, setProjects] = useState(initialProjects)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [today, setToday] = useState('')
  useEffect(() => { setToday(new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()) }, [])
  const [activeNav, setActiveNav] = useState('Overview')
  const [showUpload, setShowUpload] = useState(false)
  const [showNewProject, setShowNewProject] = useState(false)
  const emptyForm = { title: '', category: '', description: '', goal: '', duration: '30', milestones: [{ label: '', amount: '' }] }
  const [form, setForm] = useState(emptyForm)
  const [walletConnected, setWalletConnected] = useState(false)
  const [walletAddress, setWalletAddress] = useState('')
  const [chainReady, setChainReady] = useState(false)
  const selected: Project | undefined = projects.find((project) => project.id === selectedId) ?? projects[0]
  const totalRaised = useMemo(() => projects.reduce((sum, project) => sum + project.raised, 0), [projects])
  const totalGoal = useMemo(() => projects.reduce((sum, project) => sum + project.goal, 0), [projects])
  const escrowTotal = useMemo(() => projects.reduce((sum, project) => sum + project.escrow, 0), [projects])
  const investors = useMemo<Investor[]>(() => {
    const byAddress = new Map<string, Investor>()
    projects.forEach((project) => project.contributors.forEach((c) => {
      const existing = byAddress.get(c.address) ?? { address: c.address, stake: 0, projects: [] }
      existing.stake += c.amount
      existing.projects.push(project.title)
      byAddress.set(c.address, existing)
    }))
    return Array.from(byAddress.values()).sort((a, b) => b.stake - a.stake)
  }, [projects])
  const stats = useMemo<Stats>(() => {
    const all = projects.flatMap((project) => project.milestones)
    const released = all.filter((m) => m.state === 'released').length
    const review = all.filter((m) => m.state === 'review').length
    const deadlines = projects.map((project) => project.days).filter((d) => d > 0)
    return { released, review, locked: all.length - released - review, total: all.length, onTrack: all.length ? Math.round(((released + review) / all.length) * 100) : 0, nextDeadline: deadlines.length ? Math.min(...deadlines) : null }
  }, [projects])

  async function loadChainProjects(provider: any, address: string) {
    const contract = getContract(provider)
    const count = Number(await contract.projectCount())
    const liveProjects: Project[] = []
    for (let id = 1; id <= count; id++) {
      const p = await contract.projects(id)
      const milestoneCount = Number(await contract.getMilestoneCount(id))
      const milestones: Milestone[] = []
      for (let m = 0; m < milestoneCount; m++) {
        const data = await contract.getMilestone(id, m)
        const round = Number(data[6])
        const [yes, no, voted] = await Promise.all([
          contract.yesVotes(id, m, round),
          contract.noVotes(id, m, round),
          contract.hasVoted(id, m, round, address)
        ])
        const released = Boolean(data[5]), approved = Boolean(data[3]), rejected = Boolean(data[4]), submitted = Boolean(data[2])
        milestones.push({
          label: data[0], amount: `${formatEther(data[1])} ETH`,
          state: released ? 'released' : rejected ? 'rejected' : approved ? 'approved' : submitted ? 'review' : 'locked',
          submitted, approved, rejected, round, rejectedAt: Number(data[7]),
          yesVotes: Number(formatEther(yes)), noVotes: Number(formatEther(no)), hasVoted: Boolean(voted)
        })
      }
      const contributors = await contract.getContributors(id)
      liveProjects.push({
        id, title: p[1], category: p[2] || 'Community project',
        raised: Number(formatEther(p[5])), goal: Number(formatEther(p[3])),
        investors: Number(await contract.getContributorCount(id)),
        days: Math.max(0, Math.ceil((Number(p[4]) * 1000 - Date.now()) / 86400000)),
        status: p[10] ? 'Cancelled' : p[9] ? 'Funding live' : 'Inactive',
        accent: id % 2 ? 'violet' : 'cyan', milestones, docs: [],
        escrow: Number(formatEther(await contract.getEscrowBalance(id))),
        contributors: await Promise.all((contributors as string[]).map(async (who: string) => ({
          address: who, amount: Number(formatEther(await contract.getContribution(id, who)))
        }))),
        myStake: Number(formatEther(await contract.getContribution(id, address)))
      })
    }
    setProjects(liveProjects)
    setSelectedId((current) => current && liveProjects.some((p) => p.id === current) ? current : liveProjects[0]?.id ?? null)
  }

  async function connectWallet(switchAccount = false) {
    try {
      const ethereum = (window as any).ethereum
      if (!ethereum) throw new Error('MetaMask is not installed. Install MetaMask and try again.')
      if (switchAccount) {
        const wallet = Array.isArray(ethereum.providers)
          ? ethereum.providers.find((item: any) => item.isMetaMask && !item.isRabby)
          : ethereum
        if (!wallet) throw new Error('Could not identify MetaMask. Enable MetaMask and reload the page.')
        // Let MetaMask show its account picker; if the user cancels, stop here.
        await wallet.request({ method: 'wallet_requestPermissions', params: [{ eth_accounts: {} }] })
      }
      const { provider, signer } = await getWalletContract()
      const address = await signer.getAddress()
      setWalletAddress(address)
      setWalletConnected(true)
      setChainReady(true)
      await loadChainProjects(provider, address)
      if (!switchAccount) alert(`Wallet connected: ${shortAddress(address)}. On-chain projects are synced.`)
    } catch (error: any) { alert(error?.shortMessage || error?.reason || error?.message || 'Could not connect wallet') }
  }

  async function performAction(action: 'contribute' | 'submit' | 'yes' | 'no' | 'release' | 'refund' | 'cancel' | 'stalled', milestoneIndex?: number) {
    if (!selected) { alert('Create or select a project first.'); return }
    try {
      const { provider, signer, contract } = await getWalletContract()
      const address = await signer.getAddress()
      let tx: any
      if (action === 'contribute') {
        const amount = prompt('Contribution amount in ETH:')
        if (amount === null) return
        if (!amount.trim() || !Number.isFinite(Number(amount)) || Number(amount) <= 0) { alert('Enter a valid ETH amount greater than zero.'); return }
        tx = await contract.contribute(selected.id, { value: parseEther(amount.trim()) })
      } else if (action === 'refund') tx = await contract.refund(selected.id)
      else if (action === 'cancel') tx = await contract.cancelProject(selected.id)
      else {
        if (milestoneIndex === undefined) return
        if (action === 'submit') tx = await contract.submitMilestone(selected.id, milestoneIndex)
        if (action === 'yes') tx = await contract.voteMilestone(selected.id, milestoneIndex, true)
        if (action === 'no') tx = await contract.voteMilestone(selected.id, milestoneIndex, false)
        if (action === 'release') tx = await contract.releaseFunds(selected.id, milestoneIndex)
        if (action === 'stalled') tx = await contract.resolveStalledMilestone(selected.id, milestoneIndex)
      }
      if (!tx) return
      alert('Transaction sent. Confirm it in MetaMask, then wait for the confirmation message.')
      await tx.wait()
      await loadChainProjects(provider, address)
      alert('Transaction confirmed. Project data has been refreshed from the contract.')
    } catch (error: any) { alert(error?.shortMessage || error?.reason || error?.message || 'Transaction failed') }
  }

  async function projectAction() {
    const action = prompt('Enter action: 1 Contribute, 2 Refund, 3 Cancel project')
    if (action === '1') return performAction('contribute')
    if (action === '2') return performAction('refund')
    if (action === '3') return performAction('cancel')
    if (action) alert('Use the milestone-specific controls to submit, vote, release, or resolve a stalled milestone.')
  }

  function openNewProject() {
    setActiveNav('Overview')
    setShowNewProject(true)
    setTimeout(() => document.getElementById('new-project-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  function updateMilestone(index: number, key: 'label' | 'amount', value: string) {
    setForm((f) => ({ ...f, milestones: f.milestones.map((m, i) => i === index ? { ...m, [key]: value } : m) }))
  }

  async function createProject(event: React.FormEvent) {
    event.preventDefault()
    const title = form.title.trim()
    const goal = Number(form.goal)
    const duration = Number(form.duration)
    const milestones = form.milestones.filter((m) => m.label.trim() || m.amount.trim())
    if (!title) { alert('Please enter a project title.'); return }
    if (!(goal > 0)) { alert('Please enter a funding goal greater than 0.'); return }
    if (!(duration > 0)) { alert('Please enter a funding duration in days.'); return }
    if (!milestones.length || milestones.some((m) => !m.label.trim() || !(Number(m.amount) > 0))) { alert('Every milestone needs a name and an amount greater than 0.'); return }
    try { const goalWei = parseEther(form.goal); const milestoneWei = milestones.reduce((sum, m) => sum + parseEther(m.amount), 0n); if (milestoneWei !== goalWei) { alert('Milestone amounts must add up exactly to the funding goal (to the smallest ETH unit).'); return } } catch { alert('Use valid ETH amounts with no more than 18 decimal places.'); return }
    if (!walletConnected) { alert('Connect MetaMask to create a project on-chain.'); return }
    try {
      const { provider, signer, contract } = await getWalletContract()
      const tx = await contract.createProject(title, form.description.trim(), parseEther(String(goal)), duration, milestones.map((m) => m.label.trim()), milestones.map((m) => parseEther(String(m.amount))))
      await tx.wait()
      await loadChainProjects(provider, await signer.getAddress())
      setForm(emptyForm)
      setShowNewProject(false)
      return
    } catch (error: any) { alert(error?.shortMessage || error?.reason || error?.message || 'Project creation failed') }
  }

  function addFiles(files: FileList | null) {
    if (!files?.length || !selected) return
    const names = Array.from(files).map((file) => file.name)
    setProjects((current) => current.map((project) => project.id === selected.id ? { ...project, docs: [...project.docs, ...names] } : project))
    setShowUpload(false)
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><Sparkles /></div><span>venture<span className="brand-dot">.</span>os</span></div>
        <div className="workspace-switcher"><div className="avatar">AL</div><div><strong>Atlas Labs</strong><span>Founder workspace</span></div><ChevronDown /></div>
        <nav className="nav-list" aria-label="Main navigation">
          {[['Overview', LayoutDashboard], ['Projects', Rocket], ['Investors', Users], ['Analytics', BarChart3]].map(([label, Icon]) => (
            <button key={label as string} className={activeNav === label ? 'nav-item active' : 'nav-item'} onClick={() => setActiveNav(label as string)}><Icon /><span>{label as string}</span>{label === 'Projects' && <span className="nav-count">{projects.length}</span>}</button>
          ))}
        </nav>
        <div className="sidebar-bottom"><div className="secure-note"><ShieldCheck /><div><strong>Escrow protected</strong><span>Contract verified</span></div></div><button className="nav-item"><LockKeyhole /><span>Settings</span></button><div className="profile"><div className="avatar small">{walletConnected ? walletAddress.slice(2, 4).toUpperCase() : '--'}</div><div><strong>{walletConnected ? 'Connected wallet' : 'Not connected'}</strong><span>{walletConnected ? shortAddress(walletAddress) : 'Connect your wallet'}</span></div><MoreHorizontal /></div></div>
      </aside>

      <section className="content-area">
        <header className="topbar"><div className="crumb"><span>Workspace</span><span>/</span><strong>{activeNav}</strong></div><div className="top-actions"><button className="icon-button" aria-label="Search"><Search /></button><button className={walletConnected ? 'wallet connected' : 'wallet'} onClick={() => connectWallet(walletConnected)}><Wallet />{walletConnected ? `Switch wallet · ${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}` : 'Connect wallet'}</button><button className="new-project" onClick={openNewProject}><Plus /> New project</button></div></header>
        <div className="page-content">
          {showNewProject && <section id="new-project-section" className="new-project-section"><form className="documents-card project-form" onSubmit={createProject}><div className="section-heading"><div><p className="eyebrow">NEW PROJECT</p><h2>Project details</h2></div><button type="button" className="icon-button" aria-label="Close" onClick={() => setShowNewProject(false)}><X /></button></div><div className="form-grid"><label>Project title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Orbital Mesh" /></label><label>Category<input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g. Climate infrastructure" /></label><label className="full">Description<textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What are you building and why?" /></label><label>Funding goal (ETH)<input type="number" min="0" step="any" value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} placeholder="1.5" /></label><label>Funding duration (days)<input type="number" min="1" step="1" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} /></label></div><p className="eyebrow form-sub">MILESTONES</p>{form.milestones.map((m, i) => <div className="milestone-row" key={i}><input value={m.label} onChange={(e) => updateMilestone(i, 'label', e.target.value)} placeholder={`Milestone ${i + 1} name`} /><input type="number" min="0" step="any" value={m.amount} onChange={(e) => updateMilestone(i, 'amount', e.target.value)} placeholder="Amount (ETH)" />{form.milestones.length > 1 && <button type="button" className="icon-button" aria-label="Remove milestone" onClick={() => setForm({ ...form, milestones: form.milestones.filter((_, j) => j !== i) })}><X /></button>}</div>)}<div className="form-actions"><button type="button" className="upload-button" onClick={() => setForm({ ...form, milestones: [...form.milestones, { label: '', amount: '' }] })}><Plus /> Add milestone</button><span className="form-total">Milestones total {form.milestones.reduce((sum, m) => sum + (Number(m.amount) || 0), 0)} ETH of {Number(form.goal) || 0} ETH</span><button type="submit" className="new-project">Create project</button></div></form></section>}
          {activeNav !== 'Overview' ? <WorkspacePage activeNav={activeNav} projects={projects} investors={investors} stats={stats} totalRaised={totalRaised} onUpload={() => setShowUpload(true)} onSelect={setSelectedId} /> : <>
          <div className="welcome-row"><div><p className="eyebrow">{today}</p><h1>Build with conviction.</h1><p className="subhead">Your capital, milestones, and momentum in one clear view.</p></div><div className="protocol-pill"><span className="pulse" /> FinalMilestoneEscrow <ArrowUpRight /></div></div>

          <div className="metric-grid"><div className="metric-card dark-card"><div className="metric-icon"><CircleDollarSign /></div><span>Total raised</span><strong>{formatMoney(totalRaised)}</strong><small><b>{totalGoal ? Math.round((totalRaised / totalGoal) * 100) : 0}%</b> of total goal</small><div className="mini-bars"><i /><i /><i /><i /><i /><i /><i /></div></div><div className="metric-card"><span>Active investors</span><strong>{investors.length}</strong><small><b className="blue-text">{projects.length}</b> {projects.length === 1 ? 'project' : 'projects'} funded</small><div className="avatars">{investors.slice(0, 2).map((i) => <div key={i.address}>{i.address.slice(2, 4).toUpperCase()}</div>)}{investors.length > 2 && <div>+{investors.length - 2}</div>}</div></div><div className="metric-card"><span>Milestones released</span><strong>{stats.released} <small>/ {stats.total}</small></strong><small><b className="orange-text">{stats.review} in review</b> across projects</small><div className="ring-progress"><div><strong>{stats.total ? Math.round((stats.released / stats.total) * 100) : 0}%</strong></div></div></div><div className="metric-card"><span>Escrow balance</span><strong>{formatMoney(escrowTotal)}</strong><small><b className="purple-text">On-chain</b> and protected</small><div className="chain-line"><span /><span /><span /><span /><span /></div></div></div>

          <div className="section-heading"><div><p className="eyebrow">PORTFOLIO PULSE</p><h2>Your projects</h2></div><button className="text-button">View all <ArrowUpRight /></button></div>
          <div className="dashboard-grid"><div className="project-list">{projects.map((project) => <button key={project.id} className={selected?.id === project.id ? 'project-card selected' : 'project-card'} onClick={() => setSelectedId(project.id)}><div className={`project-orb ${project.accent}`}><span /><span /><span /></div><div className="project-info"><div className="project-title"><strong>{project.title}</strong><span className="live-dot" /> <small>{project.status}</small></div><span>{project.category}</span><div className="project-stats"><b>{formatMoney(project.raised)}</b><span>of {formatMoney(project.goal)}</span><span className="divider" /><Users /><span>{project.investors}</span><Clock3 /><span>{project.days}d</span></div><div className="progress-track"><span style={{ width: `${Math.round(project.raised / project.goal * 100)}%` }} /></div></div><ArrowUpRight className="project-arrow" /></button>)}</div>

            {selected ? <div className="detail-card"><div className="detail-header"><div><p className="eyebrow">PROJECT {String(selected.id).padStart(2, '0')}</p><h3>{selected.title}</h3></div><button className="icon-button"><MoreHorizontal /></button></div><div className="milestone-road"><div className="road-line" />{selected.milestones.map((milestone, index) => <div className={`milestone ${milestone.state}`} key={`${selected.id}-${index}`}><div className="milestone-node">{milestone.state === 'released' ? <Check /> : milestone.state === 'review' ? <Clock3 /> : <span>{index + 1}</span>}</div><div className="milestone-copy"><strong>{milestone.label}</strong><span>{milestone.amount} allocation</span>{milestone.submitted && !milestone.approved && !milestone.rejected && <span>Weighted votes · YES {formatEth(milestone.yesVotes)} / NO {formatEth(milestone.noVotes)}</span>}</div><small>{milestone.state === 'released' ? 'Released' : milestone.state === 'review' ? 'Voting open' : milestone.state === 'approved' ? 'Approved' : milestone.state === 'rejected' ? 'Rejected' : 'Locked'}</small><div className="milestone-actions">{!milestone.released && !milestone.approved && !milestone.submitted && <button className="upload-button" onClick={() => performAction('submit', index)}>Submit for vote</button>}{milestone.submitted && !milestone.approved && !milestone.rejected && selected.myStake > 0 && <><button className="upload-button" disabled={milestone.hasVoted} onClick={() => performAction('yes', index)}>{milestone.hasVoted ? 'Voted' : 'Vote yes'}</button><button className="upload-button" disabled={milestone.hasVoted} onClick={() => performAction('no', index)}>Vote no</button></>}{milestone.approved && !milestone.released && <button className="upload-button" onClick={() => performAction('release', index)}>Release funds</button>}{milestone.rejected && <button className="upload-button" onClick={() => performAction('stalled', index)}>Resolve stalled</button>}</div></div>)}</div><p className="subhead" style={{ marginTop: 12 }}>Demo flow: once the funding goal is reached, the project creator can select <strong>Submit for vote</strong> immediately. Voting opens on-chain right away; no project deadline wait is required. Switch MetaMask accounts to vote from separate contributor wallets.</p><div className="detail-footer"><span>Voting power</span><strong>{formatEth(selected.myStake)} <small>weighted</small></strong><button className="vote-button" onClick={() => performAction('contribute')}>Contribute ETH <ArrowUpRight /></button><button className="upload-button" onClick={() => performAction('refund')}>Refund</button><button className="upload-button" onClick={() => performAction('cancel')}>Cancel</button></div></div> : <div className="detail-card"><div className="detail-header"><div><p className="eyebrow">NO PROJECT</p><h3>Nothing selected</h3></div></div><p className="subhead">Create a project to see its milestones here.</p></div>}</div>

          <div className="section-heading documents-heading"><div><p className="eyebrow">SHARED WITH INVESTORS</p><h2>Project room</h2></div><button className="upload-button" onClick={() => setShowUpload(true)}><Upload /> Add files</button></div>
          <div className="documents-card"><div className="document-intro"><div className="folder-icon"><FolderOpen /></div><div><strong>Investor due diligence</strong><p>Keep the latest evidence close to the capital. Files are visible to verified contributors.</p></div><span className="verified"><ShieldCheck /> Verified room</span></div><div className="file-grid">{(selected?.docs ?? []).map((doc, index) => <div className="file-item" key={`${doc}-${index}`}><div className="file-icon"><FileText /></div><div><strong>{doc}</strong><span>{index % 2 ? 'Added recently' : 'Shared with investors'}</span></div><MoreHorizontal /></div>)}<button className="drop-file" onClick={() => setShowUpload(true)}><Plus /><span>Drop files here or <u>browse</u></span><small>PDF, XLSX, CSV up to 25MB</small></button></div></div>
          </>}
        </div>
      </section>

      {showUpload && <div className="modal-backdrop" onClick={() => setShowUpload(false)}><div className="upload-modal" onClick={(event) => event.stopPropagation()}><button className="close-modal" onClick={() => setShowUpload(false)}><X /></button><div className="upload-symbol"><Upload /></div><h2>Add evidence{selected ? ` to ${selected.title}` : ''}</h2><p>Files are kept in this workspace preview. Connect storage to persist them for your investor room.</p><label className="upload-zone"><input type="file" multiple onChange={(event) => addFiles(event.target.files)} /><Upload /><strong>Choose files</strong><span>or drag and drop them here</span></label><div className="modal-note"><LockKeyhole /> Only verified investors can view shared files</div></div></div>}
    </main>
  )
}
