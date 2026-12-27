import {SymbolIcon} from '../components/Symbol'
import { useState } from 'react'
import { claimDailyGiftReward } from '../data/mutations'
import { getDailyQuote } from '../lib/quotes'
import { useToast } from './toast'

interface Props {
  dateStr: string
  alreadyClaimed: boolean
  onClose: () => void
}

export function DailyGiftModal({ dateStr, alreadyClaimed, onClose }: Props) {
  const toast = useToast()
  const [opened, setOpened] = useState(alreadyClaimed)
  const [isOpening, setIsOpening] = useState(false)
  const [pointsAwarded, setPointsAwarded] = useState(25)
  const quote = getDailyQuote(dateStr)

  async function handleOpen() {
    if (opened || isOpening) return
    setIsOpening(true)

    try {
      const claimed = await claimDailyGiftReward(dateStr, 25)
      if (!claimed) {
        setIsOpening(false)
        setOpened(true)
        return
      }
      setPointsAwarded(25)
      setTimeout(() => {
        setIsOpening(false)
        setOpened(true)
      }, 900)
    } catch (error) {
      console.error('Unable to claim daily gift reward', error)
      toast.show('Could not claim your daily reward. Please try again.')
      setIsOpening(false)
    }
  }

  // Pre-generate confetti particles
  const confettiColors = ['#397655', '#22C55E', '#A1C96D', '#FF9F43', '#F472B6', '#55A58E', '#FBBF24']
  const confetti = Array.from({ length: 28 }, (_, i) => {
    const angle = (i / 28) * 2 * Math.PI
    const dist = 90 + (i % 5) * 25
    const dx = `${Math.cos(angle) * dist}px`
    const dy = `${Math.sin(angle) * dist}px`
    const rot = `${(i * 45) % 360}deg`
    const color = confettiColors[i % confettiColors.length]
    return { id: i, dx, dy, rot, color }
  })

  return (
    <div className="gift-modal-backdrop" onClick={onClose}>
      <div className="gift-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          className="link-btn"
          style={{ position: 'absolute', top: 16, right: 16, fontSize: 18 }}
          onClick={onClose}
          aria-label="Close"
        >
          <SymbolIcon name="X"/>
        </button>

        {!opened ? (
          <div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 800,
                color: 'var(--primary-purple)',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                marginBottom: 6
              }}
            >
              Daily Milestone Reward
            </div>
            <h2 style={{ margin: '0 0 10px', fontSize: 24, fontWeight: 800 }}>
              Your Progress Deserves a Gift!
            </h2>
            <p className="dim" style={{ fontSize: 14, margin: '0 0 24px' }}>
              Tap the 3D gift box to unlock your daily streak points and financial motivation.
            </p>

            <div
              className={`gift-3d-box ${isOpening ? 'shake' : ''}`}
              onClick={handleOpen}
              style={{ position: 'relative', display: 'flex', justifyContent: 'center', marginBottom: 16 }}
            >
              <img
                src="/gamified/gift-box-reward.png"
                alt="3D Gift Box"
                style={{ width: 140, height: 110, objectFit: 'contain', filter: 'drop-shadow(0 10px 20px rgba(62, 119, 84, 0.45))' }}
              />
            </div>

            <button
              className="btn btn-primary"
              style={{ width: '100%', padding: '14px', fontSize: 16 }}
              onClick={handleOpen}
              disabled={isOpening}
            >
              {isOpening ? 'Opening Gift…' : ' Tap to Open Gift'}
            </button>
          </div>
        ) : (
          <div>
            {/* Confetti Explosion Burst */}
            <div style={{ position: 'relative', height: 120, display: 'grid', placeItems: 'center' }}>
              {confetti.map((c) => (
                <div
                  key={c.id}
                  className="confetti-particle"
                  style={
                    {
                      '--dx': c.dx,
                      '--dy': c.dy,
                      '--rot': c.rot,
                      background: c.color,
                      top: '50%',
                      left: '50%'
                    } as React.CSSProperties
                  }
                />
              ))}

              <img
                src="/trophy.svg"
                alt="Celebration!"
                style={{ width: 130, height: 86, objectFit: 'contain' }}
              />
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: 'linear-gradient(135deg, #DCFCE7 0%, #BBF7D0 100%)',
                color: '#166534',
                padding: '8px 18px',
                borderRadius: 'var(--radius-full)',
                fontWeight: 800,
                fontSize: 20,
                margin: '8px 0 16px'
              }}
            >
              <span>+{pointsAwarded} RR Points</span>
            </div>

            <h3 style={{ margin: '0 0 12px', fontSize: 20, fontWeight: 800 }}>
              Day Streak Reward Claimed!
            </h3>

            <div
              style={{
                background: 'var(--bg-card-subtle)',
                borderRadius: 'var(--radius-md)',
                padding: '16px',
                margin: '16px 0 24px',
                borderLeft: '4px solid var(--primary-purple)',
                textAlign: 'left'
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 750, color: 'var(--primary-purple)', textTransform: 'uppercase' }}>
                Daily Motivation Quote
              </div>
              <p style={{ margin: '6px 0 0', fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                "{quote.quote}"
              </p>
              <span className="dim" style={{ fontSize: 12 }}>— {quote.author}</span>
            </div>

            <button
              className="btn btn-primary"
              style={{ width: '100%', padding: '14px', fontSize: 16 }}
              onClick={onClose}
            >
              Continue to Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
