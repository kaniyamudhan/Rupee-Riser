import { useToast } from './toast'
import { IconShare, IconCopy } from './VectorIcons'

export function ShareCard() {
  const toast = useToast()

  const appUrl = window.location.origin
  const shareMessage = `Hey! I'm using Rupee Raiser to track my expenses, build better habits, and maintain daily streaks. Try it here: ${appUrl}`

  async function handleShare() {
    const shareData = {
      title: 'Rupee Raiser — Smart Finance & Daily Growth',
      text: shareMessage,
      url: appUrl
    }

    try {
      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData)
        toast.show(' Thanks for sharing Rupee Raiser!')
      } else {
        await navigator.clipboard.writeText(shareMessage)
        toast.show(' Share message and link copied to clipboard!')
      }
    } catch {
      // User cancelled share
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(appUrl)
      toast.show(' App link copied to clipboard!')
    } catch {
      toast.show(' Unable to copy link')
    }
  }

  return (
    <div className="share-card" style={{ background: '#0C252B', border: '1px solid rgba(0, 229, 163, 0.2)' }}>
      <img src="/logo.png" alt="Rupee Raiser logo" className="share-card-mascot" />

      <div className="share-card-content">
        <div className="share-card-title" style={{ color: '#E0F2FE' }}>Share Rupee Raiser</div>
        <div className="share-card-sub" style={{ color: '#94A3B8' }}>
          Help your friends build better money habits and grow daily streaks.
        </div>

        <div className="row" style={{ gap: 8, marginTop: 8 }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{
              padding: '8px 14px',
              fontSize: 12,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: 'linear-gradient(135deg, #00E5A3 0%, #10AC84 100%)',
              color: '#071A1E',
              border: 'none'
            }}
            onClick={handleShare}
          >
            <IconShare width="15" height="15" />
            <span>Invite Friends</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{
              padding: '8px 12px',
              fontSize: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              border: '1px solid rgba(255, 255, 255, 0.15)'
            }}
            onClick={handleCopyLink}
            aria-label="Copy Link"
            title="Copy Link"
          >
            <IconCopy width="15" height="15" />
            <span>Copy Link</span>
          </button>
        </div>
      </div>
    </div>
  )
}
