import {SymbolIcon} from '../components/Symbol'
import { useBadges, usePointTransactions } from '../data/useLive'

export function BadgesPage() {
  const badges = useBadges()
  const ptxs = usePointTransactions()
  const totalPoints = ptxs.reduce(
    (s, p) => (p.type === 'credit' ? s + p.points : s - p.points),
    0
  )

  const evaluatedBadges=badges
  return (
    <div className="page" style={{ paddingBottom: 80 }}>
      <header className="prize-hero">
        <div><small>Achievement Palace</small><h2>{totalPoints} RR points</h2>
          {badges.filter(b=>b.unlocked).length} of {badges.length} badges earned
          <progress value={badges.filter(b=>b.unlocked).length} max={badges.length||1}/>
        </div>
        <img src="/trophy.svg" alt="" />
      </header>
      <div className="medals">{evaluatedBadges.map(b=>
        <section key={b.id} className={'card medal'+(b.unlocked?' earned':'')}>
          <span><SymbolIcon name={b.icon} size={32}/></span>
          <strong>{b.title}</strong><small>{b.description}</small>
          <b>{b.unlocked?'Earned':'In progress'} {b.unlockedAt&&new Date(b.unlockedAt).toLocaleDateString()}</b>
        </section>)}</div>
      {/* Points History */}
      <div className="card">
        <div className="card-title">Points History</div>
        {ptxs.length === 0 ? (
          <div className="empty">No reward points earned yet. Complete a habit or write in your diary to begin.</div>
        ) : (
          <div style={{ maxHeight: 240, overflowY: 'auto' }}>
            {ptxs.slice(0, 15).map((p) => (
              <div
                key={p.id}
                className="row between"
                style={{ padding: '8px 0', borderBottom: '1px solid var(--divider)', fontSize: 13 }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{p.reason.split(':')[0]}</div>
                  <div className="dim" style={{ fontSize: 11 }}>
                    {new Date(p.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <span
                  style={{
                    fontWeight: 800,
                    color: p.type === 'credit' ? 'var(--success-green)' : 'var(--error-red)'
                  }}
                >
                  {p.type === 'credit' ? `+${p.points}` : `-${p.points}`} RR
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
