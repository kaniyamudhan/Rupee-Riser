> Historical 3.4 audit. The current release is documented in SECURITY_AUDIT.md and TEST_REPORT.md.

# Production readiness · 3.4 (7)

**Personal testing only.** The application ID is com.rupeeraiser.web. The new debug certificate matches the 3.3 personal APK (code 6). In-place installation has not been exercised. Keep an encrypted backup before updating. Do not uninstall to resolve a signing mismatch.

## Artifacts

- Web output in dist/ (about 19 MiB including optional assets). The main JS chunk is 451.23 kB, 142.65 kB gzipped. Vite warned about a separate 807.72 kB transformers chunk. The PWA precache covers 49 entries totaling 968.88 KiB.
- Personal APK in android/app/build/outputs/apk/personal/debug/app-personal-debug.apk. Built 2026-12-28 09:02:04 IST, 23,193,461 bytes. SHA-256 `f161fd33be5d456c123bc00cc3d460dd8138b9a4c7eea4fe4c6d8c33b8791b09`.
- Standard debug APK in android/app/build/outputs/apk/standard/debug/app-standard-debug.apk. SMS receiver and SMS permissions absent. See evidence/verified-3.4.txt for both fingerprints.

## Audit findings

- The previous verification script examined a stale standard release. The SDK cache also selected a different debug identity. Both problems were fixed and signatures compared. No signing key was copied into the project.
- The launcher resource reference lacked a preview image. Rebuilt from local vector art. The previous decimal date rotation could repeat at month boundaries. Civil-day rotation fixes this. Widget state, assets, scheduling and taps are documented in WIDGET_ARCHITECTURE.md and MASCOT_STATE_MACHINE.md.
- The previous setup hid notification access behind a checkbox and omitted microphone and personal SMS requests. Phone setup now separates each decision. Android grants broad listener access. The app filters by enabled package before parsing. Additional bank packages require user selection. The OS can restrict sideloaded apps or redact notifications.
- Synthetic ₹1 alerts from five sources led to one ledger confirmation. This verifies replay and duplicate behavior. It cannot establish why a particular phone missed an alert. Check permission, listener connection, source, queue, mapping and inbox on hardware. Capture alone earns no streak.
- Account balances are calculated in minor units. Opening card and loan debt subtract from worth. Debit cards use their bank directly. Transfers move funds between accounts. Refunds parse as credits. Verify refund classification for reporting, savings, profit and statements against real-world fixtures before release. Currency preference changes formatting without FX conversion.
- The PIN gate precedes native actions. Recovery verification, lockout and encrypted restore were exercised. The app lock does not independently encrypt all IndexedDB content. Legacy wellness tables remain in backup handling. Dictation discloses possible provider processing and keeps no raw recording in the app.
- The browser tests exercised dashboard navigation, account editing paths, transaction flows, calendar, diary, habits, goals, rewards and settings. Exhaustive document privacy, all report totals, native restore-to-widget timing, large databases and every dark mode or safe-area combination remain unverified.

## Release gates

Test the upgrade on a backed-up device. Confirm live ₹1 capture from Messages, Truecaller, GPay and the intended bank, denial and revocation, offline dictation language packs, biometric gate, restore, launcher sizing and refresh after midnight, reboot and process death. Compare installed screenshots with the reference when available. Profile cold start, memory, queries and battery on hardware. Review lint and bundle warnings, localization and remaining audit gaps. Use a separately signed release and complete privacy and distribution permission review before publication.

See TEST_REPORT.md for executed checks and CHANGELOG.md for the change inventory.
