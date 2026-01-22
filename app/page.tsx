export default function HomePage() {
  return (
    <div className="max-w-6xl mx-auto">
      <section className="text-center py-16">
        <h1 className="text-5xl font-bold mb-6">
          Decentralized Crowdfunding
          <span className="block text-success mt-2">Built on Trust</span>
        </h1>
        <p className="text-xl text-slate-400 mb-8 max-w-2xl mx-auto">
          TrustGraph enables milestone-based crowdfunding with transparent proof
          submission and community-driven dispute resolution.
        </p>
        <div className="flex gap-4 justify-center">
          <a href="/campaigns" className="btn-primary">
            Explore Campaigns
          </a>
          <a href="/create" className="btn-secondary">
            Create Campaign
          </a>
        </div>
      </section>

      <section className="grid md:grid-cols-3 gap-8 mt-16">
        <div className="card">
          <div className="text-success text-3xl mb-4">🎯</div>
          <h3 className="text-xl font-semibold mb-2">Milestone-Based</h3>
          <p className="text-slate-400">
            Funds are released incrementally as creators complete verifiable
            milestones, ensuring accountability.
          </p>
        </div>

        <div className="card">
          <div className="text-warning text-3xl mb-4">🔒</div>
          <h3 className="text-xl font-semibold mb-2">Secure Escrow</h3>
          <p className="text-slate-400">
            Smart contracts hold funds in escrow with built-in dispute windows
            and refund mechanisms.
          </p>
        </div>

        <div className="card">
          <div className="text-success text-3xl mb-4">⚖️</div>
          <h3 className="text-xl font-semibold mb-2">Fair Disputes</h3>
          <p className="text-slate-400">
            Contributors can challenge incomplete milestones during review
            periods with transparent resolution.
          </p>
        </div>
      </section>

      <section className="mt-16 card">
        <h2 className="text-2xl font-bold mb-4">How It Works</h2>
        <div className="space-y-6">
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-success text-background flex items-center justify-center font-bold">
              1
            </div>
            <div>
              <h3 className="font-semibold mb-1">Create Campaign</h3>
              <p className="text-slate-400">
                Define milestones with IPFS-linked requirements and allocate
                funding amounts.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-success text-background flex items-center justify-center font-bold">
              2
            </div>
            <div>
              <h3 className="font-semibold mb-1">Gather Support</h3>
              <p className="text-slate-400">
                Contributors fund the campaign, with all funds held in secure
                escrow.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-success text-background flex items-center justify-center font-bold">
              3
            </div>
            <div>
              <h3 className="font-semibold mb-1">Submit Proof</h3>
              <p className="text-slate-400">
                Complete milestones and submit verifiable proof (GitHub PRs,
                Arweave links, media URLs).
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-success text-background flex items-center justify-center font-bold">
              4
            </div>
            <div>
              <h3 className="font-semibold mb-1">Review & Release</h3>
              <p className="text-slate-400">
                Backers review during dispute window. Funds unlock automatically
                if no disputes raised.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-16 text-center">
        <div className="card inline-block">
          <h2 className="text-2xl font-bold mb-4">Contract Address</h2>
          <p className="text-slate-400 mb-2">Deploy EscrowEngine.sol to get started</p>
          <code className="bg-slate-950 px-4 py-2 rounded text-warning">
            Deploy with: npx hardhat run scripts/deploy.ts
          </code>
        </div>
      </section>
    </div>
  );
}
