# Rupee Raiser privacy policy

Effective 28 December 2026 · version 3.5

## Your records

The app stores accounts, transactions, categories, goals, habits, rewards, diary entries, check-ins, attached documents, profile details and preferences on your device or in your browser. These records provide the views, reports, local categorization and streaks you choose to use. Core tracking works offline. There is no developer account, ad SDK or analytics service in this build.

App lock protects normal access. It does not encrypt the whole browser database. New PINs and recovery codes use salted verifiers. Android uses its system authentication prompt where supported. Android Keystore protects the native queue and widget snapshots. Pip can show streak activity on your launcher. Amounts on other widgets are optional. Anyone with device or profile access may see unprotected records or exports.

## Optional payment detection

Android notification access grants broad visibility. Only enabled packages are processed. Personal builds additionally support incoming SMS and a separate seven-day import. Android may deliver unrelated content to these components. The app filters locally for payments and rejects known authentication patterns. Filtering is heuristic and can make mistakes. It stores extracted fields such as amount, direction, merchant, account suffix, bank, reference, source and time instead of storing message bodies. Pending items are queued until sync. Review matches before confirming. Optional auto-save uses learned mappings. Never paste or share credentials.

Use Smart Inbox to deselect sources, disable incoming SMS and auto-save, then revoke Notification Access and SMS permissions in Android Settings. You can still enter payments, import CSV or compatible text PDFs and explicitly share a payment for review.

## Speech and networking

Microphone use is optional. Android diary speech prefers on-device recognition where available. A browser or system speech service may send audio to its provider. The app does not save raw audio by default. Whisper may download model and runtime files from Hugging Face and CDN infrastructure. Download providers can receive connection metadata such as your IP address. Speech and model availability depend on device and network. Browser hosting, PWA updates and links you open can also generate network requests. The app has no developer backend for transaction messages or diary content.

## Retention, exports and deletion

Records persist until removed or local storage is cleared. A browser can evict site storage. New JSON backup exports require a passphrase and use AES-GCM. Older unencrypted files remain readable. CSV and printed reports are unencrypted. Keep your passphrase separate. A file provider you choose may sync files to its own service. Verify your encrypted backup before deleting anything. Clear Android app data or browser site storage to erase that local copy. Delete backups, exports and provider copies separately.

Contact the maintainer through [private security reporting](https://github.com/kaniyamudhan/Rupee-Riser/security/advisories/new) if available. Otherwise request private contact through the repository without publishing personal data.
