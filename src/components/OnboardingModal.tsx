import {SymbolIcon} from '../components/Symbol'
import { useState } from 'react'
import {useAppSettings} from '../theme'
import { useToast } from './toast'
import type { AppSettings } from '../types'

interface Props {
  currentSettings: AppSettings
  onComplete: () => void
}

const AVATAR_OPTIONS = ['Bird', 'Crown', 'Gem', 'Cat', 'Rocket', 'Sun', 'BriefcaseBusiness', 'Flower2']

export function OnboardingModal({ currentSettings, onComplete }: Props) {
  const {update:saveSettings}=useAppSettings()
  const toast = useToast()
  const [userName, setUserName] = useState(currentSettings.userName && currentSettings.userName !== 'Raiser' ? currentSettings.userName : '')
  const [avatar, setAvatar] = useState(currentSettings.avatarUrl ?? 'Bird')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleFinish() {
    setError('')
    const trimmedName = userName.trim()
    if (!trimmedName) {
      setError('Please choose a display name to personalize your experience.')
      return
    }

    setSaving(true)
    try {
      await saveSettings({
        userName: trimmedName,
        avatarUrl: avatar,
        hasCompletedOnboarding: true
      })
      toast.show(` Welcome to Rupee Raiser, ${trimmedName}!`)
      onComplete()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="onboarding-overlay">
      <div
        className="card"
        style={{
          maxWidth: 420,
          width: '100%',
          padding: '28px 24px',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-xl)',
          textAlign: 'center',
          boxSizing: 'border-box'
        }}
      >
        <img
          src="/logo.png"
          alt="Rupee Raiser Mascot"
          style={{ width: 72, height: 72, borderRadius: 'var(--radius-lg)', margin: '0 auto 12px' }}
        />

        <h2 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 6px', color: 'var(--text-primary)' }}>
          Welcome to Rupee Raiser
        </h2>
        <p className="dim" style={{ fontSize: 13, margin: '0 0 20px', lineHeight: 1.45 }}>
          Your mindful personal finance, daily habit streaks, and financial sanctuary.
        </p>

        {error && (
          <div
            style={{
              padding: '8px 12px',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(220, 38, 38, 0.1)',
              color: 'var(--expense)',
              fontSize: 12,
              fontWeight: 700,
              marginBottom: 14,
              textAlign: 'left'
            }}
          >
            <SymbolIcon name="TriangleAlert"/> {error}
          </div>
        )}

        {/* Avatar Picker */}
        <div style={{ marginBottom: 16 }}>
          <label className="label" style={{ textAlign: 'left', display: 'block', marginBottom: 6 }}>
            Choose an Avatar
          </label>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            {AVATAR_OPTIONS.map((ico) => (
              <button
                key={ico} aria-label={ico} aria-pressed={avatar===ico}
                type="button"
                onClick={() => setAvatar(ico)}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: '50%',
                  border: avatar === ico ? '2.5px solid var(--primary-purple)' : '1px solid var(--border)',
                  background: avatar === ico ? 'var(--primary-soft)' : 'var(--bg-card-subtle)',
                  fontSize: 20,
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer'
                }}
              >
                <SymbolIcon name={ico}/>
              </button>
            ))}
          </div>
        </div>

        {/* Form Fields */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, textAlign: 'left' }}>
          <div>
            <label className="label">
              Display Name <span style={{ color: 'var(--expense)' }}>*</span>
            </label>
            <input
              className="input"
              style={{ width: '100%' }}
              placeholder="e.g. Stuart"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              autoFocus
            />
          </div>

        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%', padding: '14px', marginTop: 22, fontSize: 15, fontWeight: 800 }}
          disabled={saving}
          onClick={handleFinish}
        >
          {saving ? 'Setting up…' : 'Get Started & Build Sanctuary ›'}
        </button>

        <button
          type="button"
          className="link-btn"
          style={{ marginTop: 12, fontSize: 12, color: 'var(--text-secondary)' }}
          onClick={async () => {
            await saveSettings({ hasCompletedOnboarding: true })
            onComplete()
          }}
        >
          Skip for now
        </button>
      </div>
    </div>
  )
}
